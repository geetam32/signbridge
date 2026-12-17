import os
from typing import List, Optional, Tuple
import httpx

GEMINI_MODELS = (
    "gemini-3.1-flash-lite",
    "gemini-3-flash-preview",
    "gemini-flash-latest",
    "gemini-2.5-flash",
)


async def _generate_with_gemini(prompt: str, api_key: str) -> Optional[Tuple[str, str]]:
    """Call Gemini generateContent across supported models; return (text, model) or None."""
    async with httpx.AsyncClient(timeout=8.0) as client:
        for model in GEMINI_MODELS:
            url = (
                "https://generativelanguage.googleapis.com/v1beta/models/"
                f"{model}:generateContent?key={api_key}"
            )
            try:
                resp = await client.post(
                    url,
                    json={"contents": [{"parts": [{"text": prompt}]}]},
                )
                if resp.status_code != 200:
                    continue
                data = resp.json()
                text = (
                    data.get("candidates", [{}])[0]
                    .get("content", {})
                    .get("parts", [{}])[0]
                    .get("text", "")
                    .strip()
                )
                if text:
                    return text, model
            except Exception:
                continue
    return None


async def refine_sentence_constrained(
    tokens: List[str], draft_sentence: str
) -> Tuple[str, bool, str]:
    """
    Optionally refines grammar using Gemini API if GEMINI_API_KEY is configured server-side.
    Strictly constrained: never adds unsupported facts or alters intended meaning.
    """
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return (
            draft_sentence,
            False,
            "GEMINI_API_KEY not configured on server; returned deterministic sentence.",
        )

    prompt = (
        "You are an American Sign Language (ASL) grammar assistant. "
        "Given the recognized ASL gloss tokens and a draft English sentence, "
        "return ONLY one natural, grammatically correct English sentence that preserves "
        "the exact meaning of the tokens without adding any new facts or assumptions.\n"
        f"Tokens: {', '.join(tokens)}\n"
        f"Draft: {draft_sentence}\n"
        "Refined sentence:"
    )

    result = await _generate_with_gemini(prompt, api_key)
    if result:
        text, model = result
        return text, True, f"Refined with constrained Gemini ({model}) grammar pass."

    return draft_sentence, False, "External refinement unavailable; returned deterministic sentence."


async def translate_text_constrained(
    text: str, target_language: str
) -> Tuple[str, bool]:
    """Translate text into English, Telugu, or Hindi using Gemini when configured."""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key or target_language == "en":
        return text, False

    lang_name = "Telugu" if target_language == "te" else "Hindi"
    prompt = (
        f"Translate the following short communication sentence into natural, polite {lang_name}. "
        "Return ONLY the translated text with no quotes, transliteration, or explanation.\n"
        f"Sentence: {text}\n"
        f"{lang_name}:"
    )

    result = await _generate_with_gemini(prompt, api_key)
    if result:
        out, _ = result
        return out, True

    return text, False
