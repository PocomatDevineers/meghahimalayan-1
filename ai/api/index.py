"""
Vercel serverless entry point for FastAPI AI service.

This file is the entry point for Vercel Python serverless functions.
It imports the FastAPI app and exposes it as the handler.
"""

from main import app

# Vercel expects a handler variable
handler = app
