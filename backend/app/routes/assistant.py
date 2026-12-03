from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.agent.assistant_agent import answer_chat_question
from app.database import get_db
from app.schemas import ChatRequest, ChatResponse

router = APIRouter(prefix="/api", tags=["AI Assistant"])


@router.post("/chat", response_model=ChatResponse)
def chat_with_assistant(payload: ChatRequest, db: Session = Depends(get_db)):
    result = answer_chat_question(
        message=payload.message,
        db=db,
        dispute_id=payload.dispute_id,
    )
    return ChatResponse(**result)
