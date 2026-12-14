"""
Vector similarity index using numpy (replaces FAISS for lightweight deployment).

Since embeddings are normalized, cosine similarity = dot product.
This eliminates the faiss-cpu dependency (~30 MB) with minimal performance impact
for small-to-medium product catalogs (<10k products).
"""

import numpy as np


class ProductVectorIndex:
    """
    Wraps numpy-based cosine similarity search for product embeddings.
    Much lighter than FAISS while maintaining identical results for normalized vectors.
    """

    def __init__(self, dimension: int):
        self.dimension = dimension
        self.embeddings: np.ndarray | None = None
        self.id_map: list[str] = []

    def build(self, embeddings: np.ndarray, product_ids: list[str]) -> None:
        """Build the index from scratch given embeddings and matching product IDs."""
        if len(embeddings) != len(product_ids):
            raise ValueError(
                f"embeddings/product_ids length mismatch: "
                f"{len(embeddings)} embeddings vs {len(product_ids)} ids"
            )

        # Store as float32 C-contiguous arrays for fast numpy operations
        self.embeddings = np.ascontiguousarray(embeddings, dtype="float32")
        self.id_map = list(product_ids)

    def search(self, query_embedding: np.ndarray, top_k: int = 5) -> list[tuple[str, float]]:
        """
        Search the index with a single query embedding using cosine similarity.
        
        Returns:
            List of (product_id, similarity_score) tuples, sorted by score descending.
        """
        if self.embeddings is None or len(self.id_map) == 0:
            return []

        # Ensure query is normalized (should already be, but safety check)
        query_norm = query_embedding / (np.linalg.norm(query_embedding) + 1e-8)
        
        # Cosine similarity = dot product (since both are normalized)
        # Shape: (num_products,)
        scores = np.dot(self.embeddings, query_norm)
        
        # Get top-k indices
        k = min(top_k, len(scores))
        top_indices = np.argpartition(scores, -k)[-k:]
        top_indices = top_indices[np.argsort(-scores[top_indices])]
        
        results = []
        for idx in top_indices:
            if scores[idx] > 0:  # Only return positive similarity scores
                results.append((self.id_map[idx], float(scores[idx])))
        
        return results

    @property
    def is_built(self) -> bool:
        """True if the index has been built and contains at least one document."""
        return self.embeddings is not None and len(self.id_map) > 0
    
    @property
    def ntotal(self) -> int:
        """Number of documents in the index (FAISS-compatible property name)."""
        return len(self.id_map) if self.id_map else 0