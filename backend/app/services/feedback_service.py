from app.config import Settings
from app.models.schemas import (
    FeedbackCategory,
    FeedbackReportResponse,
    FeedbackRequest,
)
from app.services.groq_service import GroqService, GroqServiceError
from app.services.memory_service import memory_service


CATEGORY_NAMES = [
    "Communication and Empathy",
    "Active Listening",
    "Consent",
    "Dignity and Respect",
    "Adaptability",
]

DEFAULT_REFLECTION = (
    "Person-centred care prioritises the resident's comfort, dignity, autonomy, and consent. "
    "A respectful conversation where a resident feels heard—even if they decline a shower—is a meaningful success."
)


def _insufficient_evidence_report(reason: str, fallback_mode: bool = False, fallback_reason: str | None = None) -> FeedbackReportResponse:
    categories = [
        FeedbackCategory(
            category=name,
            status="not_enough_evidence",
            observation="Not enough evidence in this conversation to assess this area.",
            evidence="Too few student turns were recorded in the transcript.",
            suggestion="Continue the conversation for a few more turns to practice exploring Margaret's concerns.",
        )
        for name in CATEGORY_NAMES
    ]
    return FeedbackReportResponse(
        overall_summary=reason,
        categories=categories,
        what_went_well=[],
        what_could_be_improved=["Engage in a longer dialogue so there is enough evidence to review your communication approach."],
        try_saying_instead=None,
        final_reflection=DEFAULT_REFLECTION,
        fallback_mode=fallback_mode,
        fallback_reason=fallback_reason,
        latency_ms=0,
    )


def _fallback_feedback_report(request: FeedbackRequest, reason: str) -> FeedbackReportResponse:
    student_turns = [m.content for m in request.transcript if m.role == "student"]
    if len(student_turns) < 2:
        return _insufficient_evidence_report(
            "This session ended after only one or two messages, so there is not enough evidence to evaluate communication skills.",
            fallback_mode=True,
            fallback_reason=reason,
        )

    first_quote = student_turns[0][:140]
    categories = [
        FeedbackCategory(
            category=name,
            status="not_enough_evidence",
            observation=(
                "Detailed AI evaluation is unavailable in fallback mode. "
                "Review your transcript against person-centred care principles."
            ),
            evidence=f'Student said: "{first_quote}"',
            suggestion="Reflect on whether you acknowledged Margaret's feelings and asked for her permission.",
        )
        for name in CATEGORY_NAMES
    ]

    return FeedbackReportResponse(
        overall_summary=(
            f"Generated in fallback mode ({reason}). You completed {len(student_turns)} student turns with Margaret."
        ),
        categories=categories,
        what_went_well=["You completed a multi-turn practice conversation with Margaret."],
        what_could_be_improved=["Configure GROQ_API_KEY on the backend for detailed AI-assisted transcript feedback."],
        try_saying_instead=None,
        final_reflection=DEFAULT_REFLECTION,
        fallback_mode=True,
        fallback_reason=reason,
        latency_ms=0,
    )


class FeedbackService:
    """Generates transcript-grounded feedback and clears session memory."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.groq = GroqService(settings)

    def generate_feedback(self, request: FeedbackRequest) -> FeedbackReportResponse:
        student_turns = [m for m in request.transcript if m.role == "student"]

        # Clear in-memory session state once conversation ends
        memory_service.clear_session(request.session_id)

        if len(student_turns) < 2:
            return _insufficient_evidence_report(
                "This conversation ended very early (fewer than 2 student responses), so there is not enough evidence for a full assessment."
            )

        try:
            groq_feedback, latency_ms = self.groq.generate_feedback_report(
                transcript=request.transcript,
                session_summary=request.session_summary or "",
                emotions_history=list(request.emotions_history),
            )
            return FeedbackReportResponse(
                overall_summary=groq_feedback.overall_summary,
                categories=groq_feedback.categories,
                what_went_well=groq_feedback.what_went_well,
                what_could_be_improved=groq_feedback.what_could_be_improved,
                try_saying_instead=groq_feedback.try_saying_instead,
                final_reflection=groq_feedback.final_reflection or DEFAULT_REFLECTION,
                fallback_mode=False,
                latency_ms=latency_ms,
            )
        except GroqServiceError as exc:
            return _fallback_feedback_report(request, str(exc))
