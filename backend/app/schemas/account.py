from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, SecretStr, field_validator, model_validator

from app.models.enums import ScreeningLevel, Sex


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Credentials(Input):
    email: EmailStr
    password: SecretStr = Field(min_length=1, max_length=256)


class Registration(Credentials):
    password: SecretStr = Field(min_length=8, max_length=256)
    confirmPassword: SecretStr
    consent: bool

    @model_validator(mode="after")
    def check_registration(self):
        if not self.consent:
            raise ValueError("Необходимо согласие на обработку данных")
        if self.password != self.confirmPassword:
            raise ValueError("Пароли не совпадают")
        return self


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_at: datetime


class Profile(Input):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str | None = Field(None, max_length=150)
    birthYear: int | None = Field(None, ge=1900)
    diagnosis: str | None = Field(None, max_length=500)
    sex: Sex | None = None

    @field_validator("birthYear", mode="before")
    @classmethod
    def empty_year(cls, value):
        return None if value == "" else value

    @field_validator("birthYear")
    @classmethod
    def valid_year(cls, value):
        if value is not None and value > date.today().year:
            raise ValueError("Год рождения не может быть в будущем")
        return value


class MedicationInput(Input):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=200)
    dosage: str = Field(min_length=1, max_length=200)
    frequency: str = Field(min_length=1, max_length=200)
    time: str = Field(min_length=1, max_length=200)
    reminder: bool = False


class MedicationView(MedicationInput):
    id: int


class GuestClaim(Input):
    session_token: UUID


class HistoryItem(BaseModel):
    id: UUID
    date: datetime
    score: int
    level: str
    status: ScreeningLevel
    hasRedFlags: bool
