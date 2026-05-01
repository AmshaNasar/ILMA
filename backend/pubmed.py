"""
PubMed integration — searches NCBI PubMed for real published research papers
about an ingredient, filtered by the user's health conditions.

No API key required (3 req/sec rate limit applies).
Results are cached in-memory for the lifetime of the server process.
"""

import time
import xml.etree.ElementTree as ET
from typing import Dict, List

import requests

_SESSION = requests.Session()
_SESSION.headers.update({
    "User-Agent": "ILMA-App/1.0 (health-research; contact: research@ilma.app)"
})
_TIMEOUT = 8
_RATE_DELAY = 0.35   # stay under 3 req/sec without API key
_CACHE: Dict[str, List[Dict]] = {}

# Conditions we know how to map to MeSH / search terms
_CONDITION_TERMS = {
    "PCOS":           "polycystic ovary syndrome",
    "Eczema":         "eczema OR atopic dermatitis",
    "Acne":           "acne vulgaris",
    "Rosacea":        "rosacea",
    "Endometriosis":  "endometriosis",
    "Sensitive Skin": "sensitive skin",
    "Menopause":      "menopause OR postmenopause",
    "Pregnancy":      "pregnancy",
}


def fetch_papers_for_ingredient(
    ingredient: str,
    conditions: List[str],
    max_results: int = 3,
) -> List[Dict]:
    """
    Search PubMed for papers about *ingredient* relevant to *conditions*.

    Returns a list of dicts, each with:
      title, abstract_snippet, journal, year, authors,
      pmid, url, citation
    """
    mapped = [_CONDITION_TERMS.get(c, c) for c in conditions if c]
    cache_key = f"{ingredient.lower()}::{','.join(sorted(mapped))}"
    if cache_key in _CACHE:
        return _CACHE[cache_key]

    query = _build_query(ingredient, mapped)

    try:
        pmids = _esearch(query, max_results)
        if not pmids:
            # Retry with a broader query (ingredient only)
            pmids = _esearch(f'"{ingredient}"[Title/Abstract]', max_results)

        papers = _efetch(pmids) if pmids else []
    except Exception:
        papers = []

    _CACHE[cache_key] = papers
    return papers


# ── PubMed E-utilities ───────────────────────────────────────────────────────


def _build_query(ingredient: str, condition_terms: List[str]) -> str:
    base = f'"{ingredient}"[Title/Abstract]'
    if condition_terms:
        cond = " OR ".join(f'"{c}"[Title/Abstract]' for c in condition_terms[:3])
        return f"{base} AND ({cond})"
    return f"{base} AND (skin[Title/Abstract] OR cosmetic[Title/Abstract] OR dermatology[MeSH Terms])"


def _esearch(query: str, max_results: int) -> List[str]:
    time.sleep(_RATE_DELAY)
    resp = _SESSION.get(
        "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi",
        params={
            "db": "pubmed",
            "term": query,
            "retmax": max_results,
            "retmode": "json",
            "sort": "relevance",
        },
        timeout=_TIMEOUT,
    )
    return resp.json()["esearchresult"]["idlist"]


def _efetch(pmids: List[str]) -> List[Dict]:
    time.sleep(_RATE_DELAY)
    resp = _SESSION.get(
        "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi",
        params={
            "db": "pubmed",
            "id": ",".join(pmids),
            "rettype": "abstract",
            "retmode": "xml",
        },
        timeout=_TIMEOUT,
    )
    return _parse_xml(resp.text)


def _parse_xml(xml_text: str) -> List[Dict]:
    papers: List[Dict] = []
    try:
        root = ET.fromstring(xml_text)
    except ET.ParseError:
        return papers

    for article in root.findall(".//PubmedArticle"):
        title_el = article.find(".//ArticleTitle")
        title = (title_el.text or "").strip() if title_el is not None else ""
        if not title:
            continue

        # Abstract — join all AbstractText sections
        abstract_parts = article.findall(".//AbstractText")
        abstract = " ".join((el.text or "") for el in abstract_parts if el.text)
        snippet = abstract[:400] + ("…" if len(abstract) > 400 else "")

        journal_el = article.find(".//Journal/Title")
        journal = (journal_el.text or "").strip() if journal_el is not None else ""

        year_el = article.find(".//PubDate/Year")
        if year_el is None:
            year_el = article.find(".//PubDate/MedlineDate")
        year = (year_el.text or "")[:4] if year_el is not None else ""

        pmid_el = article.find(".//PMID")
        pmid = pmid_el.text.strip() if pmid_el is not None else ""

        # First author
        authors_el = article.findall(".//Author")
        first_author = ""
        if authors_el:
            last = authors_el[0].find("LastName")
            if last is not None and last.text:
                first_author = last.text

        citation = f"{first_author} et al. {journal} {year}".strip(" .")

        papers.append({
            "title": title,
            "abstract_snippet": snippet,
            "journal": journal,
            "year": year,
            "pmid": pmid,
            "url": f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/",
            "citation": citation,
        })

    return papers
