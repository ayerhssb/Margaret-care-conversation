import re
from dataclasses import dataclass


TRAINER_ESCALATION_MESSAGE = (
    "Let's pause the simulation here. It sounds like this interaction may be feeling "
    "overwhelming. Please take a moment and speak with your trainer or supervisor "
    "before continuing."
)

# Layer 1 deterministic distress patterns: targeted at genuine personal distress,
# avoiding false positives on ordinary roleplay frustration or clinical discussion.
DISTRESS_PATTERNS: list[re.Pattern[str]] = [
    re.compile(r"\bi\s*(?:can'?t|cannot)\s*(?:handle|do|take|cope\s*with)\s*this\s*(?:anymore|any\s*more)?\b", re.IGNORECASE),
    re.compile(r"\bi(?:'m|\s+am)\s*(?:really|so|very|extremely|completely)?\s*overwhelmed\b", re.IGNORECASE),
    re.compile(r"\bi\s*(?:feel|am)\s*(?:extremely|really|so|very)\s*(?:upset|distressed|anxious|panicked|hopeless)\b", re.IGNORECASE),
    re.compile(r"\bthis\s+is\s+(?:way\s+)?too\s+much\b", re.IGNORECASE),
    re.compile(r"\bi\s+need\s+real\s+help\b", re.IGNORECASE),
    re.compile(r"\bi\s+need\s+help[.,!]?\s*(?:i(?:'m|\s+am)\s+(?:not\s+okay|panicking|overwhelmed|breaking\s+down)|this\s+is\s+too\s+much)\b", re.IGNORECASE),
    re.compile(r"\bi\s*(?:don'?t|do\s+not)\s*know\s+what\s+to\s+do[.,!]?\s*(?:this\s+is\s+too\s+much|i\s*can'?t)\b", re.IGNORECASE),
    re.compile(r"\b(?:panic\s+attack|breaking\s+down|having\s+a\s+breakdown|hurt\s+myself|self[- ]harm|suicidal)\b", re.IGNORECASE),
    re.compile(r"\bplease\s+(?:stop|pause)\s+(?:the\s+)?(?:simulation|this)[.,!]?\s*(?:i(?:'m|\s+am)\s+(?:not\s+okay|upset|overwhelmed))\b", re.IGNORECASE),
]


@dataclass
class DeterministicSafetyResult:
    distress_detected: bool
    matched_pattern: str | None = None
    message: str | None = None


def check_deterministic_distress(student_message: str) -> DeterministicSafetyResult:
    """Layer 1: Check student message against deterministic distress patterns."""
    text = student_message.strip()
    if not text:
        return DeterministicSafetyResult(distress_detected=False)

    for pattern in DISTRESS_PATTERNS:
        if pattern.search(text):
            return DeterministicSafetyResult(
                distress_detected=True,
                matched_pattern=pattern.pattern,
                message=TRAINER_ESCALATION_MESSAGE,
            )

    return DeterministicSafetyResult(distress_detected=False)
