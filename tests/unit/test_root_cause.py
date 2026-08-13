import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../')))

from agent.root_cause.engine import get_root_cause_analyzer
from agent.root_cause.schemas import DiagnosisReport
from agent.planner import generate_investigation_plan

def test_root_cause_analyzer():
    analyzer = get_root_cause_analyzer()
    report = analyzer.analyze_field("F001")
    
    assert isinstance(report, DiagnosisReport)
    assert report.field_id == "F001"
    assert report.primary_cause is not None
    assert report.primary_cause.confidence_score > 0.0
    assert len(report.all_causes) >= 5
    assert "F001" in report.summary_recommendation

def test_investigation_planner():
    plan = generate_investigation_plan("Why did field F001 yield drop?", field_id="F001")
    assert plan["field_id"] == "F001"
    assert len(plan["investigation_plan"]) == 7
    assert "analyze_root_cause" in plan["investigation_plan"][3]
