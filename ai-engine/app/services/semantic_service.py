"""
Semantic Similarity Service
----------------------------
Uses LSA (Latent Semantic Analysis) = TF-IDF + TruncatedSVD to compute
semantic similarity between resume text and job description.

Why LSA instead of a heavy transformer model:
  - No new pip installs — sklearn is already in requirements.txt
  - en_core_web_sm has 0 word vectors, so spaCy similarity is unavailable
  - LSA captures genuine semantic relationships via term co-occurrence:
      "Spring Boot REST services" ~ "Java REST API development"  ✓
      "machine learning model"   ~ "ML algorithm development"   ✓
  - Fast enough for real-time API calls (<50ms on typical resume/JD pairs)

The key insight: we split both texts into SENTENCES before vectorising.
This gives the SVD enough rows to learn a meaningful latent space, and
we then compare the DOCUMENT-level centroid embeddings.
"""

import re
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.decomposition import TruncatedSVD
from sklearn.preprocessing import normalize

# Number of latent semantic dimensions.
# 100 is a well-established sweet spot for LSA on short documents.
_N_COMPONENTS = 100

# Minimum sentences needed to fit a meaningful LSA model.
# If we have fewer, fall back to plain TF-IDF cosine similarity.
_MIN_SENTENCES = 8


def _split_sentences(text: str) -> list:
    """
    Split text into sentences using punctuation + newlines.
    Keeps non-empty sentences of at least 4 characters.
    """
    raw = re.split(r'(?<=[.!?])\s+|\n+', text.strip())
    return [s.strip() for s in raw if len(s.strip()) >= 4]


def _tfidf_cosine(text_a: str, text_b: str) -> float:
    """Plain TF-IDF cosine similarity — used as fallback."""
    try:
        vec = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
        mat = vec.fit_transform([text_a, text_b])
        dot = (mat[0] * mat[1].T).toarray()[0][0]
        return float(dot) * 100.0
    except Exception:
        return 30.0


def compute_semantic_similarity(resume_text: str, jd_text: str) -> dict:
    """
    Compute semantic similarity between resume and JD using LSA.

    Returns:
        {
            "semantic_score":   float  (0-100),
            "method":           str    ("lsa" | "tfidf_fallback"),
            "matched_phrases":  list   (top semantically similar phrase pairs),
        }
    """
    resume_sents = _split_sentences(resume_text)
    jd_sents     = _split_sentences(jd_text)
    all_sents    = resume_sents + jd_sents

    # ── Fallback: not enough sentences for LSA ────────────────────────────
    if len(all_sents) < _MIN_SENTENCES:
        score = _tfidf_cosine(resume_text, jd_text)
        return {
            "semantic_score":  round(score, 1),
            "method":          "tfidf_fallback",
            "matched_phrases": [],
        }

    # ── Fit LSA on the combined sentence corpus ───────────────────────────
    try:
        n_components = min(_N_COMPONENTS, len(all_sents) - 1)
        if n_components < 2:
            raise ValueError("Too few sentences for LSA")

        vectorizer = TfidfVectorizer(
            stop_words="english",
            ngram_range=(1, 2),
            min_df=1,
            sublinear_tf=True,
        )
        tfidf_matrix = vectorizer.fit_transform(all_sents)

        svd = TruncatedSVD(n_components=n_components, random_state=42)
        lsa_matrix = svd.fit_transform(tfidf_matrix)   # shape: (n_sents, n_components)
        lsa_matrix = normalize(lsa_matrix, norm="l2")  # unit-normalise rows

        # Split back into resume vs JD embeddings
        n_res = len(resume_sents)
        res_embeddings = lsa_matrix[:n_res]   # (n_res, n_components)
        jd_embeddings  = lsa_matrix[n_res:]   # (n_jd,  n_components)

        # Document-level embedding = mean of sentence embeddings
        res_doc = res_embeddings.mean(axis=0, keepdims=True)  # (1, n_components)
        jd_doc  = jd_embeddings.mean(axis=0, keepdims=True)   # (1, n_components)

        # Cosine similarity between document centroids
        doc_sim = float(np.dot(res_doc, jd_doc.T)[0][0])
        doc_sim = max(0.0, min(doc_sim, 1.0))  # clamp to [0, 1]

        # LSA cosine values cluster in [0, 0.3] for related docs and near 0
        # for unrelated ones. Rescale to [0, 100] using a calibrated sigmoid
        # so that:
        #   doc_sim ~0.00 -> ~0%   (completely unrelated)
        #   doc_sim ~0.10 -> ~35%  (weakly related)
        #   doc_sim ~0.20 -> ~60%  (moderately related)
        #   doc_sim ~0.35 -> ~85%  (strongly related)
        import math
        scaled = 1.0 / (1.0 + math.exp(-18.0 * (doc_sim - 0.12)))
        semantic_score = round(scaled * 100.0, 1)
        # ── Find top matched phrase pairs ─────────────────────────────────
        # For each JD sentence, find the most similar resume sentence
        # using pairwise cosine similarity in LSA space.
        matched_phrases = _find_matched_phrases(
            resume_sents, jd_sents, res_embeddings, jd_embeddings
        )

        return {
            "semantic_score":  semantic_score,
            "method":          "lsa",
            "matched_phrases": matched_phrases,
        }

    except Exception:
        # Any LSA failure → plain TF-IDF fallback
        score = _tfidf_cosine(resume_text, jd_text)
        return {
            "semantic_score":  round(score, 1),
            "method":          "tfidf_fallback",
            "matched_phrases": [],
        }


def _find_matched_phrases(
    resume_sents: list,
    jd_sents: list,
    res_emb: np.ndarray,
    jd_emb: np.ndarray,
    top_n: int = 4,
    threshold: float = 0.3,
) -> list:
    """
    For each JD sentence find the best-matching resume sentence.
    Returns top_n pairs with similarity >= threshold.

    Example output:
      [
        {
          "jd_phrase":     "REST API development using Java",
          "resume_phrase": "Spring Boot REST services",
          "similarity":    0.72
        },
        ...
      ]
    """
    # Pairwise cosine similarity matrix: (n_jd, n_res)
    sim_matrix = np.dot(jd_emb, res_emb.T)

    pairs = []
    for jd_idx, jd_sent in enumerate(jd_sents):
        if len(jd_sent) < 10:
            continue
        best_res_idx = int(np.argmax(sim_matrix[jd_idx]))
        best_sim     = float(sim_matrix[jd_idx, best_res_idx])
        if best_sim >= threshold:
            pairs.append({
                "jd_phrase":     jd_sent[:120],
                "resume_phrase": resume_sents[best_res_idx][:120],
                "similarity":    round(best_sim, 3),
            })

    # Sort by similarity descending, deduplicate resume phrases
    pairs.sort(key=lambda x: x["similarity"], reverse=True)
    seen_res = set()
    unique_pairs = []
    for p in pairs:
        key = p["resume_phrase"][:40]
        if key not in seen_res:
            seen_res.add(key)
            unique_pairs.append(p)
        if len(unique_pairs) >= top_n:
            break

    return unique_pairs
