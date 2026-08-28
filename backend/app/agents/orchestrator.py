"""
Agent Orchestrator
--------------------
Runs the full multi-agent pipeline against a single bug, in the order
described in the project brief:

  1. Triage Agent            -> severity, priority, category
  2. Log Analysis Agent      -> parsed stack trace / failure point
  3. Duplicate Detection     -> top-5 similar past bugs (uses Triage's
                                 category-agnostic corpus; independent of
                                 step 1's prediction so it isn't biased by it)
  4. Root Cause Agent        -> RAG explanation grounded in step 3's
                                 resolved matches + step 2's exception type
  5. Remediation Agent       -> fix suggestion + best practices + estimate,
                                 grounded in the same evidence as step 4

Each agent is independent and unit-testable; this module only sequences
them and shapes the combined result.
"""
from dataclasses import dataclass, asdict
from typing import List, Optional

from app.agents.triage import TriageAgent, TriageResult
from app.agents.log_analysis import LogAnalysisAgent, LogAnalysisResult
from app.agents.duplicate_detection import DuplicateDetectionAgent, DuplicateMatch
from app.agents.root_cause import RootCauseAgent, RootCauseResult
from app.agents.remediation import RemediationAgent, RemediationResult


@dataclass
class PipelineResult:
    triage: TriageResult
    log_analysis: LogAnalysisResult
    duplicates: List[DuplicateMatch]
    root_cause: RootCauseResult
    remediation: RemediationResult

    def to_dict(self) -> dict:
        return {
            "triage": asdict(self.triage),
            "log_analysis": asdict(self.log_analysis),
            "duplicates": [asdict(d) for d in self.duplicates],
            "root_cause": asdict(self.root_cause),
            "remediation": asdict(self.remediation),
        }


class AgentOrchestrator:
    def __init__(self):
        self.triage_agent = TriageAgent()
        self.log_agent = LogAnalysisAgent()
        self.dup_agent = DuplicateDetectionAgent()
        self.root_cause_agent = RootCauseAgent()
        self.remediation_agent = RemediationAgent()

    def run(
        self,
        title: str,
        description: str,
        stack_trace: Optional[str],
        corpus: List[dict],
    ) -> PipelineResult:
        """
        corpus: other bugs to compare against, each a dict with keys
        id, title, description, status, resolution_notes (see
        DuplicateDetectionAgent.run for the exact shape).
        """
        triage = self.triage_agent.run(title, description, stack_trace)
        log_analysis = self.log_agent.run(stack_trace)

        query_text = f"{title} {description}"
        duplicates = self.dup_agent.run(query_text, corpus, top_k=5)

        root_cause = self.root_cause_agent.run(
            similar_resolved=duplicates,
            exception_type=log_analysis.exception_type,
            category=triage.category,
        )
        remediation = self.remediation_agent.run(
            similar_resolved=duplicates,
            exception_type=log_analysis.exception_type,
            category=triage.category,
            severity=triage.severity,
        )

        return PipelineResult(
            triage=triage,
            log_analysis=log_analysis,
            duplicates=duplicates,
            root_cause=root_cause,
            remediation=remediation,
        )
