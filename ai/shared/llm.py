"""
Shared LLM wrapper with retry/backoff/timeout/circuit-breaker and token tracking.

This module centralizes common AI/LLM concerns so that individual route handlers
don't duplicate the same boilerplate for every request.
"""

import time
import json
import logging
from typing import Any, Dict, List, Optional, Callable, Awaitable
from functools import wraps

logger = logging.getLogger(__name__)

# ── Circuit breaker state ──────────────────────────────────────────────
# Simple in-memory circuit breaker. In production this would be Redis-backed.
_circuit_breaker: Dict[str, Dict[str, Any]] = {}
CLOSED, OPEN, HALF_OPEN = "CLOSED", "OPEN", "HALF_OPEN"
_circuit_lock = object()  # placeholder for future async lock


def _cb_key(service: str) -> str:
    return f"cb:{service}"


def _is_circuit_open(service: str) -> bool:
    entry = _circuit_breaker.get(_cb_key(service))
    if not entry:
        return False
    if entry["state"] == OPEN:
        # Try half-open after cooldown
        if time.time() - entry["opened_at"] > entry.get("cooldown", 30):
            entry["state"] = HALF_OPEN
            entry["failures"] = 0
            return False
        return True
    return False


def _record_failure(service: str) -> None:
    entry = _circuit_breaker.setdefault(_cb_key(service), {"state": CLOSED, "failures": 0, "opened_at": time.time()})
    entry["failures"] += 1
    if entry["failures"] >= 5 and entry["state"] != OPEN:
        entry["state"] = OPEN
        entry["opened_at"] = time.time()
        logger.warning(f"Circuit breaker OPEN for {service} after 5 consecutive failures")


def _record_success(service: str) -> None:
    entry = _circuit_breaker.setdefault(_cb_key(service), {"state": CLOSED, "failures": 0, "opened_at": time.time()})
    entry["failures"] = 0


# ── Retry with exponential backoff ──────────────────────────────────────
def retry_with_backoff(
    attempts: int = 3,
    base_delay: float = 0.5,
    max_delay: float = 30.0,
    backoff: float = 2.0,
    exceptions: tuple[type[BaseException], ...] = (Exception,),
):
    """Decorator that retries a function with exponential backoff."""

    def decorator(func):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            delay = base_delay
            last_exception: Optional[BaseException] = None

            for attempt in range(1, attempts + 1):
                try:
                    return await func(*args, **kwargs)
                except exceptions as e:
                    last_exception = e
                    if attempt < attempts:
                        # Don't back off on the last attempt
                        wait = min(delay * (1 + (attempt - 1) * 0.1), max_delay)
                        logger.info(
                            f"Retry {attempt}/{attempts} for {func.__name__} after {wait:.2f}s: {e}"
                        )
                        time.sleep(wait)
                        delay *= backoff
                    else:
                        logger.error(
                            f"All {attempts} retries exhausted for {func.__name__}: {e}"
                        )
            raise last_exception

        return wrapper

    return decorator


# ── Timeout wrapper ─────────────────────────────────────────────────────
def timeout(seconds: float):
    """Decorator that enforces a hard timeout on an async function."""

    def decorator(func):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            # Python 3.11+ has timeout, but for compatibility we use a simple approach
            result_container: List[Any] = []

            async def target():
                result_container.append(await func(*args, **kwargs))

            task = asyncio.create_task(target())
            try:
                await asyncio.wait_for(task, timeout=seconds)
                return result_container[0]
            except asyncio.TimeoutError:
                logger.error(f"Timeout of {seconds}s exceeded for {func.__name__}")
                raise
            finally:
                task.cancel()

        return wrapper

    return decorator


# ── Token tracking ──────────────────────────────────────────────────────
class TokenTracker:
    """Simple in-memory tracker for prompt/completion tokens per user."""

    def __init__(self):
        # user_id -> {"prompt_tokens": int, "completion_tokens": int, "requests": int}
        self._store: Dict[str, Dict[str, int]] = {}

    def record(self, user_id: str, prompt_tokens: int, completion_tokens: int) -> None:
        entry = self._store.setdefault(user_id, {"prompt_tokens": 0, "completion_tokens": 0, "requests": 0})
        entry["prompt_tokens"] += prompt_tokens
        entry["completion_tokens"] += completion_tokens
        entry["requests"] += 1

    def summary(self, user_id: str) -> Dict[str, int]:
        entry = self._store.get(user_id, {"prompt_tokens": 0, "completion_tokens": 0, "requests": 0})
        return dict(entry)

    def reset(self, user_id: Optional[str] = None) -> None:
        if user_id:
            self._store.pop(user_id, None)
        else:
            self._store.clear()


token_tracker = TokenTracker()


# ── Circuit-breaker-protected retry ─────────────────────────────────────
def llm_request(
    service: str,
    timeout_seconds: float = 30.0,
    retry_attempts: int = 3,
    retry_backoff: float = 2.0,
):
    """
    Decorator factory for LLM API calls.

    Combines circuit-breaker protection, timeout, and retry with backoff.
    Automatically records token usage if the wrapped function returns a
    (response, prompt_tokens, completion_tokens) tuple.
    """

    def decorator(func):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            # Check circuit breaker
            if _is_circuit_open(service):
                raise RuntimeError(f"Circuit breaker is open for {service}. Try again later.")

            # Execute with timeout and retry
            try:
                result = await asyncio.wait_for(
                    retry_with_backoff(
                        attempts=retry_attempts,
                        base_delay=0.5,
                        max_delay=timeout_seconds / max(retry_attempts, 1),
                        backoff=retry_backoff,
                    )(func)(*args, **kwargs),
                    timeout=timeout_seconds,
                )
            except Exception as e:
                _record_failure(service)
                raise

            _record_success(service)

            # Token tracking: if result is (response, prompt_tokens, completion_tokens)
            if isinstance(result, tuple) and len(result) == 3:
                response, prompt_tokens, completion_tokens = result
                token_tracker.record(
                    kwargs.get("_user_id", "unknown"), prompt_tokens, completion_tokens
                )
                return response

            return result

        import asyncio

        return wrapper

    return decorator