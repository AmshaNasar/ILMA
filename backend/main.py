"""
ILMA RAG Backend — FastAPI application.

Endpoints:
  POST /api/analyze        Upload image + profile → full RAG ingredient analysis
  POST /api/analyze-text   Plain-text ingredients (dev/testing shortcut)
  GET  /api/health         Liveness probe
"""

import json
import uuid

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from .ocr import extract_ingredients_from_image
from .rag import RAGPipeline
from .classifier import IngredientClassifier
from .chat import ChatEngine

app = FastAPI(title="ILMA RAG Backend", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialise once at startup — builds the embedding index
_rag = RAGPipeline()
_classifier = IngredientClassifier(_rag)
_chat = ChatEngine(_rag)


@app.get("/api/health")
async def health():
    return {"status": "ok", "version": "1.0.0"}


@app.post("/api/analyze")
async def analyze_product(
    image: UploadFile = File(...),
    profile: str = Form(default="{}"),
    product_name: str = Form(default=""),
):
    """
    Main analysis endpoint.
    Accepts a product-label image + serialised user-profile JSON.
    Returns structured ingredient analysis compatible with the ILMA React frontend.
    """
    if not (image.content_type or "").startswith("image/"):
        raise HTTPException(400, "Uploaded file must be an image")

    image_bytes = await image.read()
    if len(image_bytes) > 10 * 1024 * 1024:
        raise HTTPException(413, "Image must be smaller than 10 MB")

    # 1 ── OCR
    raw_text, ocr_product_name, ingredients = extract_ingredients_from_image(image_bytes)
    if not ingredients:
        raise HTTPException(
            422,
            "Could not extract an ingredient list from this image. "
            "Try a clearer photo of the ingredients panel.",
        )

    # 2 ── Parse profile
    try:
        user_profile = json.loads(profile)
    except json.JSONDecodeError:
        user_profile = {}

    # 3 ── RAG + classification (prefer caller-supplied name over OCR guess)
    resolved_name = product_name or ocr_product_name or "Scanned Product"
    result = _classifier.classify_all(ingredients, user_profile, product_name=resolved_name)

    result["extracted_text"] = raw_text
    result["scan_id"] = str(uuid.uuid4())[:8]
    return result


@app.post("/api/analyze-text")
async def analyze_ingredients_text(body: dict):
    """
    Dev-only shortcut: supply ingredients as a comma-separated string
    instead of uploading an image.
    """
    from .ocr import split_ingredients

    raw = body.get("ingredients", "")
    user_profile = body.get("profile", {})

    ingredients = split_ingredients(raw)
    if not ingredients:
        raise HTTPException(422, "No ingredients provided")

    result = _classifier.classify_all(ingredients, user_profile)
    result["extracted_text"] = raw
    result["scan_id"] = str(uuid.uuid4())[:8]
    return result


@app.post("/api/chat")
async def chat(body: dict):
    """
    Chatbot endpoint — RAG FAQ lookup first, Groq LLM as fallback.
    Body: { message, profile, history: [{role, content}] }
    """
    message = (body.get("message") or "").strip()
    if not message:
        raise HTTPException(400, "message is required")

    profile = body.get("profile", {})
    history = body.get("history", [])

    result = _chat.answer(message, profile, history)
    return result
