from typing import Literal, Optional
from pydantic import BaseModel, Field, field_validator


EmotionType = Literal[
    "comfortable",
    "hesitant",
    "worried",
    "confused",
    "upset",
    "trusting",
]

SignalStatus = Literal["observed", "not_observed"]

ShowerDecision = Literal["undecided", "agreed", "refused", "needs_more_time"]


class ChatMessageItem(BaseModel):
    role: Literal["student", "margaret"]
    content: str = Field(..., min_length=1, max_length=2000)


class ChatRequest(BaseModel):
    session_id: str = Field(..., min_length=1, max_length=128)
    student_message: str = Field(..., min_length=1, max_length=2000)
    conversation_history: list[ChatMessageItem] = Field(default_factory=list)
    session_summary: Optional[str] = Field(default=None, max_length=4000)
    resume_from_pause: bool = False

    @field_validator("student_message")
    @classmethod
    def strip_non_empty(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("student_message cannot be empty")
        return cleaned


class InteractionSignals(BaseModel):
    empathy: SignalStatus = "not_observed"
    active_listening: SignalStatus = "not_observed"
    consent: SignalStatus = "not_observed"
    respectful_language: SignalStatus = "not_observed"


class SafetyStatus(BaseModel):
    distress_detected: bool = False
    pause_session: bool = False
    layer: Optional[Literal["deterministic", "ai_classifier"]] = None
    message: Optional[str] = None


class TokenUsage(BaseModel):
    prompt_tokens: Optional[int] = None
    candidates_tokens: Optional[int] = None
    total_tokens: Optional[int] = None


class ChatResponse(BaseModel):
    reply: str
    emotion: EmotionType
    memory_updates: list[str] = Field(default_factory=list)
    interaction_signals: InteractionSignals
    safety: SafetyStatus
    session_summary: str = ""
    fallback_mode: bool = False
    fallback_reason: Optional[str] = None
    latency_ms: int = 0
    token_usage: Optional[TokenUsage] = None


class FeedbackRequest(BaseModel):
    session_id: str = Field(..., min_length=1, max_length=128)
    transcript: list[ChatMessageItem] = Field(default_factory=list)
    session_summary: Optional[str] = Field(default=None, max_length=4000)
    emotions_history: list[EmotionType] = Field(default_factory=list)


class FeedbackCategory(BaseModel):
    category: str
    status: Literal["demonstrated", "developing", "needs_attention", "not_enough_evidence"]
    observation: str
    evidence: str
    suggestion: Optional[str] = None


class AlternativeResponseExample(BaseModel):
    original_student_statement: str
    suggested_alternative: str
    rationale: str


class FeedbackReportResponse(BaseModel):
    overall_summary: str
    categories: list[FeedbackCategory]
    what_went_well: list[str] = Field(default_factory=list)
    what_could_be_improved: list[str] = Field(default_factory=list)
    try_saying_instead: Optional[AlternativeResponseExample] = None
    final_reflection: str
    fallback_mode: bool = False
    fallback_reason: Optional[str] = None
    latency_ms: int = 0


class SessionResetRequest(BaseModel):
    session_id: str = Field(..., min_length=1, max_length=128)


class HealthResponse(BaseModel):
    status: str
    groq_configured: bool
    model: str
