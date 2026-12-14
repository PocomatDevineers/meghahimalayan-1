"""
Measure import-time and runtime memory usage of the AI service.
"""
import sys
import os
import psutil

# Add parent to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

def get_memory_mb():
    """Get current process memory in MB"""
    proc = psutil.Process()
    return proc.memory_info().rss / 1024 / 1024

print(f"Stage 1 - Base Python: {get_memory_mb():.1f} MB")

# Import heavy dependencies one by one
print("\nImporting dependencies...")

import numpy as np
print(f"Stage 2 - After numpy: {get_memory_mb():.1f} MB")

try:
    import pandas as pd
    print(f"Stage 3 - After pandas: {get_memory_mb():.1f} MB")
except ImportError:
    print("Stage 3 - pandas not installed")

try:
    from sklearn.feature_extraction.text import TfidfVectorizer
    print(f"Stage 4 - After sklearn: {get_memory_mb():.1f} MB")
except ImportError:
    print("Stage 4 - sklearn not installed")

try:
    from sentence_transformers import SentenceTransformer
    print(f"Stage 5 - After sentence-transformers import: {get_memory_mb():.1f} MB")
    model = SentenceTransformer("all-MiniLM-L6-v2")
    print(f"Stage 6 - After loading all-MiniLM-L6-v2 model: {get_memory_mb():.1f} MB")
except ImportError:
    print("Stage 5 - sentence-transformers not installed")

try:
    import faiss
    print(f"Stage 7 - After faiss: {get_memory_mb():.1f} MB")
except ImportError:
    print("Stage 7 - faiss not installed")

print("\nImporting FastAPI app...")
os.environ["MONGODB_URI"] = os.environ.get("MONGODB_URI", "mongodb://localhost:27017")
os.environ["MONGODB_DATABASE"] = "megahimalayan"

from main import app
print(f"Stage 8 - After importing main app: {get_memory_mb():.1f} MB")

# Try to trigger lazy loading
print("\nTriggering model builds (simulating first request)...")
try:
    from recommendation.engine import recommendation_engine
    print(f"Stage 9 - After building recommendation engine: {get_memory_mb():.1f} MB")
except Exception as e:
    print(f"Stage 9 - Could not build recommendation engine: {e}")

try:
    from semantic_search.engine import get_index
    index = get_index()
    print(f"Stage 10 - After building semantic search index: {get_memory_mb():.1f} MB")
except Exception as e:
    print(f"Stage 10 - Could not build semantic search: {e}")

try:
    from search.index.build_index import get_bm25_index
    bm25 = get_bm25_index()
    print(f"Stage 11 - After building BM25 index: {get_memory_mb():.1f} MB")
except Exception as e:
    print(f"Stage 11 - Could not build BM25: {e}")

print(f"\nFinal memory usage: {get_memory_mb():.1f} MB")
