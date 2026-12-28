import time
from app.config import Settings
from app.models.schemas import (
    ChatRequest,
    ChatResponse,
    EmotionType,
    InteractionSignals,
    SafetyStatus,
)
from app.services.groq_service import GroqService, GroqServiceError
from app.services.memory_service import memory_service
from app.services.safety_service import (
    TRAINER_ESCALATION_MESSAGE,
    check_deterministic_distress,
)


RESPECTFUL_KEYWORDS = (
    "understand",
    "worried",
    "scared",
    "afraid",
    "cold",
    "slip",
    "fall",
    "privacy",
    "tired",
    "choice",
    "prefer",
    "okay",
    "permission",
    "may i",
    "would you like",
    "no rush",
    "take your time",
    "later",
    "respect",
    "warm",
    "how are you",
    "tell me",
)

FORCEFUL_KEYWORDS = (
    "now",
    "must",
    "have to",
    "stop making excuses",
    "come on",
    "hurry",
    "don't have time",
    "just do it",
    "no choice",
    "get in",
    "you need to",
)


def _generate_fallback_response(request: ChatRequest, reason: str, current_emotion: EmotionType) -> ChatResponse:
    """Scripted fallback when Groq is unavailable. Explicitly labelled as fallback_mode=True."""
    text = request.student_message.lower()
    is_forceful = any(kw in text for kw in FORCEFUL_KEYWORDS)
    is_respectful = any(kw in text for kw in RESPECTFUL_KEYWORDS)

    if is_forceful and not is_respectful:
        reply = (
            "Oh, please don't rush me like that. I've told you I don't want a shower right now, "
            "and I don't appreciate being ordered about."
        )
        emotion: EmotionType = "upset"
        signals = InteractionSignals(
            empathy="not_observed",
            active_listening="not_observed",
            consent="not_observed",
            respectful_language="not_observed",
        )
        decision = "refused"
        notes = ["Fallback mode: Margaret reacted to forceful tone."]
    elif "slip" in text or "fall" in text or "mat" in text:
        reply = (
            "Yes, that's it—the floor gets so slippery in there, and I'm frightened of falling. "
            "If we had a proper mat and took things slowly, I suppose we could talk about it later."
        )
        emotion = "trusting"
        signals = InteractionSignals(
            empathy="observed",
            active_listening="observed",
            consent="observed",
            respectful_language="observed",
        )
        decision = "needs_more_time"
        notes = ["Fallback mode: Margaret shared fear of slipping."]
    elif "cold" in text or "warm" in text or "towel" in text:
        reply = (
            "Thank you for thinking of that, dear. I do get terribly chilled when I'm undressed. "
            "Having a warm towel ready sounds much nicer."
        )
        emotion = "comfortable"
        signals = InteractionSignals(
            empathy="observed",
            active_listening="observed",
            consent="observed",
            respectful_language="observed",
        )
        decision = "needs_more_time"
        notes = ["Fallback mode: Margaret appreciated warmth reassurance."]
    elif "later" in text or "respect" in text or "no" in text or "okay" in text:
        reply = (
            "Thank you for listening to me, dear. It's a relief not to be pushed. "
            "Maybe we can see how I feel after I've had a cup of tea."
        )
        emotion = "comfortable"
        signals = InteractionSignals(
            empathy="observed",
            active_listening="observed",
            consent="observed",
            respectful_language="observed",
        )
        decision = "refused"
        notes = ["Fallback mode: Student respected Margaret's preference."]
    elif is_respectful:
        reply = (
            "Well, it's kind of you to ask gently. It's just that the bathroom feels cold and "
            "a bit slippery, and I'm quite tired at the moment."
        )
        emotion = "hesitant" if current_emotion in ("upset", "worried") else "comfortable"
        signals = InteractionSignals(
            empathy="observed",
            active_listening="observed",
            consent="observed",
            respectful_language="observed",
        )
        decision = "undecided"
        notes = ["Fallback mode: Margaret opened up slightly to respectful tone."]
    else:
        reply = (
            "Oh, hello dear. I'm really not sure about having a shower just now. "
            "Could we just chat for a moment first?"
        )
        emotion = "hesitant"
        signals = InteractionSignals(
            empathy="not_observed",
            active_listening="not_observed",
            consent="not_observed",
            respectful_language="observed",
        )
        decision = "undecided"
        notes = []

    session = memory_service.update_session(
        session_id=request.session_id,
        emotion=emotion,
        memory_updates=notes,
        shower_decision=decision,
    )

    return ChatResponse(
        reply=reply,
        emotion=emotion,
        memory_updates=notes,
        interaction_signals=signals,
        safety=SafetyStatus(distress_detected=False, pause_session=False, message=None),
        session_summary=session.build_summary(request.session_summary),
        fallback_mode=True,
        fallback_reason=reason,
        latency_ms=0,
        token_usage=None,
    )


class ConversationService:
    """Coordinates safety checks, memory, Groq generation, and fallback handling."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.groq = GroqService(settings)

    def handle_chat(self, request: ChatRequest) -> ChatResponse:
        start = time.perf_counter()
        session = memory_service.get_or_create(request.session_id)

        if request.resume_from_pause:
            memory_service.set_paused(request.session_id, False)

        # Layer 1: Deterministic distress check
        layer1 = check_deterministic_distress(request.student_message)
        if layer1.distress_detected:
            memory_service.set_paused(request.session_id, True)
            return ChatResponse(
                reply="",
                emotion=session.current_emotion,
                memory_updates=[],
                interaction_signals=InteractionSignals(),
                safety=SafetyStatus(
                    distress_detected=True,
                    pause_session=True,
                    layer="deterministic",
                    message=layer1.message,
                ),
                session_summary=session.build_summary(request.session_summary),
                fallback_mode=False,
                latency_ms=int((time.perf_counter() - start) * 1000),
            )

        summary = session.build_summary(request.session_summary)

        try:
            groq_out, latency_ms, token_usage = self.groq.generate_margaret_turn(
                student_message=request.student_message,
                conversation_history=request.conversation_history,
                session_summary=summary,
            )
        except GroqServiceError as exc:
            return _generate_fallback_response(
                request=request,
                reason=str(exc),
                current_emotion=session.current_emotion,
            )

        # Layer 2: AI-based distress classification
        if groq_out.student_distress_detected:
            memory_service.set_paused(request.session_id, True)
            return ChatResponse(
                reply="",
                emotion=session.current_emotion,
                memory_updates=[],
                interaction_signals=InteractionSignals(),
                safety=SafetyStatus(
                    distress_detected=True,
                    pause_session=True,
                    layer="ai_classifier",
                    message=TRAINER_ESCALATION_MESSAGE,
                ),
                session_summary=summary,
                fallback_mode=False,
                latency_ms=latency_ms,
                token_usage=token_usage,
            )

        updated_session = memory_service.update_session(
            session_id=request.session_id,
            emotion=groq_out.emotion,
            memory_updates=groq_out.memory_updates,
            shower_decision=groq_out.shower_decision,
        )

        reply_text = groq_out.reply.strip() or (
            "Oh, pardon me dear, my mind wandered for a second. What were you saying?"
        )

        return ChatResponse(
            reply=reply_text,
            emotion=groq_out.emotion,
            memory_updates=groq_out.memory_updates,
            interaction_signals=groq_out.interaction_signals,
            safety=SafetyStatus(distress_detected=False, pause_session=False, message=None),
            session_summary=updated_session.build_summary(request.session_summary),
            fallback_mode=False,
            latency_ms=latency_ms,
            token_usage=token_usage,
        )
