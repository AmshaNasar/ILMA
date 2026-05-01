"""
Ingredient classification pipeline.

For each ingredient:
  1. Rule-based pre-check against known lists (fast, deterministic)
  2. RAG retrieval of relevant research findings
  3. LLM reasoning via Claude (nuanced, profile-aware) for unknowns

Outputs a product-shaped object compatible with the ILMA React frontend
plus a richer `rag_analysis` block containing per-ingredient detail.
"""

import json
import re
import uuid
from concurrent.futures import ThreadPoolExecutor, as_completed
from typing import Any, Dict, List, Optional, Tuple

import os

from openai import OpenAI

from .product_lookup import lookup_product
from .pubmed import fetch_papers_for_ingredient
from .rag import RAGPipeline

_client = OpenAI(
    api_key=os.environ.get("GROQ_API_KEY"),
    base_url="https://api.groq.com/openai/v1",
)

# Map RAG/rule flags → product schema flags used by the FCS engine
_FLAG_MAP: Dict[str, str] = {
    "endocrine_disruptor": "endocrine_disruptor",
    "endocrine disruption": "endocrine_disruptor",
    "pregnancy_unsafe": "pregnancy_unsafe",
    "allergy_match": "endocrine_disruptor",   # render as red in UI
    "potential_allergen": "irritant",
    "comedogenic": "comedogenic",
    "irritant": "irritant",
    "drying": "drying",
    "undisclosed": "undisclosed",
}


class IngredientClassifier:
    def __init__(self, rag: RAGPipeline) -> None:
        self._rag = rag
        with open(
            __import__("pathlib").Path(__file__).parent / "data" / "ingredient_rules.json",
            encoding="utf-8",
        ) as fh:
            self._rules = json.load(fh)

    # ── Public ────────────────────────────────────────────────────────────────

    def classify_all(
        self,
        ingredients: List[str],
        profile: Dict,
        product_name: str = "Scanned Product",
    ) -> Dict:
        """
        Classify every ingredient and assemble the full response payload.

        Flow:
          1. Look up product on Open Beauty Facts → use their INCI list if available
          2. Classify every ingredient (rule-based → RAG → LLM)
          3. For flagged ingredients fetch real PubMed papers in parallel
          4. Return product-shaped object + rich rag_analysis
        """
        # 1 ── Open Beauty Facts product lookup
        obf_data = lookup_product(product_name)
        if obf_data and obf_data.get("ingredients"):
            # Prefer the standardised INCI list from the database
            ingredients = obf_data["ingredients"] or ingredients
            # Always use the canonical OBF name — OCR output varies between scans
            product_name = obf_data["name"]

        # 2 ── Classify each ingredient
        classified = [self._classify_one(ing, profile) for ing in ingredients]

        # 3 ── Fetch PubMed papers for caution/harmful ingredients (parallel)
        conditions = profile.get("conditions", [])
        flagged = [c for c in classified if c["classification"] in ("caution", "harmful")][:5]

        if flagged and conditions:
            with ThreadPoolExecutor(max_workers=3) as pool:
                futures = {
                    pool.submit(fetch_papers_for_ingredient, c["name"], conditions): c["name"]
                    for c in flagged
                }
                for future in as_completed(futures):
                    ing_name = futures[future]
                    try:
                        papers = future.result(timeout=12)
                    except Exception:
                        papers = []
                    for c in classified:
                        if c["name"] == ing_name:
                            c["pubmed_papers"] = papers

        # 4 ── Aggregate scores
        safe_n    = sum(1 for c in classified if c["classification"] == "safe")
        caution_n = sum(1 for c in classified if c["classification"] == "caution")
        harmful_n = sum(1 for c in classified if c["classification"] == "harmful")
        total     = max(len(classified), 1)

        overall_score = round((safe_n * 100 + caution_n * 50) / total)
        band = "green" if overall_score >= 70 else "amber" if overall_score >= 40 else "red"

        profile_alerts = self._build_profile_alerts(classified, profile)
        product = self._build_product(product_name, ingredients, classified, profile, obf_data)

        rag_analysis = {
            "ingredients": classified,
            "overall_score": overall_score,
            "overall_band": band,
            "safe_count": safe_n,
            "caution_count": caution_n,
            "harmful_count": harmful_n,
            "profile_alerts": profile_alerts,
            "data_source": obf_data.get("source") if obf_data else "OCR only",
        }

        return {"product": product, "rag_analysis": rag_analysis}

    # ── Classification helpers ────────────────────────────────────────────────

    def _classify_one(self, ingredient_name: str, profile: Dict) -> Dict:
        findings = self._rag.search(ingredient_name, top_k=3)
        exact = self._rag.get_exact(ingredient_name)
        if exact:
            # Ensure exact match appears first (with full relevance)
            ids_in = {f.get("id") for f in findings}
            if exact.get("id") not in ids_in:
                findings.insert(0, {**exact, "relevance_score": 1.0})

        rule_result = self._rule_classify(ingredient_name, profile)

        if rule_result:
            return self._assemble(ingredient_name, rule_result, findings)

        llm_result = self._llm_classify(ingredient_name, findings, profile)
        return self._assemble(ingredient_name, llm_result, findings)

    def _rule_classify(self, name: str, profile: Dict) -> Optional[Dict]:
        n = name.lower()

        # Allergy match — always critical
        for allergy in profile.get("allergies", []):
            a = allergy.lower().strip()
            if a and (a in n or n in a or re.search(re.escape(a), n)):
                return {
                    "classification": "harmful",
                    "confidence": 0.99,
                    "flags": ["allergy_match"],
                    "risks": [f"Matches your declared allergy: {allergy}"],
                    "benefits": [],
                    "explanation": (
                        f"{name} matches your declared allergy to {allergy}. "
                        "Avoid this product."
                    ),
                }

        # Pregnancy contraindications
        if profile.get("lifeStage") == "pregnant":
            for unsafe in self._rules["pregnancy_contraindications"]:
                if unsafe.lower() in n:
                    return {
                        "classification": "harmful",
                        "confidence": 0.96,
                        "flags": ["pregnancy_unsafe"],
                        "risks": ["Contraindicated in pregnancy"],
                        "benefits": [],
                        "explanation": (
                            f"{name} is contraindicated during pregnancy. "
                            "Consult your OB-GYN before use."
                        ),
                    }

        # Endocrine disruptors
        for ed in self._rules["endocrine_disruptors"]:
            if ed.lower() in n:
                return {
                    "classification": "caution",
                    "confidence": 0.90,
                    "flags": ["endocrine_disruptor"],
                    "risks": ["Endocrine-disrupting compound", "Hormonal interference potential"],
                    "benefits": [],
                    "explanation": (
                        f"{name} is a known or suspected endocrine disruptor. "
                        "Exposure may affect hormone signalling, particularly relevant "
                        "for conditions like PCOS or endometriosis."
                    ),
                }

        # Common allergens
        for allergen in self._rules["common_allergens"]:
            if allergen.lower() in n:
                return {
                    "classification": "caution",
                    "confidence": 0.78,
                    "flags": ["potential_allergen", "irritant"],
                    "risks": ["Common contact allergen / sensitiser"],
                    "benefits": [],
                    "explanation": (
                        f"{name} is a common allergen or skin sensitiser. "
                        "Risk is heightened in sensitive, compromised, or reactive skin."
                    ),
                }

        # Safe list
        for safe in self._rules["safe_ingredients"]:
            if safe.lower() in n or n in safe.lower():
                return {
                    "classification": "safe",
                    "confidence": 0.88,
                    "flags": [],
                    "risks": [],
                    "benefits": ["Well-established safety profile across all skin types"],
                    "explanation": f"{name} has a well-documented safety record with no known hormonal, reproductive, or sensitisation concerns.",
                }

        return None  # Needs LLM

    def _llm_classify(
        self, ingredient: str, findings: List[Dict], profile: Dict
    ) -> Dict:
        findings_text = (
            "\n".join(
                f"- {f.get('finding', '')[:300]}  [Source: {f.get('source', '')}]"
                for f in findings[:3]
            )
            if findings
            else "No specific research findings retrieved for this ingredient."
        )

        prompt = f"""You are a clinical ingredient safety analyst for ILMA, a female-health transparency platform.

Ingredient: {ingredient}

Retrieved research findings:
{findings_text}

User health profile:
  Conditions: {", ".join(profile.get("conditions", [])) or "None declared"}
  Life stage:  {profile.get("lifeStage", "unknown")}
  Medications: {", ".join(profile.get("medications", [])) or "None declared"}
  Allergies:   {", ".join(profile.get("allergies", [])) or "None declared"}
  Skin type:   {profile.get("skinType", "unknown")}

Task: classify this ingredient for THIS specific user.

Respond with valid JSON only — no markdown fences, no extra text:
{{
  "classification": "safe" | "caution" | "harmful",
  "confidence": <float 0.0–1.0>,
  "flags": ["list", "of", "flags"],
  "risks": ["list of risks relevant to this user"],
  "benefits": ["list of benefits"],
  "explanation": "<2–3 sentence personalised explanation referencing the user profile>"
}}"""

        try:
            resp = _client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                max_tokens=512,
                response_format={"type": "json_object"},
                messages=[
                    {
                        "role": "system",
                        "content": "You are a clinical ingredient safety analyst. Always respond with valid JSON only.",
                    },
                    {"role": "user", "content": prompt},
                ],
            )
            text = resp.choices[0].message.content.strip()
            return json.loads(text)
        except Exception:
            return {
                "classification": "caution",
                "confidence": 0.50,
                "flags": ["unknown"],
                "risks": ["Unable to fully assess — limited data"],
                "benefits": [],
                "explanation": (
                    f"Insufficient data to fully assess {ingredient}. "
                    "Patch test before use or consult a dermatologist."
                ),
            }

    def _assemble(
        self, name: str, classification: Dict, findings: List[Dict]
    ) -> Dict:
        research_snippets = [
            {
                "finding": f.get("finding", "")[:280],
                "source": f.get("source", ""),
                "relevance_score": f.get("relevance_score", 0.0),
            }
            for f in findings[:2]
        ]

        # Merge risks/benefits from the closest finding if the rule didn't populate them
        if not classification.get("risks") and findings:
            classification["risks"] = findings[0].get("risks", [])
        if not classification.get("benefits") and findings:
            classification["benefits"] = findings[0].get("benefits", [])

        interactions = findings[0].get("interactions", []) if findings else []

        return {
            "name": name,
            "classification": classification.get("classification", "caution"),
            "confidence": round(float(classification.get("confidence", 0.6)), 2),
            "flags": classification.get("flags", []),
            "risks": classification.get("risks", []),
            "benefits": classification.get("benefits", []),
            "interactions": interactions,
            "research_findings": research_snippets,
            "explanation": classification.get("explanation", ""),
        }

    # ── Product builder ───────────────────────────────────────────────────────

    def _build_product(
        self,
        product_name: str,
        raw_ingredients: List[str],
        classified: List[Dict],
        profile: Dict,
        obf_data: Optional[Dict] = None,
    ) -> Dict:
        """
        Build a product object shaped to match ILMA's product schema so
        `computeFCS()` and `generateAdvisorWarnings()` work without modification.
        """
        ed_count = sum(
            1
            for c in classified
            if "endocrine_disruptor" in c.get("flags", [])
        )

        # Derive hormonalContext heuristically from classified ingredients
        hormonal_context = {
            "cycle": False,
            "pregnancy": not any(
                c["classification"] == "harmful"
                and "pregnancy_unsafe" in c.get("flags", [])
                for c in classified
            ),
            "menopause": False,
        }

        # Derive femaleSpecificADRs from RAG findings
        female_adrs: List[Dict] = []
        seen_adrs: set = set()
        for c in classified:
            if c["classification"] in ("caution", "harmful"):
                for risk in c.get("risks", [])[:2]:
                    if risk not in seen_adrs:
                        seen_adrs.add(risk)
                        rate = 28 if c["classification"] == "harmful" else 15
                        female_adrs.append({"name": risk, "femaleRate": rate})
        female_adrs = female_adrs[:5]  # cap at 5

        # Build ingredient flags for the FCS engine
        fcs_ingredients = []
        for c in classified:
            fcs_flags = list(
                {
                    _FLAG_MAP[f]
                    for f in c.get("flags", [])
                    if f in _FLAG_MAP
                }
            )
            fcs_ingredients.append({"name": c["name"], "flags": fcs_flags})

        manufacturer = obf_data.get("brand", "Unknown") if obf_data else "Unknown"

        return {
            "id": f"scan-{uuid.uuid4().hex[:8]}",
            "name": product_name,
            "category": "scanned",
            "subCategory": "OCR Analysis",
            "manufacturer": manufacturer,
            "parentCompany": manufacturer,
            "image": "📸",
            "clinicalTrial": {
                "year": None,
                "participants": None,
                "femalePct": 50,
                "sexDisaggregated": False,
            },
            "fitzpatrickCovered": [],
            "hormonalContext": hormonal_context,
            "ingredients": fcs_ingredients,
            "femaleSpecificADRs": female_adrs,
            "communityReports": {"count": 0, "positiveRate": 0.5},
        }

    # ── Profile alerts ────────────────────────────────────────────────────────

    @staticmethod
    def _build_profile_alerts(
        classified: List[Dict], profile: Dict
    ) -> List[Dict]:
        alerts: List[Dict] = []
        for c in classified:
            flags = c.get("flags", [])
            if "allergy_match" in flags:
                alerts.append(
                    {
                        "severity": "critical",
                        "title": f"Allergy match — {c['name']}",
                        "message": c.get("explanation", ""),
                    }
                )
            elif c["classification"] == "harmful":
                alerts.append(
                    {
                        "severity": "critical",
                        "title": f"Harmful ingredient — {c['name']}",
                        "message": c.get("explanation", ""),
                    }
                )
            elif "endocrine_disruptor" in flags and profile.get("conditions"):
                alerts.append(
                    {
                        "severity": "warning",
                        "title": f"Endocrine disruptor — {c['name']}",
                        "message": c.get("explanation", ""),
                    }
                )
        return alerts
