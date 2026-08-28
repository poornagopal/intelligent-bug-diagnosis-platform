"""
Project Health Score
----------------------
A single 0-100 number summarizing overall bug-queue health, plus the status
label and component breakdown behind it. This is a documented heuristic,
not a statistically validated model — reasonable for guiding attention
(e.g. "health dropped this week, why?"), not for anything more rigorous.

Components (each capped so no single factor can dominate):
  - Open ratio        : share of all bugs still Open/In Progress   (max -25)
  - Critical open      : share of bugs that are Critical and unresolved (max -35)
  - Duplicate signal   : share of analyzed bugs with a likely-duplicate match
                          (similarity >= 50%) still open                (max -15)
  - Slow resolution    : average resolution time in hours, penalized
                          gradually past a 24h baseline                 (max -25)

score = 100 - (open_penalty + critical_penalty + duplicate_penalty + resolution_penalty)
"""
import datetime
import json
from dataclasses import dataclass, field
from typing import List

from sqlalchemy.orm import Session

from app import models

DUPLICATE_SIMILARITY_THRESHOLD = 50.0
RESOLUTION_BASELINE_HOURS = 24.0


@dataclass
class HealthScoreBreakdown:
    label: str
    penalty: float
    detail: str


@dataclass
class HealthScoreResult:
    score: int
    status: str
    total_bugs: int
    open_bugs: int
    critical_open_bugs: int
    resolved_bugs: int
    resolved_pct: float
    likely_duplicate_open_bugs: int
    avg_resolution_hours: float
    breakdown: List[HealthScoreBreakdown] = field(default_factory=list)


def _status_for(score: int) -> str:
    if score >= 85:
        return "Excellent"
    if score >= 70:
        return "Good"
    if score >= 50:
        return "Fair"
    if score >= 30:
        return "Poor"
    return "Critical"


def compute_health_score(db: Session) -> HealthScoreResult:
    bugs = db.query(models.Bug).all()
    total = len(bugs)

    if total == 0:
        return HealthScoreResult(
            score=100,
            status="Excellent",
            total_bugs=0,
            open_bugs=0,
            critical_open_bugs=0,
            resolved_bugs=0,
            resolved_pct=0.0,
            likely_duplicate_open_bugs=0,
            avg_resolution_hours=0.0,
            breakdown=[HealthScoreBreakdown("No bugs yet", 0.0, "Nothing to penalize — score starts at 100.")],
        )

    open_statuses = (models.StatusEnum.open, models.StatusEnum.in_progress)
    resolved_statuses = (models.StatusEnum.resolved, models.StatusEnum.closed)

    open_bugs = [b for b in bugs if b.status in open_statuses]
    resolved_bugs = [b for b in bugs if b.status in resolved_statuses]
    critical_open = [b for b in open_bugs if b.severity == models.SeverityEnum.critical]

    open_ratio = len(open_bugs) / total
    critical_ratio = len(critical_open) / total
    resolved_pct = round(len(resolved_bugs) / total * 100, 1)

    # Duplicate signal: among OPEN bugs that have been analyzed, how many have
    # a likely-duplicate match already in the knowledge base? A high count
    # here means the team is re-investigating things it has already solved.
    duplicate_open_count = 0
    for b in open_bugs:
        if b.analysis and b.analysis.duplicates_json:
            try:
                matches = json.loads(b.analysis.duplicates_json)
            except (TypeError, ValueError):
                matches = []
            if any(m.get("similarity", 0) >= DUPLICATE_SIMILARITY_THRESHOLD for m in matches):
                duplicate_open_count += 1
    duplicate_ratio = duplicate_open_count / total

    resolution_hours = [
        (b.resolved_at - b.created_at).total_seconds() / 3600
        for b in resolved_bugs
        if b.resolved_at and b.created_at
    ]
    avg_resolution_hours = round(sum(resolution_hours) / len(resolution_hours), 1) if resolution_hours else 0.0

    open_penalty = round(min(25.0, open_ratio * 25.0), 1)
    critical_penalty = round(min(35.0, critical_ratio * 100), 1)
    duplicate_penalty = round(min(15.0, duplicate_ratio * 30.0), 1)
    resolution_penalty = (
        round(min(25.0, max(0.0, (avg_resolution_hours - RESOLUTION_BASELINE_HOURS)) / 4.0), 1)
        if resolution_hours
        else 0.0
    )

    score = round(100 - (open_penalty + critical_penalty + duplicate_penalty + resolution_penalty))
    score = max(0, min(100, score))

    breakdown = [
        HealthScoreBreakdown(
            "Open bugs", -open_penalty,
            f"{len(open_bugs)} of {total} bugs are Open/In Progress ({open_ratio * 100:.0f}%)."
        ),
        HealthScoreBreakdown(
            "Critical bugs unresolved", -critical_penalty,
            f"{len(critical_open)} Critical-severity bugs are still open."
        ),
        HealthScoreBreakdown(
            "Likely duplicates open", -duplicate_penalty,
            f"{duplicate_open_count} open bugs closely match an already-resolved bug."
        ),
        HealthScoreBreakdown(
            "Resolution speed", -resolution_penalty,
            f"Average resolution time is {avg_resolution_hours}h"
            + (" (no resolved bugs yet)." if not resolution_hours else "."),
        ),
    ]

    return HealthScoreResult(
        score=score,
        status=_status_for(score),
        total_bugs=total,
        open_bugs=len(open_bugs),
        critical_open_bugs=len(critical_open),
        resolved_bugs=len(resolved_bugs),
        resolved_pct=resolved_pct,
        likely_duplicate_open_bugs=duplicate_open_count,
        avg_resolution_hours=avg_resolution_hours,
        breakdown=breakdown,
    )
