from pathlib import Path

from fastapi import Request
from sqlalchemy import text
from starlette.exceptions import HTTPException
from starlette.staticfiles import StaticFiles

from app.main import app


@app.get("/healthz", include_in_schema=False)
async def health(request: Request):
    async with request.app.state.database.engine.connect() as connection:
        await connection.execute(text("SELECT 1"))
    return {"status": "ok"}


class FrontendFiles(StaticFiles):
    async def get_response(self, path, scope):
        try:
            return await super().get_response(path, scope)
        except HTTPException as error:
            if (
                error.status_code != 404
                or path == "api"
                or path.startswith("api/")
                or Path(path).suffix
            ):
                raise
        return await super().get_response("index.html", scope)


app.mount("/", FrontendFiles(directory="dist", html=True))
