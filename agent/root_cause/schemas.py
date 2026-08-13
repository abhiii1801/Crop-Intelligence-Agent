from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field

class EvidenceSignal(BaseModel):
    metric: str
    observed_value: Any
    expected_range: Optional[str] = None
    signal_strength: float = Field(..., ge=0.0, le=1.0)
    description: str

class CandidateCause(BaseModel):
    cause_id: str
    cause_name: str
    category: str
    confidence_score: float = Field(..., ge=0.0, le=1.0)
    evidence_signals: List[EvidenceSignal]
    summary: str

class DiagnosisReport(BaseModel):
    field_id: str
    evaluation_date: str
    primary_cause: CandidateCause
    all_causes: List[CandidateCause]
    summary_recommendation: str
