# Учебный скрининг · connect

Ветка `connect` объединяет React, FastAPI и PostgreSQL. Для проверки достаточно этой ветки. Используйте только вымышленные ответы. Шкала `draft-v1` и тексты не утверждены для клинического применения.

## Запуск сайта

Установите Git и Docker с Compose v2 или новее. В Windows запустите Docker Desktop в режиме контейнеров Linux. Для первой сборки нужен интернет.

```sh
git clone --branch connect --single-branch https://github.com/SergeySudarkin/detectionDiseases.git
cd detectionDiseases
docker compose up -d --build --wait
```

Откройте [анкету](http://127.0.0.1:5173/screening) или [описание API](http://127.0.0.1:8000/docs). При первом запуске PostgreSQL создаст роли и пустую БД. Сервис `migrate` применит миграции и завершится с кодом 0. Приложение работает от роли `detection_app`. Пароли в Compose предназначены только для локального стенда. Порт БД не публикуется.

Если порты заняты, задайте переменные `WEB_PORT` и `API_PORT` перед запуском. Для просмотра состояния используйте `docker compose ps -a`. Для диагностики выполните `docker compose logs migrate api web`. Команда `docker compose down` остановит стенд и сохранит БД.

## Автономная проверка

Запустите из корня проекта в PowerShell. Предварительный запуск сайта не требуется.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\verify.ps1
```

В PowerShell 7 на macOS и Linux выполните `pwsh -NoProfile -File ./verify.ps1`. Скрипт создаёт отдельный проект Compose с временной БД и свободными портами. Он проверяет запуск, миграцию, тесты Python, ESLint, сборку React и браузерные сценарии Chromium. При ошибке команда возвращает ненулевой код. В конце скрипт удаляет тестовое окружение. Рабочая БД сохраняется.

Без PowerShell можно выполнить проверки на запущенном учебном стенде. В его БД останутся тестовые сессии.

```sh
docker compose exec -T api python -m pytest -p no:cacheprovider -q
docker compose run --rm --build --no-deps checks
```

- Тесты Python проверяют веса, границы 4, 5, 10 и 11 баллов, приоритет флага, пропуски и недопустимые ответы.
- Playwright проходит 22 вопроса, проверяет повторные изменения, восстановление, флаги, завершение, доступ по токену, отчёт PDF и новую сессию. Часть сетевых сбоев имитируется в браузере.

## Гостевая сессия

После подтверждения дисклеймера браузер создаёт сессию. Сервер хранит ответы и считает баллы. Браузер отправляет токен в заголовке `Authorization: Bearer`. В `sessionStorage` остаются идентификатор, токен, текущий блок, просмотренные предупреждения и очередь неподтверждённых ответов. После записи браузер удаляет ответ из очереди. При перезагрузке той же вкладки он повторяет неподтверждённые записи и запрашивает состояние с сервера. После закрытия вкладки восстановление доступа не гарантируется.

Пример для проверки флага — выберите «да» в V1, продолжите и измените ответ. Уже зарегистрированный флаг сохраняет приоритет. Новый флаг V2 снова вызывает предупреждение. При повторном прохождении создаётся отдельная сессия.

Стенд рассчитан на одну анкету `rheuma_screening_v1`. Регистрация и личный кабинет остаются макетами. Для согласования с куратором остаются формулировки результатов и пороги.

## Запуск без Docker в Windows

Нужны Python 3.12, Node.js 24 и PostgreSQL. Создайте роли, БД `detection_diseases` и права по разделам 3–6 [инструкции PostgreSQL](backend/README.md). SQL можно выполнить через psql. Скопируйте `backend/.env.example` в `backend/.env` и укажите локальный пароль приложения. Не публикуйте файл с паролями.

В первом окне PowerShell выполните команды из корня репозитория.

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python -m pip install -r backend/requirements.txt
Set-Location backend
$credential = Get-Credential -UserName detection_migrator -Message 'Пароль мигратора'
try {
    $env:DB_USER = $credential.UserName
    $env:DB_PASSWORD = $credential.GetNetworkCredential().Password
    ..\.venv\Scripts\python -m alembic upgrade head
    if ($LASTEXITCODE -ne 0) { throw 'Ошибка миграции' }
} finally {
    Remove-Item Env:DB_USER, Env:DB_PASSWORD -ErrorAction SilentlyContinue
}
..\.venv\Scripts\python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Во втором окне выполните команды из корня репозитория.

```powershell
npm ci
npm run dev -- --host 127.0.0.1
```

Vite пересылает запросы `/api` на `http://127.0.0.1:8000`. Для другого адреса задайте `API_TARGET` перед запуском Vite.
