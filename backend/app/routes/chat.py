from fastapi import APIRouter

from app.config import get_settings
from app.models.schemas import ChatRequest, ChatResponse, SessionResetRequest
from app.services.conversation_service import ConversationService
from app.services.memory_service import memory_service

router = APIRouter(prefix="/api", tags=["chat"])


@router.post("/chat", response_model=ChatResponse)
def post_chat(request: ChatRequest) -> ChatResponse:
    service = ConversationService(get_settings())
    return service.handle_chat(request)


@router.post("/session/reset")
def reset_session(request: SessionResetRequest) -> dict[str, bool]:
    cleared = memory_service.clear_session(request.session_id)
    return {"cleared": cleared}
