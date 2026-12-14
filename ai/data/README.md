# Precomputed Product Embeddings

This directory contains precomputed embeddings for fast semantic search startup.

## Files

- `product_embeddings.npy` - Numpy array of normalized embeddings (shape: N×384)
- `product_ids.json` - List of product IDs corresponding to embeddings

## Generation

To regenerate embeddings after product data changes:

```bash
cd ai
pip install -r requirements-dev.txt
python scripts/build_embeddings.py
```

This will:
1. Load all products from MongoDB
2. Generate embeddings using sentence-transformers/all-MiniLM-L6-v2
3. Save embeddings to this directory

## Deployment

These files are committed to the repository and deployed with the application.
At runtime, the service loads these precomputed embeddings instead of generating
them on every cold start.

**Size:** ~20 MB for 1000 products (20 KB per product)
