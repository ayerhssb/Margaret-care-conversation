from fastapi import APIRouter

from app.config import get_settings
from app.models.schemas import FeedbackReportResponse, FeedbackRequest
from app.services.feedback_service import FeedbackService

router = APIRouter(prefix="/api", tags=["feedback"])


@router.post("/feedback", response_model=FeedbackReportResponse)
def post_feedback(request: FeedbackRequest) -> FeedbackReportResponse:
    service = FeedbackService(get_settings())
    return service.generate_feedback(request)
