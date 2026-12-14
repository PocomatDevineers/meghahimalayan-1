"""
Offline embedding generation script.

Generates product embeddings using sentence-transformers and saves them
to numpy files for fast loading at runtime. This avoids loading the heavy
sentence-transformers model in production.

Usage:
    pip install -r requirements-dev.txt
    python scripts/build_embeddings.py

Outputs:
    - data/product_embeddings.npy  (~20 MB for ~1000 products)
    - data/product_ids.json
"""

import sys
import os
import json
from pathlib import Path

# Add parent to path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import numpy as np
from sentence_transformers import SentenceTransformer

# Import after path setup
from shared.product_service import get_all_products
from shared.utils import build_product_text

MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"


def main():
    print("=" * 70)
    print("OFFLINE EMBEDDING GENERATION")
    print("=" * 70)
    
    # 1. Load products from MongoDB
    print("\n1. Loading products from MongoDB...")
    products = get_all_products()
    
    if not products:
        print("   ❌ No products found in database!")
        print("   Make sure MONGODB_URI is set in .env")
        sys.exit(1)
    
    print(f"   ✅ Loaded {len(products)} products")
    
    # 2. Build product texts
    print("\n2. Building product text representations...")
    texts = []
    product_ids = []
    
    for product in products:
        product_id = product.get("id")
        if not product_id:
            continue
        
        text = build_product_text(product)
        texts.append(text)
        product_ids.append(str(product_id))
    
    print(f"   ✅ Built {len(texts)} product texts")
    
    # 3. Load sentence-transformers model
    print(f"\n3. Loading sentence-transformers model: {MODEL_NAME}")
    model = SentenceTransformer(MODEL_NAME)
    print(f"   ✅ Model loaded")
    
    # 4. Generate embeddings
    print(f"\n4. Generating embeddings for {len(texts)} products...")
    print("   (This may take 1-2 minutes...)")
    
    embeddings = model.encode(
        texts,
        normalize_embeddings=True,
        show_progress_bar=True,
        convert_to_numpy=True,
    )
    
    embeddings = embeddings.astype("float32")
    
    print(f"   ✅ Generated embeddings: shape {embeddings.shape}")
    
    # 5. Save embeddings
    data_dir = Path(__file__).parent.parent / "data"
    data_dir.mkdir(exist_ok=True)
    
    embeddings_path = data_dir / "product_embeddings.npy"
    ids_path = data_dir / "product_ids.json"
    
    print(f"\n5. Saving embeddings...")
    np.save(embeddings_path, embeddings)
    print(f"   ✅ Saved embeddings: {embeddings_path}")
    print(f"      Size: {embeddings_path.stat().st_size / 1024 / 1024:.2f} MB")
    
    with open(ids_path, "w") as f:
        json.dump(product_ids, f)
    print(f"   ✅ Saved product IDs: {ids_path}")
    
    # 6. Verify
    print(f"\n6. Verifying saved embeddings...")
    loaded_embeddings = np.load(embeddings_path)
    with open(ids_path) as f:
        loaded_ids = json.load(f)
    
    assert loaded_embeddings.shape == embeddings.shape
    assert len(loaded_ids) == len(product_ids)
    assert np.allclose(loaded_embeddings, embeddings)
    
    print(f"   ✅ Verification passed")
    
    print("\n" + "=" * 70)
    print("EMBEDDING GENERATION COMPLETE")
    print("=" * 70)
    print(f"\nGenerated files:")
    print(f"  - {embeddings_path}")
    print(f"  - {ids_path}")
    print(f"\nNext steps:")
    print(f"  1. Commit these files to your repository")
    print(f"  2. Deploy to Vercel - embeddings will be loaded at runtime")
    print(f"  3. The service will use fastembed for new query embeddings")
    print("=" * 70)


if __name__ == "__main__":
    main()
