"""
RAG pipeline — builds a vector index over the research findings database
and retrieves relevant findings for any queried ingredient name.

Embedding back-end priority:
  1. sentence-transformers  all-MiniLM-L6-v2  (~90 MB download on first run)
  2. scikit-learn TF-IDF   (zero download, always available)
"""

import json
import warnings
from pathlib import Path
from typing import Dict, List, Optional

import numpy as np

DATA_DIR = Path(__file__).parent / "data"


class RAGPipeline:
    def __init__(self) -> None:
        self.findings: List[Dict] = []
        self._embeddings: np.ndarray = np.empty((0,))
        self._use_transformer = False
        self._model = None
        self._vectorizer = None

        self._load_database()
        self._build_index()

    # ── Initialisation ────────────────────────────────────────────────────────

    def _load_database(self) -> None:
        with open(DATA_DIR / "research_db.json", encoding="utf-8") as fh:
            self.findings = json.load(fh)["findings"]

    def _build_index(self) -> None:
        # Construct rich text representation for each finding
        texts = [self._finding_to_text(f) for f in self.findings]

        # Try sentence-transformers first
        try:
            with warnings.catch_warnings():
                warnings.simplefilter("ignore")
                from sentence_transformers import SentenceTransformer

            self._model = SentenceTransformer("all-MiniLM-L6-v2")
            self._embeddings = self._model.encode(texts, normalize_embeddings=True)
            self._use_transformer = True
            return
        except Exception:
            pass

        # Fall back to TF-IDF
        from sklearn.feature_extraction.text import TfidfVectorizer

        self._vectorizer = TfidfVectorizer(ngram_range=(1, 2), max_features=8000)
        raw = self._vectorizer.fit_transform(texts).toarray().astype(np.float32)
        norms = np.linalg.norm(raw, axis=1, keepdims=True)
        norms[norms == 0] = 1.0
        self._embeddings = raw / norms

    @staticmethod
    def _finding_to_text(f: Dict) -> str:
        aliases = " ".join(f.get("aliases", []))
        conditions = " ".join(f.get("relevant_conditions", []))
        risks = " ".join(f.get("risks", []))
        benefits = " ".join(f.get("benefits", []))
        return (
            f"{f['ingredient_name']} {aliases} {f.get('finding', '')} "
            f"{conditions} {risks} {benefits}"
        )

    # ── Public API ────────────────────────────────────────────────────────────

    def search(self, ingredient_name: str, top_k: int = 3) -> List[Dict]:
        """
        Return the top-k most relevant research findings for *ingredient_name*.
        Results include a `relevance_score` key (0–1).
        """
        query = ingredient_name.lower().strip()

        if self._use_transformer:
            q_vec = self._model.encode([query], normalize_embeddings=True)
        else:
            raw = self._vectorizer.transform([query]).toarray().astype(np.float32)
            norm = np.linalg.norm(raw)
            q_vec = raw / max(norm, 1e-9)

        scores: np.ndarray = (self._embeddings @ q_vec.T).flatten()
        top_idx = np.argsort(scores)[::-1][:top_k]

        results = []
        for idx in top_idx:
            score = float(scores[idx])
            if score < 0.05:
                continue
            entry = dict(self.findings[idx])
            entry["relevance_score"] = round(score, 3)
            results.append(entry)

        return results

    def get_exact(self, ingredient_name: str) -> Optional[Dict]:
        """Direct lookup by name or alias (case-insensitive)."""
        key = ingredient_name.lower().strip()
        for f in self.findings:
            if f["ingredient_name"].lower() == key:
                return f
            if any(a.lower() == key for a in f.get("aliases", [])):
                return f
        return None
