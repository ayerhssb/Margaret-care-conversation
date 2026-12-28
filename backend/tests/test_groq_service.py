import json
from unittest.mock import Mock, patch

import pytest

from app.config import Settings
from app.models.schemas import ChatMessageItem
from app.services.groq_service import GroqService, GroqServiceError


def _settings() -> Settings:
    return Settings(
        groq_api_key="test-groq-key",
        groq_model="test-model",
        _env_file=None,
    )


def _mock_response(content: str) -> Mock:
    response = Mock()
    response.is_error = False
    response.json.return_value = {
        "choices": [{"message": {"content": content}}],
        "usage": {
            "prompt_tokens": 12,
            "completion_tokens": 7,
            "total_tokens": 19,
        },
    }
    return response


def test_groq_conversation_request_uses_json_mode_and_parses_usage() -> None:
    response = _mock_response(
        json.dumps(
            {
                "reply": "Hello, dear.",
                "emotion": "hesitant",
                "memory_updates": [],
                "interaction_signals": {},
                "shower_decision": "undecided",
                "student_distress_detected": False,
                "distress_reason": None,
            }
        )
    )
    with patch("app.services.groq_service.httpx.Client") as client_class:
        client_class.return_value.__enter__.return_value.post.return_value = response
        result, _, usage = GroqService(_settings()).generate_margaret_turn(
            student_message="Hello Margaret.",
            conversation_history=[],
            session_summary="",
        )

    call = client_class.return_value.__enter__.return_value.post.call_args
    assert call.args[0] == "https://api.groq.com/openai/v1/chat/completions"
    assert call.kwargs["headers"]["Authorization"] == "Bearer test-groq-key"
    assert call.kwargs["json"]["model"] == "test-model"
    assert call.kwargs["json"]["response_format"] == {"type": "json_object"}
    assert result.reply == "Hello, dear."
    assert usage is not None
    assert usage.total_tokens == 19


def test_groq_feedback_request_validates_feedback_json() -> None:
    response = _mock_response(
        json.dumps(
            {
                "overall_summary": "The student listened respectfully.",
                "categories": [],
                "what_went_well": [],
                "what_could_be_improved": [],
                "try_saying_instead": None,
                "final_reflection": "Respect the resident's choice.",
            }
        )
    )
    with patch("app.services.groq_service.httpx.Client") as client_class:
        client_class.return_value.__enter__.return_value.post.return_value = response
        result, _ = GroqService(_settings()).generate_feedback_report(
            transcript=[
                ChatMessageItem(role="student", content="Hello Margaret."),
                ChatMessageItem(role="margaret", content="Hello, dear."),
            ],
            session_summary="",
            emotions_history=[],
        )

    assert result.overall_summary == "The student listened respectfully."
    assert client_class.return_value.__enter__.return_value.post.call_args.kwargs["json"]["temperature"] == 0.3


def test_groq_service_requires_api_key() -> None:
    settings = Settings(_env_file=None)

    with pytest.raises(GroqServiceError, match="GROQ_API_KEY"):
        GroqService(settings).generate_margaret_turn(
            student_message="Hello Margaret.",
            conversation_history=[],
            session_summary="",
        )
