"""
Lightweight Hybrid Product Recommendation Engine (no pandas/sklearn).

Content-Based:
    Native Python TF-IDF + Numpy Cosine Similarity

Collaborative:
    User-product ratings from embedded MongoDB reviews

Hybrid:
    60% Content-Based
    40% Collaborative

Replaces 300+ MB of pandas+sklearn with <100 KB of native Python code.
"""

from typing import List, Dict, Any, Optional
from collections import Counter, defaultdict
import math
import numpy as np

from shared.product_service import (
    get_all_products,
    get_all_reviews,
)

from shared.utils import safe_round, build_product_text


# ============================================================
# CONFIGURATION
# ============================================================

CONTENT_WEIGHT = 0.60
COLLABORATIVE_WEIGHT = 0.40


# ============================================================
# LIGHTWEIGHT TF-IDF IMPLEMENTATION
# ============================================================

def tokenize(text: str) -> List[str]:
    """Simple tokenizer: lowercase, split on non-alphanumeric, min length 2."""
    import re
    tokens = re.findall(r'\b[a-z0-9]+\b', text.lower())
    return [t for t in tokens if len(t) >= 2]


def compute_tfidf_vectors(documents: List[str]) -> tuple[List[Dict[str, float]], Dict[str, float]]:
    """
    Compute TF-IDF vectors for documents using native Python.
    
    Returns:
        (tfidf_vectors, idf_scores) where tfidf_vectors[i] is a dict mapping term -> tfidf score
    """
    if not documents:
        return [], {}
    
    # Tokenize all documents
    tokenized_docs = [tokenize(doc) for doc in documents]
    
    # Compute document frequency (DF)
    df: Dict[str, int] = Counter()
    for tokens in tokenized_docs:
        unique_tokens = set(tokens)
        for token in unique_tokens:
            df[token] += 1
    
    # Compute IDF scores
    num_docs = len(documents)
    idf: Dict[str, float] = {}
    for term, doc_freq in df.items():
        idf[term] = math.log((num_docs / doc_freq)) + 1.0  # Smooth IDF
    
    # Compute TF-IDF vectors
    tfidf_vectors = []
    for tokens in tokenized_docs:
        # Compute term frequency
        tf = Counter(tokens)
        total_tokens = len(tokens)
        
        # Compute TF-IDF
        tfidf_vec: Dict[str, float] = {}
        for term, count in tf.items():
            tf_score = count / total_tokens if total_tokens > 0 else 0
            tfidf_vec[term] = tf_score * idf.get(term, 0)
        
        tfidf_vectors.append(tfidf_vec)
    
    return tfidf_vectors, idf


def cosine_similarity_sparse(vec1: Dict[str, float], vec2: Dict[str, float]) -> float:
    """
    Compute cosine similarity between two sparse TF-IDF vectors (dicts).
    """
    # Dot product
    dot_product = sum(vec1.get(term, 0) * vec2.get(term, 0) for term in set(vec1) | set(vec2))
    
    # Magnitudes
    mag1 = math.sqrt(sum(v * v for v in vec1.values()))
    mag2 = math.sqrt(sum(v * v for v in vec2.values()))
    
    if mag1 == 0 or mag2 == 0:
        return 0.0
    
    return dot_product / (mag1 * mag2)


# ============================================================
# RECOMMENDATION ENGINE
# ============================================================

class RecommendationEngine:

    def __init__(self):
        self.products: List[Dict[str, Any]] = []
        self.product_ids: List[str] = []
        self.id_to_index: Dict[str, int] = {}
        
        # Content-based
        self.tfidf_vectors: List[Dict[str, float]] = []
        self.content_similarity: Optional[np.ndarray] = None
        
        # Collaborative
        self.user_item_ratings: Dict[str, Dict[str, float]] = {}  # user_id -> {product_id -> rating}
        self.collaborative_similarity: Optional[np.ndarray] = None
        self.collaborative_product_ids: List[str] = []
        
        self.build_index()

    # ========================================================
    # BUILD INDEX
    # ========================================================

    def build_index(self):
        self.build_content_model()
        self.build_collaborative_model()

    # ========================================================
    # CONTENT-BASED MODEL
    # ========================================================

    def build_content_model(self):
        """Build TF-IDF content-based recommendation model."""
        self.products = get_all_products()
        
        if not self.products:
            self.product_ids = []
            self.id_to_index = {}
            self.tfidf_vectors = []
            self.content_similarity = None
            return
        
        # Build product texts
        documents = []
        self.product_ids = []
        
        for product in self.products:
            product_id = str(product.get("id", ""))
            if not product_id:
                continue
            
            # Build searchable text
            text = build_product_text(product)
            documents.append(text)
            self.product_ids.append(product_id)
        
        # Build ID to index mapping
        self.id_to_index = {
            product_id: idx
            for idx, product_id in enumerate(self.product_ids)
        }
        
        # Compute TF-IDF vectors
        self.tfidf_vectors, _ = compute_tfidf_vectors(documents)
        
        # Precompute pairwise cosine similarities
        n = len(self.tfidf_vectors)
        self.content_similarity = np.zeros((n, n), dtype=np.float32)
        
        for i in range(n):
            for j in range(i, n):
                sim = cosine_similarity_sparse(self.tfidf_vectors[i], self.tfidf_vectors[j])
                self.content_similarity[i, j] = sim
                self.content_similarity[j, i] = sim

    # ========================================================
    # COLLABORATIVE FILTERING
    # ========================================================

    def build_collaborative_model(self):
        """Build collaborative filtering model from review ratings."""
        reviews = get_all_reviews()
        
        if not reviews:
            self.user_item_ratings = {}
            self.collaborative_similarity = None
            self.collaborative_product_ids = []
            return
        
        # Build user-item rating matrix
        user_ratings: Dict[str, Dict[str, float]] = defaultdict(dict)
        product_ids_set = set()
        
        for review in reviews:
            user_id = str(review.get("user_id", ""))
            product_id = str(review.get("product_id", ""))
            rating = review.get("rating")
            
            if not user_id or not product_id or rating is None:
                continue
            
            try:
                rating = float(rating)
                user_ratings[user_id][product_id] = rating
                product_ids_set.add(product_id)
            except (ValueError, TypeError):
                continue
        
        self.user_item_ratings = dict(user_ratings)
        self.collaborative_product_ids = sorted(list(product_ids_set))
        
        if len(self.collaborative_product_ids) < 2:
            self.collaborative_similarity = None
            return
        
        # Build product-product similarity matrix
        n = len(self.collaborative_product_ids)
        self.collaborative_similarity = np.zeros((n, n), dtype=np.float32)
        
        # For each pair of products, compute similarity based on users who rated both
        for i in range(n):
            for j in range(i, n):
                prod_i = self.collaborative_product_ids[i]
                prod_j = self.collaborative_product_ids[j]
                
                # Find users who rated both products
                ratings_i = []
                ratings_j = []
                
                for user_id, ratings_dict in self.user_item_ratings.items():
                    if prod_i in ratings_dict and prod_j in ratings_dict:
                        ratings_i.append(ratings_dict[prod_i])
                        ratings_j.append(ratings_dict[prod_j])
                
                if len(ratings_i) >= 2:  # Need at least 2 common users
                    # Pearson correlation
                    sim = self._pearson_correlation(ratings_i, ratings_j)
                    self.collaborative_similarity[i, j] = max(0, sim)  # Only positive correlations
                    self.collaborative_similarity[j, i] = max(0, sim)

    @staticmethod
    def _pearson_correlation(x: List[float], y: List[float]) -> float:
        """Compute Pearson correlation coefficient."""
        if len(x) != len(y) or len(x) == 0:
            return 0.0
        
        n = len(x)
        mean_x = sum(x) / n
        mean_y = sum(y) / n
        
        numerator = sum((x[i] - mean_x) * (y[i] - mean_y) for i in range(n))
        
        sum_sq_x = sum((xi - mean_x) ** 2 for xi in x)
        sum_sq_y = sum((yi - mean_y) ** 2 for yi in y)
        
        denominator = math.sqrt(sum_sq_x * sum_sq_y)
        
        if denominator == 0:
            return 0.0
        
        return numerator / denominator

    # ========================================================
    # CONTENT SIMILARITY
    # ========================================================

    def get_content_similar_products(
        self,
        product_id: str,
        top_k: int = 5,
    ) -> List[Dict[str, Any]]:
        """Get similar products based on content (TF-IDF) similarity."""
        product_id = str(product_id)
        
        if (
            self.content_similarity is None
            or product_id not in self.id_to_index
        ):
            return []
        
        index = self.id_to_index[product_id]
        scores = self.content_similarity[index]
        
        # Sort by similarity (excluding self)
        sorted_indices = np.argsort(-scores)
        results = []
        
        for idx in sorted_indices:
            if idx == index:
                continue
            if len(results) >= top_k:
                break
            
            other_id = self.product_ids[idx]
            score = float(scores[idx])
            
            results.append({
                "id": other_id,
                "product_id": other_id,
                "score": safe_round(score),
                "content_score": safe_round(score),
                "collaborative_score": 0.0,
                "recommendation_type": "content",
            })
        
        return self._attach_product_details(results)

    # ========================================================
    # COLLABORATIVE SCORES
    # ========================================================

    def get_collaborative_scores(self, product_id: str) -> Dict[str, float]:
        """Get collaborative filtering scores for a product."""
        if (
            self.collaborative_similarity is None
            or not self.collaborative_product_ids
        ):
            return {}
        
        product_id = str(product_id)
        
        if product_id not in self.collaborative_product_ids:
            return {}
        
        product_index = self.collaborative_product_ids.index(product_id)
        scores = {}
        
        for idx, other_product in enumerate(self.collaborative_product_ids):
            if other_product == product_id:
                continue
            
            score = float(self.collaborative_similarity[product_index, idx])
            if score > 0:
                scores[other_product] = score
        
        return scores

    # ========================================================
    # HYBRID SIMILAR PRODUCTS
    # ========================================================

    def get_similar_products(
        self,
        product_id: str,
        top_k: int = 5,
    ) -> List[Dict[str, Any]]:
        """Get similar products using hybrid (content + collaborative) approach."""
        product_id = str(product_id)
        
        if not self.products:
            self.build_index()
        
        if (
            self.content_similarity is None
            or product_id not in self.id_to_index
        ):
            return []
        
        index = self.id_to_index[product_id]
        collaborative_scores = self.get_collaborative_scores(product_id)
        
        results = []
        
        for other_index in range(len(self.products)):
            other_id = self.product_ids[other_index]
            
            if other_id == product_id:
                continue
            
            content_score = float(self.content_similarity[index, other_index])
            collaborative_score = collaborative_scores.get(other_id, 0.0)
            
            hybrid_score = (
                CONTENT_WEIGHT * content_score
                + COLLABORATIVE_WEIGHT * collaborative_score
            )
            
            results.append({
                "id": other_id,
                "product_id": other_id,
                "content_score": safe_round(content_score),
                "collaborative_score": safe_round(collaborative_score),
                "score": safe_round(hybrid_score),
                "recommendation_type": "hybrid",
            })
        
        results.sort(key=lambda x: x["score"], reverse=True)
        return self._attach_product_details(results[:top_k])

    # ========================================================
    # PERSONALIZED RECOMMENDATIONS
    # ========================================================

    def get_recommendations_for_user(
        self,
        viewed_product_ids: Optional[List[str]] = None,
        user_id: Optional[str] = None,
        top_k: int = 5,
    ) -> List[Dict[str, Any]]:
        """Get personalized recommendations for a user."""
        viewed_product_ids = [
            str(pid) for pid in (viewed_product_ids or [])
        ]
        
        # Content-based scores from viewed products
        content_scores: Dict[str, float] = {}
        
        for viewed_id in viewed_product_ids:
            if viewed_id not in self.id_to_index:
                continue
            
            index = self.id_to_index[viewed_id]
            
            for other_index in range(len(self.products)):
                other_id = self.product_ids[other_index]
                
                if other_id in viewed_product_ids:
                    continue
                
                score = float(self.content_similarity[index, other_index])
                content_scores[other_id] = max(content_scores.get(other_id, 0), score)
        
        # Collaborative scores from user history
        collaborative_scores: Dict[str, float] = {}
        
        if user_id and user_id in self.user_item_ratings:
            user_ratings = self.user_item_ratings[user_id]
            
            for rated_product, rating in user_ratings.items():
                similar_scores = self.get_collaborative_scores(rated_product)
                
                for product_id, similarity in similar_scores.items():
                    if product_id in viewed_product_ids:
                        continue
                    
                    score = similarity * rating
                    collaborative_scores[product_id] = (
                        collaborative_scores.get(product_id, 0) + score
                    )
        
        # Combine scores
        all_product_ids = set(content_scores) | set(collaborative_scores)
        results = []
        
        for product_id in all_product_ids:
            content_score = content_scores.get(product_id, 0.0)
            collaborative_score = collaborative_scores.get(product_id, 0.0)
            
            hybrid_score = (
                CONTENT_WEIGHT * content_score
                + COLLABORATIVE_WEIGHT * collaborative_score
            )
            
            results.append({
                "id": product_id,
                "product_id": product_id,
                "content_score": safe_round(content_score),
                "collaborative_score": safe_round(collaborative_score),
                "score": safe_round(hybrid_score),
                "recommendation_type": "hybrid",
            })
        
        # Cold start: return popular products
        if not results:
            results = self._popular_products(top_k=top_k)
        
        results.sort(key=lambda x: x["score"], reverse=True)
        return self._attach_product_details(results[:top_k])

    # ========================================================
    # POPULAR PRODUCTS
    # ========================================================

    def _popular_products(self, top_k: int = 5) -> List[Dict[str, Any]]:
        """Return most popular products (by rating)."""
        if not self.products:
            return []
        
        # Sort by rating
        products_with_ratings = []
        for product in self.products:
            rating = product.get("rating", 0)
            try:
                rating = float(rating)
            except (ValueError, TypeError):
                rating = 0.0
            
            products_with_ratings.append((product, rating))
        
        products_with_ratings.sort(key=lambda x: x[1], reverse=True)
        
        results = []
        for product, rating in products_with_ratings[:top_k]:
            product_id = str(product.get("id", ""))
            results.append({
                "id": product_id,
                "product_id": product_id,
                "content_score": 0.0,
                "collaborative_score": 0.0,
                "score": safe_round(rating / 5.0),
                "recommendation_type": "popular",
            })
        
        return results

    # ========================================================
    # ATTACH PRODUCT DETAILS
    # ========================================================

    def _attach_product_details(self, results: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Attach full product details to recommendation results."""
        if not results:
            return []
        
        product_lookup = {
            str(p.get("id", "")): p
            for p in self.products
        }
        
        formatted = []
        for result in results:
            product_id = str(result["product_id"])
            product = product_lookup.get(product_id)
            
            if product is None:
                continue
            
            item = dict(result)
            item.update({
                "name": str(product.get("name", "")),
                "category": str(product.get("category", "")),
                "subcategory": str(product.get("subcategory", "")),
                "brand": str(product.get("brand", "")),
                "price": float(product.get("price", 0)),
                "rating": float(product.get("rating", 0)),
                "image": str(product.get("image_url", "")),
                "description": str(product.get("description", "")),
            })
            
            formatted.append(item)
        
        return formatted


# ============================================================
# SHARED ENGINE INSTANCE
# ============================================================

recommendation_engine = RecommendationEngine()
