"""
OCR module — extracts product name + ingredient list from a label image.

Primary:  Groq Llama-4 Scout Vision (free tier)
Fallback: pytesseract (if available)
"""

import base64
import io
import os
import re

from openai import OpenAI

_client = OpenAI(
    api_key=os.environ.get("GROQ_API_KEY"),
    base_url="https://api.groq.com/openai/v1",
)

_SYSTEM_PROMPT = (
    "You are an OCR assistant specialised in reading cosmetic and pharmaceutical "
    "product labels. Extract exactly what is written."
)

_USER_PROMPT = """\
Look at this product label image and extract:
1. The full product name (brand + product name, e.g. "Cetaphil Gentle Skin Cleanser")
2. The complete ingredients list

Respond with ONLY this structure — no extra text, no markdown:

PRODUCT_NAME: <full product name or UNKNOWN>
INGREDIENTS: <ingredient 1>, <ingredient 2>, <ingredient 3>, …

If no ingredient list is visible, respond with exactly:
NO_INGREDIENTS_FOUND"""


def extract_ingredients_from_image(image_bytes: bytes) -> tuple[str, str, list[str]]:
    """
    Returns (raw_text, product_name, ingredients).
    """
    media_type = _detect_media_type(image_bytes)
    b64 = base64.b64encode(image_bytes).decode("utf-8")

    try:
        response = _client.chat.completions.create(
            model="meta-llama/llama-4-scout-17b-16e-instruct",
            max_tokens=1024,
            temperature=0,
            messages=[
                {"role": "system", "content": _SYSTEM_PROMPT},
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:{media_type};base64,{b64}",
                                "detail": "high",
                            },
                        },
                        {"type": "text", "text": _USER_PROMPT},
                    ],
                },
            ],
        )
        raw_text = response.choices[0].message.content.strip()
    except Exception as exc:
        raw_text = _pytesseract_fallback(image_bytes)
        if not raw_text:
            raise RuntimeError(f"OCR failed: {exc}") from exc

    if "NO_INGREDIENTS_FOUND" in raw_text:
        return raw_text, "Scanned Product", []

    product_name, ingredients = _parse_response(raw_text)
    return raw_text, product_name, ingredients


# ── Helpers ──────────────────────────────────────────────────────────────────


def _detect_media_type(data: bytes) -> str:
    sigs = {
        b"\xff\xd8\xff": "image/jpeg",
        b"\x89PNG": "image/png",
        b"GIF8": "image/gif",
        b"RIFF": "image/webp",
    }
    for sig, mt in sigs.items():
        if data[: len(sig)] == sig:
            return mt
    return "image/jpeg"


def _parse_response(text: str) -> tuple[str, list[str]]:
    product_name = "Scanned Product"
    ingredients_line = ""

    for line in text.splitlines():
        stripped = line.strip()
        upper = stripped.upper()
        if upper.startswith("PRODUCT_NAME:"):
            val = stripped.split(":", 1)[-1].strip()
            if val and val.upper() != "UNKNOWN":
                product_name = val
        elif upper.startswith("INGREDIENTS:"):
            ingredients_line = stripped.split(":", 1)[-1].strip()

    if not ingredients_line:
        ingredients_line = text

    return product_name, split_ingredients(ingredients_line)


def split_ingredients(text: str) -> list[str]:
    parts = re.split(r"[,;·•\n]", text)
    cleaned: list[str] = []
    seen: set[str] = set()
    for part in parts:
        part = re.sub(r"^\s*[\d]+[.)]\s*", "", part).strip()
        part = part.strip(":()")
        part = part.strip()
        if len(part) < 2:
            continue
        key = part.lower()
        if key not in seen:
            seen.add(key)
            cleaned.append(part)
    return cleaned


def _pytesseract_fallback(image_bytes: bytes) -> str:
    try:
        import pytesseract
        from PIL import Image, ImageFilter

        img = Image.open(io.BytesIO(image_bytes)).convert("L")
        w, h = img.size
        img = img.resize((w * 2, h * 2), Image.LANCZOS)
        img = img.filter(ImageFilter.SHARPEN)
        return pytesseract.image_to_string(img, config="--psm 6")
    except Exception:
        return ""
