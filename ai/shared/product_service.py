"""
Product data access layer.
"""

from typing import Optional
import re

from bson import ObjectId

from database.connection import products_collection


def _stringify_id(value) -> str:
    if value is None:
        return ""
    return str(value)


def _get_image_url(product: dict) -> str:
    images = product.get("image") or []
    if not images:
        return ""
    first_image = images[0]
    if isinstance(first_image, dict):
        return first_image.get("url", "") or ""
    return ""


def _product_to_dict(product: dict) -> dict:
    return {
        "id": _stringify_id(product.get("_id")),
        "name": product.get("name", ""),
        "slug": product.get("slug", ""),
        "description": product.get("description", ""),
        "category": product.get("category", ""),
        "brand": product.get("brand", ""),
        "subcategory": product.get("subcategory", ""),
        "gender": product.get("gender", "Unisex"),
        "color": product.get("color", ""),
        "price": product.get("price", 0),
        "discountPrice": product.get("discountPrice"),
        "rating": product.get("ratings", 0),
        "image_url": _get_image_url(product),
        "images": product.get("image", []) or [],
        "isFeatured": product.get("isFeatured", False),
        "isBestSeller": product.get("isBestSeller", False),
        "isNewArrival": product.get("isNewArrival", False),
        "stock": product.get("stock", 0),
        "isOutOfStock": product.get("isOutOfStock", False),
        "frameShape": product.get("frameShape", ""),
        "frameMaterial": product.get("frameMaterial", ""),
        "frameColor": product.get("frameColor", ""),
        "lensType": product.get("lensType", ""),
        "watchType": product.get("watchType", ""),
        "dialColor": product.get("dialColor", ""),
        "strapMaterial": product.get("strapMaterial", ""),
        "caseSize": product.get("caseSize", ""),
        "movementType": product.get("movementType", ""),
        "waterResistance": product.get("waterResistance", ""),
        "fragranceFamily": product.get("fragranceFamily", ""),
        "fragranceType": product.get("fragranceType", ""),
        "volume": product.get("volume", ""),
        "baseCurve": product.get("baseCurve", ""),
        "diameter": product.get("diameter", ""),
        "waterContent": product.get("waterContent", ""),
        "replacementSchedule": product.get("replacementSchedule", ""),
        "packSize": product.get("packSize", ""),
        "isPrescriptionRequired": product.get("isPrescriptionRequired", False),
    }


def _review_to_dict(review: dict, product_id: str) -> dict:
    return {
        "id": _stringify_id(review.get("_id")),
        "product_id": str(product_id),
        "user_id": _stringify_id(review.get("user")),
        "user_name": review.get("name", ""),
        "rating": review.get("rating", 0),
        "review_text": review.get("comment", ""),
        "created_at": review.get("createdAt"),
        "updated_at": review.get("updatedAt"),
    }


def get_all_products(
    limit: Optional[int] = None,
    skip: int = 0,
) -> list[dict]:
    """
    List products.

    Defaults to the full collection (used by index builders / recommendation
    engines that need the whole corpus). Pass ``limit`` + ``skip`` for
    paginated reads; the page size is capped at 1000 so a caller can never
    pull the whole collection by accident.
    """
    cursor = products_collection.find({})
    if limit is not None:
        cursor = cursor.skip(max(skip, 0)).limit(min(int(limit), 1000))
    return [_product_to_dict(product) for product in cursor]


def get_product(product_id: str) -> Optional[dict]:
    if not ObjectId.is_valid(product_id):
        return None
    product = products_collection.find_one({"_id": ObjectId(product_id)})
    if product is None:
        return None
    return _product_to_dict(product)


def get_products_by_category(
    category: str,
    limit: Optional[int] = None,
    skip: int = 0,
) -> list[dict]:
    """
    Products in one category.

    Unbounded by default (callers that need the whole category, e.g. the
    autocomplete/autocomplete-adjacent pages, are rare); pass ``limit`` +
    ``skip`` for paginated reads. Page size capped at 1000.
    """
    cursor = products_collection.find({"category": category})
    if limit is not None:
        cursor = cursor.skip(max(skip, 0)).limit(min(int(limit), 1000))
    return [_product_to_dict(product) for product in cursor]


def get_products_by_ids(product_ids: list[str]) -> list[dict]:
    if not product_ids:
        return []
    valid_ids = [ObjectId(pid) for pid in product_ids if ObjectId.is_valid(pid)]
    if not valid_ids:
        return []
    products = products_collection.find({"_id": {"$in": valid_ids}})
    return [_product_to_dict(product) for product in products]


def get_reviews_for_product(product_id: str) -> list[dict]:
    if not ObjectId.is_valid(product_id):
        return []
    product = products_collection.find_one({"_id": ObjectId(product_id)}, {"reviews": 1})
    if not product:
        return []
    reviews = product.get("reviews", []) or []
    return [_review_to_dict(review, product_id) for review in reviews]


def get_all_reviews(
    limit: Optional[int] = None,
    skip: int = 0,
) -> list[dict]:
    """
    Flatten every embedded review into a single list.

    ``limit``/``skip`` paginate the *result* (each product contributes as
    many reviews as it has), so callers only gather a bounded slice instead
    of loading every product + every review into memory. Omit ``limit`` for
    the legacy full-corpus behaviour used by the recommendation engine's
    offline model build.

    The returned order is deterministic: products in natural collection
    order, reviews in stored order.
    """
    products = products_collection.find({}, {"_id": 1, "reviews": 1})
    all_reviews: list[dict] = []
    stop_at = None if limit is None else max(skip, 0) + limit
    for product in products:
        if stop_at is not None and len(all_reviews) >= stop_at:
            break
        product_id = _stringify_id(product.get("_id"))
        for review in product.get("reviews", []) or []:
            if stop_at is not None and len(all_reviews) >= stop_at:
                break
            all_reviews.append(_review_to_dict(review, product_id))
    return all_reviews[skip:] if limit is not None else all_reviews


def filter_products(
    category: Optional[str] = None,
    max_price: Optional[float] = None,
    min_price: Optional[float] = None,
    gender: Optional[str] = None,
    color: Optional[str] = None,
) -> list[dict]:
    query = {}
    if category:
        query["category"] = {"$regex": f"^{category}$", "$options": "i"}
    price_filter = {}
    if min_price is not None:
        price_filter["$gte"] = min_price
    if max_price is not None:
        price_filter["$lte"] = max_price
    if price_filter:
        query["price"] = price_filter
    if gender:
        query["gender"] = {"$in": [gender, "Unisex"]}
    if color:
        # Match against color (all products), dialColor (watches) and frameColor (eyeglasses).
        color_regex = {"$regex": color, "$options": "i"}
        query["$or"] = [
            {"color": color_regex},
            {"dialColor": color_regex},
            {"frameColor": color_regex},
        ]
    products = products_collection.find(query)
    return [_product_to_dict(product) for product in products]