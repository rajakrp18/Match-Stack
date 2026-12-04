import json
import re
from typing import Any, Dict, Optional, Tuple

import httpx

from app.core.config import settings


def _extract_json_blob(raw_text: str) -> Optional[Dict[str, Any]]:
    if not raw_text:
        return None
    cleaned = raw_text.strip()
    # Strip markdown JSON fences if present
    cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        parsed = json.loads(cleaned)
        if isinstance(parsed, dict):
            return parsed
    except Exception:
        pass

    # Fallback: locate outermost JSON object
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start != -1 and end != -1 and end > start:
        try:
            parsed = json.loads(cleaned[start : end + 1])
            if isinstance(parsed, dict):
                return parsed
        except Exception:
            pass
    return None


class AIClient:
    """
    Unified LLM client with automatic failover across:
    1. Groq API (openai/gpt-oss-120b, openai/gpt-oss-20b)
    2. Google Gemini API (gemini-flash-latest, gemini-2.5-flash-lite, gemma-4-26b-a4b-it)
    Returns (None, "deterministic-fallback") cleanly if all providers fail or keys are absent.
    """

    GROQ_MODELS = ["openai/gpt-oss-120b", "openai/gpt-oss-20b"]
    GEMINI_MODELS = ["gemini-flash-latest", "gemini-2.5-flash-lite", "gemma-4-26b-a4b-it"]

    @classmethod
    async def _call_groq(
        cls,
        client: httpx.AsyncClient,
        system_prompt: str,
        user_prompt: str,
        json_mode: bool,
        max_tokens: int,
    ) -> Tuple[Optional[str], Optional[str]]:
        if not settings.GROQ_API_KEY:
            return None, None
        for model in cls.GROQ_MODELS:
            try:
                body: Dict[str, Any] = {
                    "model": model,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                    "temperature": 0.25,
                    "max_tokens": max_tokens,
                }
                if json_mode:
                    body["response_format"] = {"type": "json_object"}
                res = await client.post(
                    "https://api.groq.com/openai/v1/chat/completions",
                    headers={
                        "Authorization": f"Bearer {settings.GROQ_API_KEY}",
                        "Content-Type": "application/json",
                    },
                    json=body,
                    timeout=28.0,
                )
                if res.status_code == 200:
                    data = res.json()
                    content = data.get("choices", [{}])[0].get("message", {}).get("content")
                    if content:
                        return content, f"groq:{model}"
            except Exception:
                continue
        return None, None

    @classmethod
    async def _call_gemini(
        cls,
        client: httpx.AsyncClient,
        system_prompt: str,
        user_prompt: str,
        json_mode: bool,
        max_tokens: int,
    ) -> Tuple[Optional[str], Optional[str]]:
        if not settings.GEMINI_API_KEY:
            return None, None
        combined = f"{system_prompt}\n\n{user_prompt}"
        for model in cls.GEMINI_MODELS:
            try:
                gen_cfg: Dict[str, Any] = {
                    "temperature": 0.25,
                    "maxOutputTokens": max_tokens,
                }
                if json_mode and "gemma" not in model:
                    gen_cfg["responseMimeType"] = "application/json"

                res = await client.post(
                    f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={settings.GEMINI_API_KEY}",
                    json={
                        "contents": [{"parts": [{"text": combined}]}],
                        "generationConfig": gen_cfg,
                    },
                    timeout=28.0,
                )
                if res.status_code == 200:
                    data = res.json()
                    cands = data.get("candidates", [])
                    if cands:
                        parts = cands[0].get("content", {}).get("parts", [])
                        text = "".join(p.get("text", "") for p in parts).strip()
                        if text:
                            return text, f"gemini:{model}"
            except Exception:
                continue
        return None, None

    @classmethod
    async def generate_json(
        cls,
        system_prompt: str,
        user_prompt: str,
        max_tokens: int = 3200,
    ) -> Tuple[Optional[Dict[str, Any]], str]:
        async with httpx.AsyncClient(timeout=30.0) as client:
            raw, provider = await cls._call_groq(client, system_prompt, user_prompt, True, max_tokens)
            if raw:
                parsed = _extract_json_blob(raw)
                if parsed is not None:
                    return parsed, provider or "groq"

            raw, provider = await cls._call_gemini(client, system_prompt, user_prompt, True, max_tokens)
            if raw:
                parsed = _extract_json_blob(raw)
                if parsed is not None:
                    return parsed, provider or "gemini"

        return None, "deterministic-fallback"

    @classmethod
    async def generate_text(
        cls,
        system_prompt: str,
        user_prompt: str,
        max_tokens: int = 1600,
    ) -> Tuple[Optional[str], str]:
        async with httpx.AsyncClient(timeout=30.0) as client:
            raw, provider = await cls._call_groq(client, system_prompt, user_prompt, False, max_tokens)
            if raw:
                return raw.strip(), provider or "groq"

            raw, provider = await cls._call_gemini(client, system_prompt, user_prompt, False, max_tokens)
            if raw:
                return raw.strip(), provider or "gemini"

        return None, "deterministic-fallback"
