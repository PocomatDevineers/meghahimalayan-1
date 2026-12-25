"""
Semantic product search engine.

Loads precomputed embeddings (generated offline) for fast startup, then uses
fastembed for query-time embedding generation. Falls back to building embeddings
on first use if precomputed files don't exist.

MongoDB (via product_service) remains the source of truth for product data.
"""

from typing import Optional
from pathlib import Path
import json
import logging

import numpy as np

from semantic_search.embeddings import (
    EMBEDDING_DIMENSION,
    generate_embedding,
    generate_embeddings,
)
from semantic_search.index import ProductVectorIndex
from shared import product_service
from shared.utils import build_product_text

logger = logging.getLogger(__name__)

DEFAULT_TOP_K = 5

_index: Optional[ProductVectorIndex] = None

# Paths to precomputed embeddings
_DATA_DIR = Path(__file__).parent.parent / "data"
_EMBEDDINGS_FILE = _DATA_DIR / "product_embeddings.npy"
_IDS_FILE = _DATA_DIR / "product_ids.json"


def load_precomputed_embeddings() -> tuple[Optional[np.ndarray], Optional[list[str]]]:
    """
    Load precomputed embeddings from disk if available.
    
    Returns:
        (embeddings, product_ids) or (None, None) if files don't exist
    """
    if not _EMBEDDINGS_FILE.exists() or not _IDS_FILE.exists():
        logger.info("Precomputed embeddings not found, will build on first use")
        return None, None
    
    try:
        embeddings = np.load(_EMBEDDINGS_FILE)
        with open(_IDS_FILE) as f:
            product_ids = json.load(f)
        
        logger.info(
            f"Loaded precomputed embeddings: {len(product_ids)} products, "
            f"shape {embeddings.shape}"
        )
        return embeddings, product_ids
    
    except Exception as e:
        logger.warning(f"Failed to load precomputed embeddings: {e}")
        return None, None


def build_index(products: Optional[list[dict]] = None) -> ProductVectorIndex:
    """
    Build (or rebuild) the index from current product data.
    
    Strategy:
        1. Try to load precomputed embeddings
        2. If not available, generate embeddings with fastembed
    """
    global _index

    all_products = products if products is not None else product_service.get_all_products()
    current_ids = {p["id"] for p in all_products}

    # Try precomputed embeddings first, but only if their IDs match the
    # current product collection. Stale precomputed files (e.g. generated
    # against a different database) would otherwise build an index whose
    # IDs never resolve to real products, silently returning zero results.
    embeddings, precomputed_ids = load_precomputed_embeddings()

    use_precomputed = (
        embeddings is not None
        and precomputed_ids is not None
        and len(precomputed_ids) > 0
        and set(precomputed_ids).issubset(current_ids)
        and len(precomputed_ids) == len(current_ids)
    )

    if use_precomputed:
        # Use precomputed embeddings
        _index = ProductVectorIndex(dimension=EMBEDDING_DIMENSION)
        _index.build(embeddings, precomputed_ids)
        logger.info(f"Semantic search index built from precomputed embeddings")
        return _index

    if embeddings is not None and precomputed_ids is not None:
        logger.warning(
            "Precomputed embeddings are stale (IDs do not match current products); "
            "rebuilding index with fastembed"
        )

    # Fallback: generate embeddings with fastembed
    logger.info("Generating embeddings with fastembed (first-time setup)...")
    
    texts = [build_product_text(p) for p in all_products]
    product_ids = [p["id"] for p in all_products]

    embeddings = generate_embeddings(texts) if texts else None

    _index = ProductVectorIndex(dimension=EMBEDDING_DIMENSION)
    if embeddings is not None and len(embeddings) > 0:
        _index.build(embeddings, product_ids)
        logger.info(f"Semantic search index built with fastembed: {len(product_ids)} products")
    else:
        logger.warning("No products to index")

    return _index


def get_index() -> ProductVectorIndex:
    """Return the current index, building it lazily on first use if needed."""
    global _index
    if _index is None:
        build_index()
    return _index


def search_products(query: str, top_k: int = DEFAULT_TOP_K) -> list[dict]:
    """
    Search products using a natural-language query.
    
    Uses fastembed to generate query embedding (lazy-loaded on first query).
    Returns matching products with similarity scores, sorted by relevance.
    """
    index = get_index()
    if not index.is_built:
        return []

    query_embedding = generate_embedding(query)
    matches = index.search(query_embedding, top_k=top_k)

    if not matches:
        return []

    product_ids = [pid for pid, _ in matches]
    scores_by_id = {pid: score for pid, score in matches}

    products = product_service.get_products_by_ids(product_ids)

    results = []
    for product in products:
        item = dict(product)
        item["similarity_score"] = round(scores_by_id[product["id"]], 4)
        results.append(item)

    results.sort(key=lambda p: p["similarity_score"], reverse=True)
    return results