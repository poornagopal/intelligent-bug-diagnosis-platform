import datetime
import enum

from sqlalchemy import (
    Column, Integer, String, Text, DateTime, ForeignKey, Enum as SAEnum, Boolean
)
from sqlalchemy.orm import relationship

from app.database import Base


class SeverityEnum(str, enum.Enum):
    critical = "Critical"
    high = "High"
    medium = "Medium"
    low = "Low"


class PriorityEnum(str, enum.Enum):
    p0 = "P0"
    p1 = "P1"
    p2 = "P2"
    p3 = "P3"


class StatusEnum(str, enum.Enum):
    open = "Open"
    in_progress = "In Progress"
    resolved = "Resolved"
    closed = "Closed"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(180), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(50), default="Developer")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    bugs = relationship("Bug", back_populates="reporter", foreign_keys="Bug.reporter_id", cascade="all, delete-orphan")


class Bug(Base):
    __tablename__ = "bugs"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    stack_trace = Column(Text, nullable=True)
    category = Column(String(100), nullable=True)
    module = Column(String(120), nullable=True)
    project = Column(String(120), nullable=True)

    severity = Column(SAEnum(SeverityEnum), default=SeverityEnum.medium, nullable=False)
    priority = Column(SAEnum(PriorityEnum), default=PriorityEnum.p2, nullable=False)
    status = Column(SAEnum(StatusEnum), default=StatusEnum.open, nullable=False)

    resolution_notes = Column(Text, nullable=True)
    resolved_at = Column(DateTime, nullable=True)

    reporter_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    reporter = relationship("User", back_populates="bugs", foreign_keys=[reporter_id])

    assignee_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    assignee = relationship("User", foreign_keys=[assignee_id])

    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    comments = relationship("Comment", back_populates="bug", cascade="all, delete-orphan", order_by="Comment.created_at")
    attachments = relationship("Attachment", back_populates="bug", cascade="all, delete-orphan")
    events = relationship("BugEvent", back_populates="bug", cascade="all, delete-orphan", order_by="BugEvent.created_at")
    analysis = relationship("BugAnalysis", back_populates="bug", uselist=False, cascade="all, delete-orphan")


class Comment(Base):
    __tablename__ = "comments"

    id = Column(Integer, primary_key=True, index=True)
    bug_id = Column(Integer, ForeignKey("bugs.id"), nullable=False)
    author_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    body = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    bug = relationship("Bug", back_populates="comments")
    author = relationship("User")


class Attachment(Base):
    __tablename__ = "attachments"

    id = Column(Integer, primary_key=True, index=True)
    bug_id = Column(Integer, ForeignKey("bugs.id"), nullable=False)
    filename = Column(String(255), nullable=False)
    stored_path = Column(String(500), nullable=False)
    content_type = Column(String(100), nullable=True)
    size_bytes = Column(Integer, default=0)
    uploaded_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Populated for image attachments when Tesseract OCR is available on the
    # host (see app/services/ocr.py). Null for non-image files, or if OCR
    # found no text, or if Tesseract isn't installed — all treated the same
    # by the frontend: no "add to stack trace" prompt is shown.
    extracted_text = Column(Text, nullable=True)

    bug = relationship("Bug", back_populates="attachments")
    uploaded_by = relationship("User")


class BugEvent(Base):
    """Timeline entries: created, status changes, comments, AI analysis runs."""
    __tablename__ = "bug_events"

    id = Column(Integer, primary_key=True, index=True)
    bug_id = Column(Integer, ForeignKey("bugs.id"), nullable=False)
    event_type = Column(String(50), nullable=False)
    detail = Column(String(500), nullable=True)
    actor_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    bug = relationship("Bug", back_populates="events")
    actor = relationship("User")


class BugAnalysis(Base):
    """Stores the latest AI multi-agent pipeline result for a bug (1:1)."""
    __tablename__ = "bug_analyses"

    id = Column(Integer, primary_key=True, index=True)
    bug_id = Column(Integer, ForeignKey("bugs.id"), unique=True, nullable=False)

    # Triage Agent
    predicted_severity = Column(SAEnum(SeverityEnum), nullable=True)
    predicted_priority = Column(SAEnum(PriorityEnum), nullable=True)
    predicted_category = Column(String(100), nullable=True)
    triage_confidence = Column(Integer, default=0)  # 0-100
    triage_reasoning = Column(Text, nullable=True)

    # Log Analysis Agent
    exception_type = Column(String(200), nullable=True)
    failure_file = Column(String(300), nullable=True)
    failure_line = Column(String(20), nullable=True)
    failure_function = Column(String(200), nullable=True)
    log_summary = Column(Text, nullable=True)

    # Duplicate Detection Agent (JSON-encoded list of matches)
    duplicates_json = Column(Text, nullable=True)

    # Root Cause Agent
    root_cause_text = Column(Text, nullable=True)
    root_cause_confidence = Column(Integer, default=0)  # 0-100
    grounded_on_json = Column(Text, nullable=True)  # bug ids used as RAG context

    # Remediation Agent
    suggested_fix = Column(Text, nullable=True)
    best_practices = Column(Text, nullable=True)
    prevention_tips = Column(Text, nullable=True)
    estimated_fix_time = Column(String(50), nullable=True)

    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    bug = relationship("Bug", back_populates="analysis")


class NotificationType(str, enum.Enum):
    bug_assigned = "bug_assigned"
    bug_resolved = "bug_resolved"
    critical_bug = "critical_bug"
    ai_analysis_complete = "ai_analysis_complete"


class Notification(Base):
    """
    In-app notification only — there is no email/websocket/push delivery
    mechanism. The frontend polls GET /api/notifications and shows a badge
    count; that's the full extent of "delivery" in this build.
    """
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    type = Column(SAEnum(NotificationType), nullable=False)
    message = Column(String(500), nullable=False)
    related_bug_id = Column(Integer, ForeignKey("bugs.id"), nullable=True)
    is_read = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    user = relationship("User", foreign_keys=[user_id])
    related_bug = relationship("Bug", foreign_keys=[related_bug_id])
