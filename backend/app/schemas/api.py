from typing import List, Optional
from pydantic import BaseModel, Field, field_validator


class HealthResponse(BaseModel):
    status: str
    service: str
    gemini_configured: bool


class RefineSentenceRequest(BaseModel):
    tokens: List[str] = Field(..., min_length=1, max_length=30)
    draft_sentence: str = Field(..., min_length=1, max_length=300)

    @field_validator("tokens")
    @classmethod
    def sanitize_tokens(cls, v: List[str]) -> List[str]:
        return [t.strip().upper()[:32] for t in v if t.strip()]


class RefineSentenceResponse(BaseModel):
    refined_sentence: str
    used_llm: bool
    note: Optional[str] = None


class TranslateRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=400)
    target_language: str = Field(..., pattern="^(en|te|hi)$")


class TranslateResponse(BaseModel):
    translated_text: str
    target_language: str
    used_llm: bool


class FeedbackRequest(BaseModel):
    consented: bool
    recognized_tokens: List[str] = Field(default_factory=list, max_length=30)
    suggested_sentence: str = Field(..., min_length=1, max_length=300)
    corrected_sentence: str = Field(..., min_length=1, max_length=300)
    language: str = Field(default="en", pattern="^(en|te|hi)$")


class FeedbackResponse(BaseModel):
    id: int
    status: str
