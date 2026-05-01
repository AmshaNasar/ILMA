"""
Product lookup — searches Open Beauty Facts for a product by name.

Open Beauty Facts is a free, open database of cosmetic products (no API key needed).
Falls back gracefully if the network is unavailable or the product isn't found.
"""

import re
from typing import Optional

import requests

_SESSION = requests.Session()
_SESSION.headers.update({"User-Agent": "ILMA-App/1.0 (health transparency research)"})
_TIMEOUT = 6

# Simple in-memory cache so repeated scans of the same product don't re-fetch
_CACHE: dict[str, Optional[dict]] = {}


def lookup_product(product_name: str) -> Optional[dict]:
    """
    Search Open Beauty Facts for a product by name.

    Returns a dict with:
      name         — canonical product name from the database
      brand        — brand / manufacturer
      ingredients  — cleaned list of INCI ingredient names
      image_url    — product photo URL (may be empty)
      source       — "Open Beauty Facts"
    Returns None if not found or network error.
    """
    if not product_name or product_name == "Scanned Product":
        return None

    key = _normalise(product_name)
    if key in _CACHE:
        return _CACHE[key]

    result = _search_open_beauty_facts(product_name)

    # Also try Open Food Facts for pharmaceutical / supplement products
    if result is None:
        result = _search_open_food_facts(product_name)

    _CACHE[key] = result
    return result


# ── Providers ────────────────────────────────────────────────────────────────


def _search_open_beauty_facts(name: str) -> Optional[dict]:
    try:
        resp = _SESSION.get(
            "https://world.openbeautyfacts.org/cgi/search.pl",
            params={
                "search_terms": name,
                "search_simple": 1,
                "action": "process",
                "json": 1,
                "page_size": 5,
                "fields": "product_name,brands,ingredients_text,image_url",
            },
            timeout=_TIMEOUT,
        )
        products = resp.json().get("products", [])
        return _best_match(products, name, source="Open Beauty Facts")
    except Exception:
        return None


def _search_open_food_facts(name: str) -> Optional[dict]:
    try:
        resp = _SESSION.get(
            "https://world.openfoodfacts.org/cgi/search.pl",
            params={
                "search_terms": name,
                "search_simple": 1,
                "action": "process",
                "json": 1,
                "page_size": 3,
                "fields": "product_name,brands,ingredients_text,image_url",
            },
            timeout=_TIMEOUT,
        )
        products = resp.json().get("products", [])
        return _best_match(products, name, source="Open Food Facts")
    except Exception:
        return None


# ── Helpers ──────────────────────────────────────────────────────────────────


def _best_match(products: list, query: str, source: str) -> Optional[dict]:
    """Pick the product whose name best matches the query string."""
    if not products:
        return None

    query_tokens = set(_normalise(query).split())
    best, best_score = None, 0

    for p in products:
        pname = p.get("product_name", "")
        if not pname:
            continue
        tokens = set(_normalise(pname).split())
        overlap = len(query_tokens & tokens)
        if overlap > best_score:
            best_score = overlap
            best = p

    if best is None or best_score == 0:
        best = products[0]

    ingredients_text = best.get("ingredients_text", "")
    ingredients = _parse_inci(ingredients_text) if ingredients_text else []

    return {
        "name": best.get("product_name", query),
        "brand": best.get("brands", ""),
        "ingredients": ingredients,
        "ingredients_text": ingredients_text,
        "image_url": best.get("image_url", ""),
        "source": source,
    }


def _parse_inci(text: str) -> list[str]:
    """Parse a raw INCI ingredients string into a clean list."""
    # Remove percentage values and square-bracket notes
    text = re.sub(r"\[.*?\]", "", text)
    text = re.sub(r"\([\d.]+\s*%\)", "", text)
    parts = re.split(r"[,;·•/\n]", text)
    cleaned, seen = [], set()
    for part in parts:
        p = part.strip(" .*()[]")
        if len(p) < 2:
            continue
        key = p.lower()
        if key not in seen:
            seen.add(key)
            cleaned.append(p)
    return cleaned[:40]  # cap at 40 ingredients


def _normalise(text: str) -> str:
    return re.sub(r"[^a-z0-9 ]", "", text.lower()).strip()
