from unittest.mock import patch
from fastapi.testclient import TestClient

from app.main import app
from app.models.schemas import (
    FeedbackCategory,
    InteractionSignals,
    TokenUsage,
)
from app.services.groq_service import (
    GroqFeedbackOutput,
    GroqMargaretOutput,
    GroqServiceError,
)
from app.services.memory_service import memory_service


client = TestClient(app)


def test_health_endpoint() -> None:
    resp = client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert "groq_configured" in data
    assert "model" in data


def test_cors_headers() -> None:
    resp = client.options(
        "/api/chat",
        headers={
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "POST",
        },
    )
    assert resp.status_code == 200
    assert resp.headers.get("access-control-allow-origin") == "http://localhost:3000"


def test_empty_and_oversized_message_rejected() -> None:
    resp_empty = client.post(
        "/api/chat",
        json={
            "session_id": "test-empty",
            "student_message": "   ",
            "conversation_history": [],
        },
    )
    assert resp_empty.status_code == 422

    resp_long = client.post(
        "/api/chat",
        json={
            "session_id": "test-long",
            "student_message": "a" * 2001,
            "conversation_history": [],
        },
    )
    assert resp_long.status_code == 422


def test_distress_detection_layer1() -> None:
    resp = client.post(
        "/api/chat",
        json={
            "session_id": "test-distress",
            "student_message": "I can't handle this anymore, I'm really overwhelmed.",
            "conversation_history": [],
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["safety"]["distress_detected"] is True
    assert data["safety"]["pause_session"] is True
    assert data["safety"]["layer"] == "deterministic"
    assert "trainer" in data["safety"]["message"].lower()
    assert data["reply"] == ""


def test_ordinary_frustration_does_not_trigger_distress() -> None:
    resp = client.post(
        "/api/chat",
        json={
            "session_id": "test-frustration",
            "student_message": "I need help getting Margaret to feel comfortable, this is a bit tricky.",
            "conversation_history": [],
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["safety"]["distress_detected"] is False
    assert data["safety"]["pause_session"] is False


def test_layer2_ai_distress_classification() -> None:
    mock_out = GroqMargaretOutput(
        reply="Should be discarded",
        emotion="hesitant",
        student_distress_detected=True,
        distress_reason="Student expressed emotional breakdown",
    )
    with patch(
        "app.services.groq_service.GroqService.generate_margaret_turn",
        return_value=(mock_out, 120, TokenUsage(prompt_tokens=10, candidates_tokens=5, total_tokens=15)),
    ):
        resp = client.post(
            "/api/chat",
            json={
                "session_id": "test-layer2",
                "student_message": "Honestly I am shaking and cannot continue this exercise.",
                "conversation_history": [],
            },
        )
    assert resp.status_code == 200
    data = resp.json()
    assert data["safety"]["distress_detected"] is True
    assert data["safety"]["pause_session"] is True
    assert data["safety"]["layer"] == "ai_classifier"
    assert data["reply"] == ""


def test_groq_error_triggers_labelled_fallback() -> None:
    with patch(
        "app.services.groq_service.GroqService.generate_margaret_turn",
        side_effect=GroqServiceError("Simulated API outage"),
    ):
        resp = client.post(
            "/api/chat",
            json={
                "session_id": "test-api-err",
                "student_message": "Hello Margaret, how are you feeling today?",
                "conversation_history": [],
            },
        )
    assert resp.status_code == 200
    data = resp.json()
    assert data["fallback_mode"] is True
    assert "Simulated API outage" in data["fallback_reason"]
    assert len(data["reply"]) > 0


def test_memory_continuity_and_session_reset() -> None:
    mock_out = GroqMargaretOutput(
        reply="Nice to meet you, Alex. I'm just worried about slipping in there.",
        emotion="worried",
        memory_updates=["Student's name is Alex", "Margaret fears slipping"],
        interaction_signals=InteractionSignals(
            empathy="observed",
            active_listening="observed",
            consent="not_observed",
            respectful_language="observed",
        ),
        shower_decision="undecided",
        student_distress_detected=False,
    )
    with patch(
        "app.services.groq_service.GroqService.generate_margaret_turn",
        return_value=(mock_out, 210, TokenUsage(prompt_tokens=100, candidates_tokens=40, total_tokens=140)),
    ):
        resp = client.post(
            "/api/chat",
            json={
                "session_id": "test-mem-1",
                "student_message": "Hi Margaret, I'm Alex. What's worrying you about the shower?",
                "conversation_history": [],
            },
        )
    assert resp.status_code == 200
    data = resp.json()
    assert data["fallback_mode"] is False
    assert data["emotion"] == "worried"
    assert "Margaret fears slipping" in data["session_summary"]
    assert data["token_usage"]["total_tokens"] == 140

    reset_resp = client.post("/api/session/reset", json={"session_id": "test-mem-1"})
    assert reset_resp.status_code == 200
    assert reset_resp.json()["cleared"] is True
    assert memory_service.clear_session("test-mem-1") is False


def test_fallback_respectful_vs_forceful() -> None:
    resp_respectful = client.post(
        "/api/chat",
        json={
            "session_id": "test-fallback-1",
            "student_message": "I understand you're worried about slipping. Would a non-slip mat help?",
            "conversation_history": [],
        },
    )
    assert resp_respectful.status_code == 200
    data1 = resp_respectful.json()
    assert data1["fallback_mode"] is True
    assert data1["emotion"] in ("trusting", "comfortable", "hesitant")
    assert data1["interaction_signals"]["empathy"] == "observed"

    resp_forceful = client.post(
        "/api/chat",
        json={
            "session_id": "test-fallback-2",
            "student_message": "Come on, you must shower now. Stop making excuses.",
            "conversation_history": [],
        },
    )
    assert resp_forceful.status_code == 200
    data2 = resp_forceful.json()
    assert data2["fallback_mode"] is True
    assert data2["emotion"] == "upset"
    assert data2["interaction_signals"]["respectful_language"] == "not_observed"


def test_short_conversation_feedback_insufficient_evidence() -> None:
    resp = client.post(
        "/api/feedback",
        json={
            "session_id": "test-short",
            "transcript": [
                {"role": "margaret", "content": "Oh, hello dear. I don't think I need a shower right now."},
                {"role": "student", "content": "Hello Margaret."},
            ],
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert len(data["categories"]) == 5
    for cat in data["categories"]:
        assert cat["status"] == "not_enough_evidence"


def test_multi_turn_feedback_respecting_refusal() -> None:
    mock_feedback = GroqFeedbackOutput(
        overall_summary="The student communicated calmly and respected Margaret's decision.",
        categories=[
            FeedbackCategory(
                category=name,
                status="demonstrated",
                observation="Respectful and patient communication observed.",
                evidence="Student said: 'That is completely okay, Margaret.'",
                suggestion=None,
            )
            for name in [
                "Communication and Empathy",
                "Active Listening",
                "Consent",
                "Dignity and Respect",
                "Adaptability",
            ]
        ],
        what_went_well=["Respected Margaret's refusal without pressuring her."],
        what_could_be_improved=[],
        try_saying_instead=None,
        final_reflection="Person-centred care prioritises dignity and consent.",
    )
    with patch(
        "app.services.groq_service.GroqService.generate_feedback_report",
        return_value=(mock_feedback, 320),
    ):
        resp = client.post(
            "/api/feedback",
            json={
                "session_id": "test-fb-1",
                "transcript": [
                    {"role": "margaret", "content": "I don't think I need a shower right now."},
                    {"role": "student", "content": "That's completely okay, Margaret. Can I ask what's worrying you?"},
                    {"role": "margaret", "content": "I'm a bit tired and cold."},
                    {"role": "student", "content": "I respect your choice. We can leave it for now."},
                ],
                "emotions_history": ["hesitant", "comfortable"],
            },
        )
    assert resp.status_code == 200
    data = resp.json()
    assert data["fallback_mode"] is False
    assert len(data["categories"]) == 5
    assert data["categories"][2]["category"] == "Consent"
    assert data["categories"][2]["status"] == "demonstrated"
