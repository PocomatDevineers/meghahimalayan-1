"""
Test fastembed compatibility with sentence-transformers for all-MiniLM-L6-v2 model.
Verify that embeddings are compatible (cosine similarity > 0.99).
"""
import sys
import os
import numpy as np
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

# Test samples
test_texts = [
    "Ray-Ban sunglasses for men",
    "Dior Sauvage Eau de Parfum",
    "Titan automatic watch with leather strap",
    "Daily disposable contact lenses",
    "Fresh summer perfume for women",
    "Aviator style eyeglasses with titanium frame",
    "Chronograph watch with silver dial",
    "Cosmetic contact lenses for makeup",
    "Cheap affordable watches under 5000",
    "Premium luxury eyewear brand",
    "Watch with water resistance 100m",
    "Fresh floral fragrance notes",
    "Contact lens with high water content",
    "Rectangular metal frame glasses",
    "Sport watch for running",
    "Optical frames for oval face",
    "Watch strap material genuine leather",
    "Perfume with woody oriental notes",
    "Soft lens for sensitive eyes",
    "Designer sunglasses polarized lenses"
]

print("=" * 70)
print("FASTEMBED COMPATIBILITY TEST")
print("=" * 70)

# Test 1: Import and initialize fastembed
print("\n1. Testing fastembed...")
try:
    from fastembed import TextEmbedding
    
    # Initialize with the same model
    model_name = "sentence-transformers/all-MiniLM-L6-v2"
    print(f"   Loading model: {model_name}")
    
    embedder = TextEmbedding(model_name=model_name)
    print("   ✅ Fastembed loaded successfully")
    
    # Generate embeddings
    print(f"   Generating embeddings for {len(test_texts)} texts...")
    fastembed_embeddings = list(embedder.embed(test_texts))
    fastembed_embeddings = np.array(fastembed_embeddings)
    
    print(f"   Shape: {fastembed_embeddings.shape}")
    print(f"   Dimension: {fastembed_embeddings.shape[1]}")
    print(f"   ✅ Fastembed embeddings generated")
    
except Exception as e:
    print(f"   ❌ Fastembed failed: {e}")
    sys.exit(1)

# Test 2: Import and initialize sentence-transformers
print("\n2. Testing sentence-transformers...")
try:
    from sentence_transformers import SentenceTransformer
    
    print(f"   Loading model: {model_name}")
    st_model = SentenceTransformer(model_name)
    print("   ✅ Sentence-transformers loaded successfully")
    
    # Generate embeddings
    print(f"   Generating embeddings for {len(test_texts)} texts...")
    st_embeddings = st_model.encode(
        test_texts,
        normalize_embeddings=True,
        show_progress_bar=False,
        convert_to_numpy=True
    )
    
    print(f"   Shape: {st_embeddings.shape}")
    print(f"   Dimension: {st_embeddings.shape[1]}")
    print(f"   ✅ Sentence-transformers embeddings generated")
    
except Exception as e:
    print(f"   ❌ Sentence-transformers failed: {e}")
    sys.exit(1)

# Test 3: Compare embeddings
print("\n3. Comparing embeddings...")
print(f"   Fastembed shape:            {fastembed_embeddings.shape}")
print(f"   Sentence-transformers shape: {st_embeddings.shape}")

if fastembed_embeddings.shape != st_embeddings.shape:
    print(f"   ❌ Shape mismatch!")
    sys.exit(1)

# Normalize fastembed embeddings (they might not be normalized)
fastembed_norm = fastembed_embeddings / np.linalg.norm(fastembed_embeddings, axis=1, keepdims=True)
st_norm = st_embeddings / np.linalg.norm(st_embeddings, axis=1, keepdims=True)

# Calculate cosine similarities
cosine_sims = []
for i in range(len(test_texts)):
    # Cosine similarity = dot product of normalized vectors
    sim = np.dot(fastembed_norm[i], st_norm[i])
    cosine_sims.append(sim)
    
    if i < 5:  # Show first 5
        print(f"   Text {i+1}: {sim:.6f} - {test_texts[i][:50]}")

min_sim = min(cosine_sims)
max_sim = max(cosine_sims)
avg_sim = sum(cosine_sims) / len(cosine_sims)

print(f"\n4. Results:")
print(f"   Min similarity: {min_sim:.6f}")
print(f"   Max similarity: {max_sim:.6f}")
print(f"   Avg similarity: {avg_sim:.6f}")

THRESHOLD = 0.99

if min_sim >= THRESHOLD:
    print(f"   ✅ ALL embeddings match (>= {THRESHOLD})")
    print(f"   ✅ Fastembed is COMPATIBLE with sentence-transformers")
else:
    print(f"   ❌ Some embeddings differ (< {THRESHOLD})")
    print(f"   ❌ Fastembed may NOT be compatible")
    
    # Show which ones failed
    for i, sim in enumerate(cosine_sims):
        if sim < THRESHOLD:
            print(f"      Failed: {sim:.6f} - {test_texts[i][:50]}")

print("\n5. Memory footprint:")
print(f"   Fastembed embeddings:     {fastembed_embeddings.nbytes / 1024 / 1024:.2f} MB")
print(f"   ST embeddings:            {st_embeddings.nbytes / 1024 / 1024:.2f} MB")

print("\n" + "=" * 70)
if min_sim >= THRESHOLD:
    print("VERDICT: ✅ USE FASTEMBED - Compatible and 5x smaller bundle!")
else:
    print(f"VERDICT: ⚠️  Embeddings differ by {(1-min_sim)*100:.2f}% - Review needed")
print("=" * 70)
