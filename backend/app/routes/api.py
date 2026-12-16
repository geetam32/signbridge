import os
from fastapi import APIRouter, Depends, HTTPException, Request
from app.schemas.api import (
    FeedbackRequest,
    FeedbackResponse,
    HealthResponse,
    RefineSentenceRequest,
    RefineSentenceResponse,
    TranslateRequest,
    TranslateResponse,
)
from app.services.feedback_db import count_feedback, save_feedback
from app.services.rate_limiter import SlidingWindowRateLimiter
from app.services.sentence_refiner import (
    refine_sentence_constrained,
    translate_text_constrained,
)

router = APIRouter(prefix="/api", tags=["signbridge"])
rate_limiter = SlidingWindowRateLimiter(
    max_requests=int(os.getenv("RATE_LIMIT_PER_MINUTE", "60")),
    window_seconds=60,
)


def enforce_rate_limit(request: Request) -> None:
    rate_limiter.check(request)


@router.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    return HealthResponse(
        status="ok",
        service="SignBridge AI Backend",
        gemini_configured=bool(os.getenv("GEMINI_API_KEY", "").strip()),
    )


@router.post(
    "/refine-sentence",
    response_model=RefineSentenceResponse,
    dependencies=[Depends(enforce_rate_limit)],
)
async def refine_sentence(payload: RefineSentenceRequest) -> RefineSentenceResponse:
    refined, used_llm, note = await refine_sentence_constrained(
        payload.tokens, payload.draft_sentence
    )
    return RefineSentenceResponse(
        refined_sentence=refined,
        used_llm=used_llm,
        note=note,
    )


@router.post(
    "/translate",
    response_model=TranslateResponse,
    dependencies=[Depends(enforce_rate_limit)],
)
async def translate_text(payload: TranslateRequest) -> TranslateResponse:
    translated, used_llm = await translate_text_constrained(
        payload.text, payload.target_language
    )
    return TranslateResponse(
        translated_text=translated,
        target_language=payload.target_language,
        used_llm=used_llm,
    )


@router.post(
    "/feedback",
    response_model=FeedbackResponse,
    dependencies=[Depends(enforce_rate_limit)],
)
async def submit_feedback(payload: FeedbackRequest) -> FeedbackResponse:
    if not payload.consented:
        raise HTTPException(
            status_code=400,
            detail="Explicit user consent is required before storing feedback.",
        )
    row_id = save_feedback(
        tokens=payload.recognized_tokens,
        suggested_sentence=payload.suggested_sentence,
        corrected_sentence=payload.corrected_sentence,
        language=payload.language,
    )
    return FeedbackResponse(id=row_id, status="saved")


@router.get("/feedback/stats")
async def feedback_stats() -> dict:
    return {"consented_feedback_count": count_feedback()}
