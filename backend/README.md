# Настройка PostgreSQL для detectionDiseases

Этот документ описывает первоначальную настройку PostgreSQL для бэкенда **FastAPI + SQLAlchemy 2.0 + asyncpg + Alembic**. Примеры ориентированы на **PostgreSQL 19, установленный через Homebrew (macOS)**; SQL-команды подходят и для PostgreSQL на Linux.

## 1. Разделение ролей

| Роль | Назначение | Доступ |
|---|---|---|
| `detection_migrator` | Запуск миграций Alembic | Владелец БД и схемы `public`; создаёт и изменяет объекты |
| `detection_app` | Подключения FastAPI | Подключение, `USAGE` схемы/типов, DML в таблицах, использование последовательностей |

> В production у приложения и мигратора **разные пароли**. Не запускайте FastAPI от имени мигратора или суперпользователя PostgreSQL.

## 2. Запуск PostgreSQL и вход администратора

Если PostgreSQL 19 установлен через Homebrew:

```bash
brew services list
brew services start postgresql@19  # если служба ещё не запущена
psql -d postgres
```

Если `psql -d postgres` не работает, подключитесь под существующей административной ролью PostgreSQL. Для операций смены владельца нужны соответствующие полномочия.

Внутри `psql` можно посмотреть роли и базы:

```sql
\du
\l
```

## 3. Создание ролей и базы (только для новой установки)

Выполняйте команды от административной роли. **Если роль или БД уже существует, не создавайте её повторно** — перейдите к разделу 4.

```sql
CREATE ROLE detection_migrator LOGIN;
CREATE ROLE detection_app LOGIN;
```

Задайте надёжные **разные** пароли через интерактивные команды `psql` (так пароль не попадёт в текст SQL-команды или историю терминала):

```text
\password detection_migrator
\password detection_app
```

Создайте БД:

```sql
CREATE DATABASE detection_diseases
    OWNER detection_migrator
    ENCODING 'UTF8'
    TEMPLATE template0;
```

**Важно:** `CREATE DATABASE` выполняется вне транзакционного блока.

## 4. Если роли и БД уже существуют

Сообщения `role ... already exists` и `database ... already exists` не означают повреждение БД. Проверьте состояние:

```sql
\du
\l
```

При необходимости передайте владение БД мигратору (из административной сессии с достаточными правами):

```sql
ALTER DATABASE detection_diseases OWNER TO detection_migrator;
```

Подключитесь к рабочей БД:

```sql
\c detection_diseases
\dn+
```

При необходимости назначьте владельцем схемы `public` роль миграций:

```sql
ALTER SCHEMA public OWNER TO detection_migrator;
```

Смена владельца базы **не** меняет автоматически владельцев всех существующих таблиц, последовательностей и типов. Если объекты уже создавались под другой ролью, проверьте их владельцев (`\dt+`, `\ds+`, `\dT+`) и отдельно согласуйте перенос владения. Не удаляйте существующие объекты ради повторного запуска инструкций.

## 5. Права для роли приложения

Выполняйте в базе `detection_diseases` **от администратора либо роли с правом выдавать соответствующие привилегии**:

```sql
GRANT CONNECT ON DATABASE detection_diseases TO detection_app;
GRANT USAGE ON SCHEMA public TO detection_app;

-- На объекты, которые уже существуют:
GRANT SELECT, INSERT, UPDATE, DELETE
    ON ALL TABLES IN SCHEMA public TO detection_app;
GRANT USAGE, SELECT
    ON ALL SEQUENCES IN SCHEMA public TO detection_app;

-- На будущие объекты, создаваемые именно detection_migrator:
ALTER DEFAULT PRIVILEGES
    FOR ROLE detection_migrator IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO detection_app;

ALTER DEFAULT PRIVILEGES
    FOR ROLE detection_migrator IN SCHEMA public
    GRANT USAGE, SELECT ON SEQUENCES TO detection_app;

ALTER DEFAULT PRIVILEGES
    FOR ROLE detection_migrator IN SCHEMA public
    GRANT USAGE ON TYPES TO detection_app;
```

**Права на существующие ENUM:** в PostgreSQL **нет** команды `GRANT USAGE ON ALL TYPES IN SCHEMA public`. Если типы уже существуют, выдайте `GRANT USAGE ON TYPE public.<имя_типа> TO detection_app` для каждого из них (например, `user_role`, `sex`, `session_status`, `screening_level`). Для новых типов правило `ALTER DEFAULT PRIVILEGES ... ON TYPES` сработает автоматически, если тип создала роль `detection_migrator`.

**Замечания по безопасности:**
- Не выдавайте `detection_app` права `CREATE` на схему `public` и не назначайте эту роль владельцем таблиц.
- В современных версиях PostgreSQL схема `public` обычно не даёт `CREATE` всем пользователям по умолчанию, но проверьте текущие права (`\dn+`). При необходимости администратор может выполнить `REVOKE CREATE ON SCHEMA public FROM PUBLIC;`.
- `ALTER DEFAULT PRIVILEGES` действует **только на будущие объекты** и только для указанной создающей роли. Если миграции запускаются под другой ролью, правила нужно пересмотреть.
- `ON ALL TABLES` включает представления и некоторые другие табличные объекты. Для строгого принципа минимальных привилегий выдавайте права по конкретным объектам, если это требуется политикой доступа.

## 6. Проверка прав и подключения

В `psql`:

```sql
SELECT current_database(), current_user;
\du
\dn+
\ddp

SELECT datname, pg_get_userbyid(datdba) AS owner
FROM pg_database
WHERE datname = 'detection_diseases';
```

Выйдите из `psql` (`\q`) и проверьте оба подключения из терминала:

```bash
psql -h localhost -U detection_app -d detection_diseases -c 'SELECT current_user, current_database();'
psql -h localhost -U detection_migrator -d detection_diseases -c 'SELECT current_user, current_database();'
```

Пароли будут запрошены интерактивно. Если подключение по TCP требует пароль, это ожидаемо.

## 7. Конфигурация FastAPI

Для локальной разработки создайте `backend/.env` (**не коммитьте его**):

```dotenv
ENVIRONMENT=development
DB_HOST=localhost
DB_PORT=5432
DB_NAME=detection_diseases
DB_USER=detection_app
DB_PASSWORD=replace_with_app_password
DB_POOL_SIZE=5
DB_MAX_OVERFLOW=5
DB_POOL_TIMEOUT=30
DB_POOL_RECYCLE=1800
```

В production передавайте параметры через секреты окружения или систему управления секретами. Приложение должно использовать `detection_app`, а не `detection_migrator`.

Добавьте в `.gitignore`:

```gitignore
backend/.env
backend/.env.*
!backend/.env.example
```

И создайте `backend/.env.example` без настоящих секретов.

## 8. Подготовка окружения и Alembic

Все команды ниже запускаются **из `backend/`**. Python и Alembic должны быть установлены в одном виртуальном окружении:

```bash
cd backend
source venv/bin/activate  # или .venv/bin/activate — в зависимости от имени окружения
python -m pip install 'sqlalchemy[asyncio]' asyncpg alembic pydantic-settings
python -m alembic --version
```

Проверяйте путь интерпретатора командой `which python`. Используйте `python -m alembic`, чтобы не запускать случайно глобальный Alembic из `/Library/Frameworks/Python.framework/...`.

**Не выполняйте повторно `alembic init`**, если в репозитории уже находятся `alembic.ini` и `alembic/env.py`. Для новых инсталляций проекта эти файлы берутся из Git. Команда `alembic init -t async alembic` нужна только при самом первом добавлении Alembic в новый проект.

В `alembic/env.py` должны быть настроены:

- импорт `app.models`, регистрирующий все ORM-модели;
- `target_metadata = Base.metadata` из `app.db.base`;
- асинхронное подключение `postgresql+asyncpg`;
- загрузка реквизитов PostgreSQL из `app.core.config`;
- `compare_type=True` при сравнении схем.

Проверить регистрацию ORM-моделей **без обращения к БД**:

```bash
python - <<'PYCODE'
import app.models
from sqlalchemy.orm import configure_mappers
from app.db.base import Base

configure_mappers()
print('ORM OK; tables:', len(Base.metadata.tables))
print(*sorted(Base.metadata.tables), sep='\n')
PYCODE
```

Ожидаются **15 прикладных таблиц**. `alembic_version` — служебная таблица; Alembic создаст её отдельно.

### Учётные данные мигратора

Локальный `backend/.env` содержит `DB_USER=detection_app` и пароль приложения. **Для Alembic переопределите эти значения** и используйте роль `detection_migrator`.

На macOS (zsh) в текущем терминале можно ввести пароль без эха:

```bash
read -s 'MIGRATOR_PASSWORD?Пароль detection_migrator: '
echo
```

Каждую команду Alembic, обращающуюся к базе, запускайте так:

```bash
DB_USER=detection_migrator DB_PASSWORD="$MIGRATOR_PASSWORD" \
  python -m alembic current
```

Значение `MIGRATOR_PASSWORD` остаётся переменной только текущей оболочки; в командной строке оно не вводится буквально. В production используйте отдельный секрет в CI/CD. После работы: `unset MIGRATOR_PASSWORD`.

> Если `DB_HOST`, `DB_NAME` и прочие параметры берутся из `.env`, Pydantic Settings использует их, но `DB_USER` и `DB_PASSWORD` получит из переменных окружения команды. Не храните пароль мигратора в Git.

## 9. Первая миграция (чистая база)

В репозитории уже есть **проверенная по структуре первая миграция**:

```text
backend/alembic/versions/65b17530f4eb_initial_schema.py
```

Её идентификатор: `65b17530f4eb`, предшествующей ревизии нет (`down_revision = None`). При развёртывании другого окружения **не генерируйте новую initial schema** — применяйте существующий файл из Git.

Первая миграция создаёт:

- 14 таблиц (`users`, `patient_profiles`, `screening_sessions`, `screening_answers`, `screening_results`, `symptom_entries`, `medications`, `medication_intake_log`, `lab_results`, `visits`, `reminders`, `report_exports`, `knowledge_articles`, `access_audit`);
- 9 PostgreSQL ENUM: `user_role`, `sex`, `session_status`, `screening_level`, `intake_status`, `data_source`, `review_status`, `reminder_type`, `audit_action`;
- первичные и внешние ключи, `UNIQUE`, `CHECK` и нужные индексы;
- функцию `public.set_updated_at()` и триггеры `BEFORE UPDATE` на `users`, `patient_profiles`, `knowledge_articles`.

**Перед применением:** убедитесь, что база новая или у неё нет конфликтующих прикладных таблиц; мигратор владеет схемой `public`/имеет права на DDL; первая миграция содержит создание ENUM **до** таблиц, где используется `create_type=False`.

Проверка файлов миграций и состояния БД:

```bash
python -m compileall -q alembic/versions
python -m alembic heads
DB_USER=detection_migrator DB_PASSWORD="$MIGRATOR_PASSWORD" \
  python -m alembic current
```

На чистой базе `current` может ничего не вывести. `heads` должен показывать `65b17530f4eb (head)` **только пока новых миграций в проекте нет**.

Примените **все недостающие** миграции до актуальной версии:

```bash
DB_USER=detection_migrator DB_PASSWORD="$MIGRATOR_PASSWORD" \
  python -m alembic upgrade head
```

При успешном выполнении Alembic запишет версию в `alembic_version`. Повторный `upgrade head` ничего не пересоздаёт, если БД уже на актуальной ревизии.

Проверьте результат:

```bash
DB_USER=detection_migrator DB_PASSWORD="$MIGRATOR_PASSWORD" \
  python -m alembic current
psql -h localhost -U detection_migrator -d detection_diseases
```

Внутри `psql`:

```sql
SELECT version_num FROM alembic_version;
\dt
\dT
SELECT typname FROM pg_type
WHERE typtype = 'e' AND typnamespace = 'public'::regnamespace
ORDER BY typname;
```

После начальной миграции `version_num` должен быть `65b17530f4eb` (если нет более новых миграций).

## 10. Проверяем триггеры и права приложения

### Триггеры `updated_at`

```sql
SELECT c.relname AS table_name, t.tgname AS trigger_name, t.tgenabled
FROM pg_trigger t
JOIN pg_class c ON c.oid = t.tgrelid
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND NOT t.tgisinternal
ORDER BY c.relname, t.tgname;
```

Ожидаются три включённых (`tgenabled = 'O'`) триггера: `trg_users_updated_at`, `trg_patient_profiles_updated_at`, `trg_knowledge_articles_updated_at`.

Просмотреть функцию:

```sql
SELECT pg_get_functiondef('public.set_updated_at()'::regprocedure);
```

Функция из первоначальной миграции использует `CURRENT_TIMESTAMP` (время **начала транзакции**). При нескольких `UPDATE` внутри одной транзакции время может не различаться. Для отдельной проверки поведения без сохранения данных можно использовать `BEGIN`, временную тестовую запись и `ROLLBACK`. Не меняйте вручную функцию в рабочей базе: дальнейшие изменения её тела проводите через новую миграцию.

### Права на ENUM и таблицы

```sql
SELECT typname,
       has_type_privilege('detection_app', oid, 'USAGE') AS app_has_usage
FROM pg_type
WHERE typtype = 'e' AND typnamespace = 'public'::regnamespace
ORDER BY typname;

SELECT has_table_privilege('detection_app', 'public.users', 'SELECT') AS can_select_users;
SELECT has_sequence_privilege('detection_app',
       'public.symptom_entries_id_seq', 'USAGE') AS can_use_entry_sequence;
```

Все девять значений `app_has_usage` должны быть `true`. Если уже существовавшему типу не выданы права, выдайте `GRANT USAGE ON TYPE public.<тип> TO detection_app` от владельца/администратора. PostgreSQL **не поддерживает** `GRANT ... ON ALL TYPES IN SCHEMA`.

Обратите внимание: `ALTER DEFAULT PRIVILEGES` из раздела 5 действует на **будущие** объекты, созданные соответствующей ролью. Новые таблицы и ENUM должны создаваться под `detection_migrator`. Само приложение использует `detection_app`.

## 11. Как в дальнейшем делать новые миграции

Обычный цикл разработки:

1. Измените SQLAlchemy-модели (`app/models/`), включая ограничения и индексы.
2. Убедитесь, что новая модель импортирована в `app/models/__init__.py`.
3. Убедитесь, что локальная БД актуальна: `python -m alembic current` и `python -m alembic heads` под мигратором.
4. Сгенерируйте **новую**, а не переписывайте применённую миграцию:

```bash
DB_USER=detection_migrator DB_PASSWORD="$MIGRATOR_PASSWORD" \
  python -m alembic revision --autogenerate -m "add example feature"
```

5. **Вручную проверьте** новый файл в `alembic/versions/`: типы, `nullable`, значения по умолчанию, порядок DDL, индексы, CHECK, FK, ENUM и `upgrade()/downgrade()`. Autogenerate не распознаёт надёжно все изменения PostgreSQL ENUM, триггеров и некоторые CHECK-ограничения; для них иногда нужен ручной `op.execute()`.
6. Примените миграцию **сначала локально или на отдельной тестовой БД**:

```bash
DB_USER=detection_migrator DB_PASSWORD="$MIGRATOR_PASSWORD" \
  python -m alembic upgrade head
```

7. Проверьте актуальность и расхождения:

```bash
DB_USER=detection_migrator DB_PASSWORD="$MIGRATOR_PASSWORD" \
  python -m alembic current
DB_USER=detection_migrator DB_PASSWORD="$MIGRATOR_PASSWORD" \
  python -m alembic check
```

8. Запустите интеграционные тесты и закоммитьте **изменения моделей вместе с файлом миграции**. В staging/production применяйте закоммиченные миграции **отдельным шагом развёртывания до запуска новой версии приложения**, с резервной копией и планом восстановления.

Полезные команды:

| Команда | Назначение |
|---|---|
| `python -m alembic heads` | Последняя ревизия в коде |
| `python -m alembic current` | Ревизия применённая к текущей БД |
| `python -m alembic history --verbose` | История миграций |
| `python -m alembic upgrade head` | Применить все недостающие миграции |
| `python -m alembic upgrade +1` | Применить следующую ревизию |
| `python -m alembic downgrade -1` | Откатить одну ревизию **с осторожностью** |
| `python -m alembic check` | Проверить обнаруживаемые autogenerate изменения |

> Все команды, которые обращаются к БД, выполняйте с реквизитами **мигратора**, как в примерах выше. `heads` и `history` обычно не требуют доступа к БД.

### Важные правила

- **Не редактируйте уже применённые миграции**, если они могли попасть в другие окружения. Создавайте последующую корректирующую миграцию.
- **Не используйте `Base.metadata.create_all()` при старте FastAPI** — структуры управляются Alembic.
- **Не запускайте Alembic автоматически в каждом worker FastAPI**: миграции выполняются один раз на развёртывание.
- **Не используйте `alembic stamp head` для создания таблиц:** команда только записывает версию, ничего не создавая.
- Откат миграции, удаляющей столбцы/таблицы, может привести к потере данных. Перед production-изменениями проверяйте обратную совместимость и резервное копирование.

## 12. Типичные ошибки

| Симптом | Причина / что проверить |
|---|---|
| `role already exists`, `database already exists` | Объекты уже созданы: посмотрите `\du`, `\l`; не удаляйте их |
| `syntax error at or near TYPES` | `GRANT ... ON ALL TYPES IN SCHEMA` не существует; настройте `ALTER DEFAULT PRIVILEGES ... ON TYPES` или конкретные типы |
| `__table_args__ value must be a tuple` | В кортеже из одного `CheckConstraint`/`Index`/`UniqueConstraint` отсутствует завершающая запятая |
| `KnowledgeArticle is not defined` | Модель не импортирована в `app/models/__init__.py` или используется иной `Base`; проверьте `configure_mappers()` |
| `type "user_role" does not exist` | ENUM не создан до таблицы; проверьте первую миграцию и `create_type=False` |
| `permission denied for schema/table/sequence/type` | Права выданы не той роли, отсутствуют default privileges либо объект создан другим владельцем |
| `alembic current` ничего не выводит | На новой БД обычно нет применённых ревизий; проверьте подключение и `alembic_version` |
| `alembic` запускается из глобального Python | Запускайте `python -m alembic` внутри активного venv |
| `alembic check` сообщает изменения после применения | Сравните ORM с миграцией; имена CHECK, триггеры и ENUM могут требовать ручной проверки |

## 13. Контрольный список

- [ ] PostgreSQL запущен; БД `detection_diseases` существует.
- [ ] Созданы две разные роли, у них разные пароли.
- [ ] `detection_migrator` имеет DDL-права, `detection_app` — минимальные права для работы приложения.
- [ ] Настроены default privileges для таблиц, последовательностей и типов.
- [ ] `backend/.env` не попадает в Git.
- [ ] ORM-модели регистрируются и `configure_mappers()` проходит.
- [ ] Начальная миграция `65b17530f4eb` применена там, где это необходимо.
- [ ] Проверены все ENUM, обязательные индексы и три триггера `updated_at`.
- [ ] Выполнены `alembic current`, `alembic check`, интеграционные тесты.
- [ ] Новые миграции проходят review и попадают в Git вместе с моделями.

## Справка

- [PostgreSQL: GRANT](https://www.postgresql.org/docs/current/sql-grant.html)
- [PostgreSQL: ALTER DEFAULT PRIVILEGES](https://www.postgresql.org/docs/current/sql-alterdefaultprivileges.html)
- [Alembic: Autogenerate](https://alembic.sqlalchemy.org/en/latest/autogenerate.html)
- [Alembic: Operations](https://alembic.sqlalchemy.org/en/latest/ops.html)

## API личного кабинета

Из каталога `backend` установите зависимости командой `python -m pip install -r requirements.txt` и примените `alembic upgrade head` с правами мигратора. В Docker Compose миграции выполняет сервис `migrate`.

Все пути ниже начинаются с `/api/v1`. Тела запросов передаются в JSON. Схемы доступны в `/docs`.

| Метод и путь | Назначение |
|---|---|
| POST `/auth/register` | `email`, `password` (8–256 символов), `confirmPassword`, `consent: true`. Создаёт профиль и сессию. При повторном email возвращает 409. |
| POST `/auth/login` | `email`, `password`. При неверных данных возвращает 401. |
| POST `/auth/logout` | Отзывает текущий токен. |
| GET / PATCH `/account/profile` | Поля `name`, `birthYear`, `diagnosis`, `sex`. PATCH меняет только переданные поля. Для очистки используйте null. |
| GET / POST `/account/medications` | Список и добавление препарата. Поля `name`, `dosage`, `frequency`, `time` (текст), `reminder` (флаг, без отправки уведомлений). |
| PUT / DELETE `/account/medications/{id}` | Полная замена полей или снятие препарата с активного списка. |
| POST `/account/screenings/{id}/claim` | Привязка завершённой гостевой анкеты. Передайте её `session_token` в теле запроса. |
| GET `/account/screenings` | История от новых результатов к старым. Даты в ISO 8601. |
| GET `/account/screenings/{id}` | Детали результата. |
| GET `/account/screenings/{id}/report.pdf` | PDF для владельца. |

Регистрация и вход возвращают `access_token`, `token_type` и `expires_at`. Для выхода и всех запросов кабинета передавайте `Authorization: Bearer <access_token>`. Срок действия составляет 24 часа. Для нового скрининга пройдите гостевой сценарий и вызовите `claim` после завершения. После успешного ответа 204 удалите гостевой токен из хранилища клиента. Повторная привязка и гостевой доступ больше недоступны.

Для интеграционных тестов укажите отдельную тестовую БД с применёнными миграциями и выполните `ENVIRONMENT=testing python -m pytest -q`. Тесты создают записи в этой БД.
