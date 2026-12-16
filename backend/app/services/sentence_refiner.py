import os
from typing import List, Tuple
import httpx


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
        "You are an Indian Sign Language (ISL) grammar assistant. "
        "Given the recognized ISL gloss tokens and a draft English sentence, "
        "return ONLY one natural, grammatically correct English sentence that preserves "
        "the exact meaning of the tokens without adding any new facts or assumptions.\n"
        f"Tokens: {', '.join(tokens)}\n"
        f"Draft: {draft_sentence}\n"
        "Refined sentence:"
    )

    for model in ("gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"):
        url = (
            "https://generativelanguage.googleapis.com/v1beta/models/"
            f"{model}:generateContent?key={api_key}"
        )
        try:
            async with httpx.AsyncClient(timeout=6.0) as client:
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
                    return text, True, f"Refined with constrained Gemini ({model}) grammar pass."
        except Exception:
            continue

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

    for model in ("gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"):
        url = (
            "https://generativelanguage.googleapis.com/v1beta/models/"
            f"{model}:generateContent?key={api_key}"
        )
        try:
            async with httpx.AsyncClient(timeout=6.0) as client:
                resp = await client.post(
                    url,
                    json={"contents": [{"parts": [{"text": prompt}]}]},
                )
                if resp.status_code != 200:
                    continue
                data = resp.json()
                out = (
                    data.get("candidates", [{}])[0]
                    .get("content", {})
                    .get("parts", [{}])[0]
                    .get("text", "")
                    .strip()
                )
                if out:
                    return out, True
        except Exception:
            continue

    return text, False
