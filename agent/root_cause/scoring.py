from typing import List, Tuple
from agent.root_cause.schemas import EvidenceSignal, CandidateCause

def calculate_cause_confidence(signals: List[EvidenceSignal], category: str) -> Tuple[float, str]:
    """
    Calculates weighted confidence score (0.00 - 1.00) for a candidate cause based on observational evidence signals.
    """
    if not signals:
        return 0.05, "No supportive telemetry signals observed."
        
    # Weight signals based on strength
    total_score = sum(s.signal_strength for s in signals)
    # Normalize score between 0.15 and 0.95
    confidence = min(0.95, max(0.15, total_score / (len(signals) + 0.3)))
    
    # Generate evidence summary
    signal_descriptions = [f"- {s.description} (Observed: {s.observed_value}, Expected: {s.expected_range})" for s in signals]
    summary = f"Identified {len(signals)} evidence signal(s):\n" + "\n".join(signal_descriptions)
    
    return round(confidence, 2), summary

def rank_candidate_causes(evaluated_causes: List[CandidateCause]) -> List[CandidateCause]:
    """Sorts evaluated candidate causes by confidence score in descending order."""
    return sorted(evaluated_causes, key=lambda c: c.confidence_score, reverse=True)
