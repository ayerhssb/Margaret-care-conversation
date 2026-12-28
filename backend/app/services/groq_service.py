import time
from typing import Any, Optional

import httpx
from pydantic import BaseModel, Field, ValidationError

from app.config import Settings
from app.models.schemas import (
    AlternativeResponseExample,
    ChatMessageItem,
    EmotionType,
    FeedbackCategory,
    InteractionSignals,
    ShowerDecision,
    TokenUsage,
)
from app.prompts.margaret_prompt import FEEDBACK_SYSTEM_PROMPT, MARGARET_SYSTEM_PROMPT


class GroqMargaretOutput(BaseModel):
    reply: str = Field(default="")
    emotion: EmotionType = "hesitant"
    memory_updates: list[str] = Field(default_factory=list)
    interaction_signals: InteractionSignals = Field(default_factory=InteractionSignals)
    shower_decision: ShowerDecision = "undecided"
    student_distress_detected: bool = False
    distress_reason: Optional[str] = None


class GroqFeedbackOutput(BaseModel):
    overall_summary: str
    categories: list[FeedbackCategory]
    what_went_well: list[str] = Field(default_factory=list)
    what_could_be_improved: list[str] = Field(default_factory=list)
    try_saying_instead: Optional[AlternativeResponseExample] = None
    final_reflection: str


class GroqServiceError(Exception):
    """Raised when Groq is unconfigured, unreachable, or returns invalid output."""


class GroqService:
    """Calls Groq's OpenAI-compatible chat completions API and validates JSON outputs."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    def _request_completion(
        self,
        system_prompt: str,
        user_prompt: str,
        temperature: float,
    ) -> tuple[str, int, Optional[TokenUsage]]:
        if not self.settings.is_groq_configured:
            raise GroqServiceError("GROQ_API_KEY is missing or not configured")

        start = time.perf_counter()
        try:
            with httpx.Client(timeout=self.settings.groq_timeout_seconds) as client:
                response = client.post(
                    "https://api.groq.com/openai/v1/chat/completions",
                    headers={
                        "Authorization": f"Bearer {self.settings.groq_api_key.strip()}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": self.settings.groq_model,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                        "temperature": temperature,
                        "response_format": {"type": "json_object"},
                    },
                )
        except httpx.HTTPError as exc:
            raise GroqServiceError(f"Groq API request failed: {exc}") from exc

        if response.is_error:
            detail = response.text.strip()
            raise GroqServiceError(
                f"Groq API request failed with HTTP {response.status_code}: {detail[:500]}"
            )

        try:
            payload: Any = response.json()
        except ValueError as exc:
            raise GroqServiceError("Groq returned an invalid response body.") from exc

        if not isinstance(payload, dict):
            raise GroqServiceError("Groq returned an unexpected response format.")

        choices = payload.get("choices")
        if not isinstance(choices, list) or not choices or not isinstance(choices[0], dict):
            raise GroqServiceError("Groq returned no completion choices.")
        message = choices[0].get("message")
        content = message.get("content") if isinstance(message, dict) else None
        if not isinstance(content, str) or not content.strip():
            raise GroqServiceError("Groq returned an empty response.")

        usage_data = payload.get("usage")
        token_usage = None
        if isinstance(usage_data, dict):
            prompt_tokens = usage_data.get("prompt_tokens")
            completion_tokens = usage_data.get("completion_tokens")
            total_tokens = usage_data.get("total_tokens")
            if any(value is not None for value in (prompt_tokens, completion_tokens, total_tokens)):
                token_usage = TokenUsage(
                    prompt_tokens=prompt_tokens,
                    candidates_tokens=completion_tokens,
                    total_tokens=total_tokens,
                )

        return content, int((time.perf_counter() - start) * 1000), token_usage

    def generate_margaret_turn(
        self,
        student_message: str,
        conversation_history: list[ChatMessageItem],
        session_summary: str,
    ) -> tuple[GroqMargaretOutput, int, Optional[TokenUsage]]:
        history_lines: list[str] = []
        for item in conversation_history[-16:]:
            speaker = "Student" if item.role == "student" else "Margaret"
            history_lines.append(f"{speaker}: {item.content}")
        history_text = "\n".join(history_lines) if history_lines else "(Conversation just started)"

        user_prompt = (
            f"### SESSION MEMORY SUMMARY\n{session_summary or 'None yet.'}\n\n"
            f"### RECENT CONVERSATION\n{history_text}\n\n"
            f"### LATEST STUDENT MESSAGE\nStudent: {student_message}\n\n"
            "Respond as Margaret in JSON matching the schema."
        )

        raw_text, latency_ms, token_usage = self._request_completion(
            system_prompt=MARGARET_SYSTEM_PROMPT,
            user_prompt=user_prompt,
            temperature=0.7,
        )
        try:
            validated = GroqMargaretOutput.model_validate_json(raw_text)
            return validated, latency_ms, token_usage
        except (ValidationError, ValueError) as exc:
            raise GroqServiceError(f"Groq returned invalid conversation JSON: {exc}") from exc

    def generate_feedback_report(
        self,
        transcript: list[ChatMessageItem],
        session_summary: str,
        emotions_history: list[str],
    ) -> tuple[GroqFeedbackOutput, int]:
        transcript_lines = [
            f"{'Student' if m.role == 'student' else 'Margaret'}: {m.content}"
            for m in transcript
        ]
        transcript_text = "\n".join(transcript_lines)
        emotions_text = ", ".join(emotions_history) if emotions_history else "Not tracked"

        user_prompt = (
            f"### SESSION SUMMARY\n{session_summary or 'None'}\n\n"
            f"### MARGARET'S EMOTIONAL PROGRESSION\n{emotions_text}\n\n"
            f"### FULL TRANSCRIPT\n{transcript_text}\n\n"
            "Generate the evidence-based feedback report in JSON matching the schema."
        )

        raw_text, latency_ms, _ = self._request_completion(
            system_prompt=FEEDBACK_SYSTEM_PROMPT,
            user_prompt=user_prompt,
            temperature=0.3,
        )
        try:
            validated = GroqFeedbackOutput.model_validate_json(raw_text)
            return validated, latency_ms
        except (ValidationError, ValueError) as exc:
            raise GroqServiceError(f"Groq returned invalid feedback JSON: {exc}") from exc
