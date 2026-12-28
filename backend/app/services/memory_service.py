from dataclasses import dataclass, field
from threading import Lock
from app.models.schemas import EmotionType, ShowerDecision


@dataclass
class SessionMemory:
    session_id: str
    student_name: str | None = None
    notes: list[str] = field(default_factory=list)
    current_emotion: EmotionType = "hesitant"
    shower_decision: ShowerDecision = "undecided"
    turn_count: int = 0
    is_paused_for_distress: bool = False

    def add_notes(self, new_notes: list[str]) -> None:
        for note in new_notes:
            cleaned = note.strip()
            if cleaned and cleaned not in self.notes:
                self.notes.append(cleaned)
                if len(self.notes) > 20:
                    self.notes = self.notes[-20:]

    def build_summary(self, external_summary: str | None = None) -> str:
        parts: list[str] = []
        if external_summary and external_summary.strip():
            parts.append(external_summary.strip())
        if self.student_name:
            parts.append(f"Student name: {self.student_name}")
        parts.append(f"Margaret's current emotion: {self.current_emotion}")
        parts.append(f"Current shower decision: {self.shower_decision}")
        if self.notes:
            parts.append("Key session notes: " + "; ".join(self.notes[-10:]))
        return " | ".join(parts)


class MemoryService:
    """Thread-safe in-memory session storage. No permanent persistence."""

    def __init__(self) -> None:
        self._sessions: dict[str, SessionMemory] = {}
        self._lock = Lock()

    def get_or_create(self, session_id: str) -> SessionMemory:
        with self._lock:
            if session_id not in self._sessions:
                self._sessions[session_id] = SessionMemory(session_id=session_id)
            return self._sessions[session_id]

    def update_session(
        self,
        session_id: str,
        emotion: EmotionType,
        memory_updates: list[str],
        shower_decision: ShowerDecision,
    ) -> SessionMemory:
        with self._lock:
            session = self._sessions.get(session_id)
            if session is None:
                session = SessionMemory(session_id=session_id)
                self._sessions[session_id] = session
            session.current_emotion = emotion
            session.shower_decision = shower_decision
            session.turn_count += 1
            session.add_notes(memory_updates)
            return session

    def set_paused(self, session_id: str, paused: bool) -> None:
        with self._lock:
            if session_id not in self._sessions:
                self._sessions[session_id] = SessionMemory(session_id=session_id)
            self._sessions[session_id].is_paused_for_distress = paused

    def clear_session(self, session_id: str) -> bool:
        with self._lock:
            return self._sessions.pop(session_id, None) is not None


memory_service = MemoryService()
