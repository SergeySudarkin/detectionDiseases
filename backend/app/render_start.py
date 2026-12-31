import asyncio
import os
import sys

import asyncpg
from sqlalchemy.engine import make_url


async def prepare_database(owner_user, owner_password):
    connection = await asyncpg.connect(
        host=os.environ["DB_HOST"],
        port=int(os.environ.get("DB_PORT", "5432")),
        database=os.environ["DB_NAME"],
        user=owner_user,
        password=owner_password,
    )
    try:
        # Serialize starts that share the same database.
        await connection.execute("SELECT pg_advisory_lock(137260912)")
        role = os.environ["DB_USER"]
        if role == owner_user:
            raise RuntimeError("The application and migration users must differ")
        role_exists = await connection.fetchval(
            "SELECT EXISTS(SELECT 1 FROM pg_roles WHERE rolname = $1)", role,
        )
        statement = await connection.fetchval(
            "SELECT format($1::text, $2::text, $3::text)",
            "ALTER ROLE %I LOGIN PASSWORD %L" if role_exists else "CREATE ROLE %I LOGIN PASSWORD %L",
            role,
            os.environ["DB_PASSWORD"],
        )
        await connection.execute(statement)

        migration_env = dict(os.environ, DB_USER=owner_user, DB_PASSWORD=owner_password)
        migration = await asyncio.create_subprocess_exec(
            sys.executable, "-m", "alembic", "upgrade", "head", env=migration_env,
        )
        if await migration.wait():
            raise RuntimeError("Database migrations failed")

        identifier = await connection.fetchval("SELECT quote_ident($1)", role)
        await connection.execute(f"GRANT USAGE ON SCHEMA public TO {identifier}")
        await connection.execute(
            f"GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO {identifier}"
        )
        await connection.execute(f"GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO {identifier}")
        await connection.execute(f"REVOKE ALL ON TABLE public.alembic_version FROM {identifier}")
    finally:
        await connection.close()


if __name__ == "__main__":
    database = make_url(os.environ.pop("RENDER_DATABASE_URL"))
    os.environ.update(
        DB_HOST=database.host,
        DB_PORT=str(database.port or 5432),
        DB_NAME=database.database,
    )
    asyncio.run(prepare_database(database.username, database.password))
    os.execv(sys.executable, [
        sys.executable, "-m", "uvicorn", "app.render_app:app",
        "--host", "0.0.0.0", "--port", os.environ.get("PORT", "10000"),
    ])
