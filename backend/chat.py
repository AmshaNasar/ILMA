"""
Chat engine — RAG-first Q&A with Groq fallback.

Flow:
  1. TF-IDF search against faq_db.json (pre-written answers, zero LLM cost)
  2. Also pull top-3 RAG findings for context
  3. If FAQ similarity >= threshold → return FAQ answer directly
  4. Otherwise → call Groq llama-3.1-8b-instant with RAG context
"""

import json
import os
from pathlib import Path
from typing import Dict, List, Optional

import numpy as np
from openai import OpenAI
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from .rag import RAGPipeline

_client = OpenAI(
    api_key=os.environ.get("GROQ_API_KEY"),
    base_url="https://api.groq.com/openai/v1",
)

_FAQ_THRESHOLD = 0.30  # cosine similarity above this → serve FAQ without LLM


class ChatEngine:
    def __init__(self, rag: RAGPipeline) -> None:
        self._rag = rag

        faq_path = Path(__file__).parent / "data" / "faq_db.json"
        with open(faq_path, encoding="utf-8") as f:
            self._faqs: List[Dict] = json.load(f)

        corpus = [
            f"{faq['question']} {' '.join(faq.get('keywords', []))}"
            for faq in self._faqs
        ]
        self._vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
        self._faq_matrix = self._vectorizer.fit_transform(corpus)

    # ── Public ────────────────────────────────────────────────────────────────

    def answer(self, message: str, profile: Dict, history: List[Dict]) -> Dict:
        faq_hit = self._search_faq(message)
        findings = self._rag.search(message, top_k=3)

        if faq_hit and faq_hit["score"] >= _FAQ_THRESHOLD:
            return {
                "answer": faq_hit["faq"]["answer"],
                "source": "knowledge_base",
                "matched_question": faq_hit["faq"]["question"],
            }

        answer_text = self._llm_answer(message, findings, profile, history)
        return {"answer": answer_text, "source": "ai"}

    # ── Helpers ───────────────────────────────────────────────────────────────

    def _search_faq(self, query: str) -> Optional[Dict]:
        try:
            q_vec = self._vectorizer.transform([query])
            scores = cosine_similarity(q_vec, self._faq_matrix)[0]
            best_idx = int(np.argmax(scores))
            return {"faq": self._faqs[best_idx], "score": float(scores[best_idx])}
        except Exception:
            return None

    def _llm_answer(
        self,
        message: str,
        findings: List[Dict],
        profile: Dict,
        history: List[Dict],
    ) -> str:
        context = (
            "\n".join(f"- {f.get('finding', '')[:280]}" for f in findings[:3])
            if findings
            else "No specific research findings retrieved."
        )

        system = f"""You are ILMA's skincare and ingredient safety advisor — knowledgeable, warm, and focused on female health. You specialise in conditions like PCOS, eczema, acne, and rosacea.

User profile:
  Conditions: {", ".join(profile.get("conditions", [])) or "None declared"}
  Skin type: {profile.get("skinType", "unknown")}
  Life stage: {profile.get("lifeStage", "unknown")}
  Allergies: {", ".join(profile.get("allergies", [])) or "None"}

Relevant research context:
{context}

Rules:
- Keep responses to 2–4 sentences maximum — concise and actionable.
- Personalise to the user's profile where relevant.
- For medical decisions always recommend consulting a dermatologist or GP.
- Never diagnose or prescribe."""

        messages = [{"role": "system", "content": system}]
        for h in history[-6:]:
            messages.append({"role": h["role"], "content": h["content"]})
        messages.append({"role": "user", "content": message})

        try:
            resp = _client.chat.completions.create(
                model="llama-3.1-8b-instant",
                max_tokens=300,
                messages=messages,
            )
            return resp.choices[0].message.content.strip()
        except Exception:
            return (
                "I'm having trouble connecting right now — please try again in a moment. "
                "For urgent skincare concerns, consult a dermatologist."
            )
