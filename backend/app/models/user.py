from __future__ import annotations
import uuid
from datetime import datetime

from sqlalchemy import (
    DateTime,
    ForeignKey,
    LargeBinary,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import UUID, ENUM
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.enums import UserRole


from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from app.models.knowledge_article import KnowledgeArticle
    from app.models.patient_profile import PatientProfile
    from app.models.access_audit import AccessAudit


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=func.gen_random_uuid(),
    )

    email_hash: Mapped[bytes] = mapped_column(
        LargeBinary,
        unique=True,
        nullable=False,
    )

    password_hash: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    role: Mapped[UserRole] = mapped_column(
        ENUM(
            UserRole,
            name="user_role",
            values_callable=lambda enum: [
                item.value for item in enum
            ],
            create_type=False,
        ),
        nullable=False,
        server_default=UserRole.PATIENT.value,
    )

    consent_version: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    consent_accepted_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    patient_profile: Mapped["PatientProfile | None"] = relationship(
        "PatientProfile",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
        passive_deletes=True,
    )

    authored_articles: Mapped[list[KnowledgeArticle]] = relationship(
        "KnowledgeArticle",
        foreign_keys="KnowledgeArticle.author_id",
        back_populates="author",
    )

    reviewed_articles: Mapped[list[KnowledgeArticle]] = relationship(
        "KnowledgeArticle",
        foreign_keys="KnowledgeArticle.reviewer_id",
        back_populates="reviewer",
    )

    audit_actions: Mapped[list[AccessAudit]] = relationship(
        "AccessAudit",
        foreign_keys="AccessAudit.actor_user_id",
        back_populates="actor",
        passive_deletes=True,
    )
