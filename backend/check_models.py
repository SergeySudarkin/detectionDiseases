from app import models
from sqlalchemy.orm import configure_mappers
from app.database.base import Base

configure_mappers()

for name in Base.metadata.tables:
    print(name)