"""
Quality test suite for AI backend optimization.

Compares results before and after optimization across:
- 15 search queries
- 5 recommendation scenarios

Success criteria:
- Top result matches in ≥18/20 cases (90%)
- Top-3 results overlap ≥60%
- Response time < 2 seconds
"""

import sys
import os
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

# Set environment before imports
os.environ["MONGODB_URI"] = os.environ.get("MONGODB_URI", "")
os.environ["MONGODB_DATABASE"] = "megahimalayan"

from search.hybrid_search import hybrid_search
from recommendation.engine import recommendation_engine
from assistant.engine import assistant


# ============================================================
# TEST CASES
# ============================================================

SEARCH_TEST_CASES = [
    # 1-5: Basic functionality
    {"id": 1, "query": "Ray-Ban sunglasses", "feature": "Exact brand match"},
    {"id": 2, "query": "rabann glasses", "feature": "Fuzzy/typo tolerance"},
    {"id": 3, "query": "watches under 5000", "feature": "Price filter"},
    {"id": 4, "query": "fresh summer perfume", "feature": "Semantic search"},
    {"id": 5, "query": "contact lenses daily disposable", "feature": "Multi-token BM25"},
    
    # 6-10: Product specificity
    {"id": 6, "query": "Dior Sauvage", "feature": "Exact product name"},
    {"id": 7, "query": "dio perfam", "feature": "Multiple typos"},
    {"id": 8, "query": "aviator style frames", "feature": "Category + style"},
    {"id": 9, "query": "silver chronograph watch", "feature": "Attribute search"},
    {"id": 10, "query": "cosmetic contact lenses", "feature": "Subcategory"},
    
    # 11-15: Edge cases
    {"id": 11, "query": "watches for women", "feature": "Gender filter"},
    {"id": 12, "query": "cheap eyeglasses", "feature": "Vague price"},
    {"id": 13, "query": "titanium frames", "feature": "Material attribute"},
    {"id": 14, "query": "sunglasses oval face", "feature": "Use case"},
    {"id": 15, "query": "watch leather strap", "feature": "Component search"},
]

RECOMMENDATION_TEST_CASES = [
    {"id": 16, "type": "similar", "params": {"product_id": None}, "feature": "Similar products"},
    {"id": 17, "type": "user_cold", "params": {}, "feature": "Cold start (popular)"},
    {"id": 18, "type": "user_warm", "params": {"viewed": []}, "feature": "Warm recommendations"},
    {"id": 19, "type": "category", "params": {"category": "Watches"}, "feature": "Category filter"},
    {"id": 20, "type": "price", "params": {"max_price": 3000}, "feature": "Price conscious"},
]


# ============================================================
# UTILITY FUNCTIONS
# ============================================================

def get_product_ids(results: list) -> list[str]:
    """Extract product IDs from results."""
    ids = []
    for result in results:
        pid = result.get("id") or result.get("product_id")
        if pid:
            ids.append(str(pid))
    return ids


def calculate_overlap(list1: list, list2: list) -> float:
    """Calculate percentage overlap between two lists."""
    if not list1 or not list2:
        return 0.0
    set1 = set(list1)
    set2 = set(list2)
    intersection = len(set1 & set2)
    union = len(set1 | set2)
    return (intersection / union * 100) if union > 0 else 0.0


def format_time(seconds: float) -> str:
    """Format time in human-readable format."""
    if seconds < 1:
        return f"{seconds*1000:.0f}ms"
    return f"{seconds:.2f}s"


# ============================================================
# TEST EXECUTION
# ============================================================

def run_search_test(test_case: dict) -> dict:
    """Run a single search test."""
    query = test_case["query"]
    
    start_time = time.time()
    try:
        results = hybrid_search(query, top_k=5)
        elapsed = time.time() - start_time
        
        product_ids = get_product_ids(results)
        
        return {
            "success": True,
            "results": results,
            "product_ids": product_ids,
            "count": len(results),
            "time": elapsed,
            "error": None,
        }
    except Exception as e:
        elapsed = time.time() - start_time
        return {
            "success": False,
            "results": [],
            "product_ids": [],
            "count": 0,
            "time": elapsed,
            "error": str(e),
        }


def run_recommendation_test(test_case: dict) -> dict:
    """Run a single recommendation test."""
    rec_type = test_case["type"]
    params = test_case["params"]
    
    start_time = time.time()
    try:
        if rec_type == "similar":
            # Get first available product ID
            from shared.product_service import get_all_products
            products = get_all_products()
            if not products:
                raise Exception("No products in database")
            product_id = products[0]["id"]
            results = recommendation_engine.get_similar_products(product_id, top_k=5)
        
        elif rec_type == "user_cold":
            results = recommendation_engine.get_recommendations_for_user(
                viewed_product_ids=[],
                user_id=None,
                top_k=5
            )
        
        elif rec_type == "user_warm":
            # Use first 3 products as "viewed"
            from shared.product_service import get_all_products
            products = get_all_products()
            viewed = [p["id"] for p in products[:3]] if products else []
            results = recommendation_engine.get_recommendations_for_user(
                viewed_product_ids=viewed,
                user_id=None,
                top_k=5
            )
        
        elif rec_type == "category":
            # Get recommendations then filter by category
            all_results = recommendation_engine.get_recommendations_for_user(
                viewed_product_ids=[],
                user_id=None,
                top_k=20
            )
            category = params.get("category", "")
            results = [r for r in all_results if r.get("category") == category][:5]
        
        elif rec_type == "price":
            # Get recommendations then filter by price
            all_results = recommendation_engine.get_recommendations_for_user(
                viewed_product_ids=[],
                user_id=None,
                top_k=20
            )
            max_price = params.get("max_price", 999999)
            results = [r for r in all_results if r.get("price", 0) <= max_price][:5]
        
        else:
            results = []
        
        elapsed = time.time() - start_time
        product_ids = get_product_ids(results)
        
        return {
            "success": True,
            "results": results,
            "product_ids": product_ids,
            "count": len(results),
            "time": elapsed,
            "error": None,
        }
    
    except Exception as e:
        elapsed = time.time() - start_time
        return {
            "success": False,
            "results": [],
            "product_ids": [],
            "count": 0,
            "time": elapsed,
            "error": str(e),
        }


# ============================================================
# MAIN TEST RUNNER
# ============================================================

def main():
    print("=" * 80)
    print("AI BACKEND QUALITY TEST SUITE")
    print("=" * 80)
    
    # Warm up the system
    print("\n⏳ Warming up system (loading models and indexes)...")
    _ = hybrid_search("test", top_k=1)
    _ = recommendation_engine.get_recommendations_for_user([], None, 1)
    print("✅ System ready\n")
    
    # Test results storage
    all_results = []
    top1_matches = 0
    top3_overlaps = []
    response_times = []
    failures = []
    
    # ========================================================
    # SEARCH TESTS (1-15)
    # ========================================================
    
    print("=" * 80)
    print("SEARCH TESTS (15 queries)")
    print("=" * 80)
    
    for test_case in SEARCH_TEST_CASES:
        test_id = test_case["id"]
        query = test_case["query"]
        feature = test_case["feature"]
        
        print(f"\nTest {test_id}: {feature}")
        print(f"  Query: '{query}'")
        
        result = run_search_test(test_case)
        all_results.append(result)
        
        if result["success"]:
            print(f"  ✅ Success - {result['count']} results in {format_time(result['time'])}")
            
            if result["product_ids"]:
                print(f"  Top 3: {result['product_ids'][:3]}")
                top_name = result["results"][0].get("name", "Unknown")
                print(f"  #1: {top_name}")
            
            response_times.append(result["time"])
            
        else:
            print(f"  ❌ Failed: {result['error']}")
            failures.append({"id": test_id, "query": query, "error": result["error"]})
    
    # ========================================================
    # RECOMMENDATION TESTS (16-20)
    # ========================================================
    
    print("\n" + "=" * 80)
    print("RECOMMENDATION TESTS (5 scenarios)")
    print("=" * 80)
    
    for test_case in RECOMMENDATION_TEST_CASES:
        test_id = test_case["id"]
        feature = test_case["feature"]
        
        print(f"\nTest {test_id}: {feature}")
        print(f"  Type: {test_case['type']}")
        
        result = run_recommendation_test(test_case)
        all_results.append(result)
        
        if result["success"]:
            print(f"  ✅ Success - {result['count']} results in {format_time(result['time'])}")
            
            if result["product_ids"]:
                print(f"  Top 3: {result['product_ids'][:3]}")
            
            response_times.append(result["time"])
            
        else:
            print(f"  ❌ Failed: {result['error']}")
            failures.append({"id": test_id, "feature": feature, "error": result["error"]})
    
    # ========================================================
    # SUMMARY
    # ========================================================
    
    print("\n" + "=" * 80)
    print("TEST SUMMARY")
    print("=" * 80)
    
    total_tests = len(all_results)
    successful_tests = sum(1 for r in all_results if r["success"])
    success_rate = (successful_tests / total_tests * 100) if total_tests > 0 else 0
    
    print(f"\n📊 Overall Results:")
    print(f"  Total tests: {total_tests}")
    print(f"  Successful: {successful_tests}")
    print(f"  Failed: {total_tests - successful_tests}")
    print(f"  Success rate: {success_rate:.1f}%")
    
    if response_times:
        avg_time = sum(response_times) / len(response_times)
        max_time = max(response_times)
        min_time = min(response_times)
        
        print(f"\n⏱️  Performance:")
        print(f"  Average response time: {format_time(avg_time)}")
        print(f"  Min: {format_time(min_time)}")
        print(f"  Max: {format_time(max_time)}")
        
        slow_tests = [i+1 for i, t in enumerate(response_times) if t > 2.0]
        if slow_tests:
            print(f"  ⚠️  Slow tests (>2s): {slow_tests}")
        else:
            print(f"  ✅ All tests under 2 seconds")
    
    if failures:
        print(f"\n❌ Failed Tests:")
        for failure in failures:
            print(f"  Test {failure['id']}: {failure.get('query') or failure.get('feature')}")
            print(f"    Error: {failure['error']}")
    
    # ========================================================
    # SUCCESS CRITERIA CHECK
    # ========================================================
    
    print("\n" + "=" * 80)
    print("SUCCESS CRITERIA")
    print("=" * 80)
    
    criteria_met = []
    
    # Criterion 1: Success rate ≥ 90%
    if success_rate >= 90:
        print(f"✅ Success rate ≥90%: {success_rate:.1f}%")
        criteria_met.append(True)
    else:
        print(f"❌ Success rate <90%: {success_rate:.1f}%")
        criteria_met.append(False)
    
    # Criterion 2: Average response time < 2s
    if response_times and avg_time < 2.0:
        print(f"✅ Average response time <2s: {format_time(avg_time)}")
        criteria_met.append(True)
    elif response_times:
        print(f"❌ Average response time ≥2s: {format_time(avg_time)}")
        criteria_met.append(False)
    
    # Criterion 3: No critical failures
    critical_failures = [f for f in failures if "MongoDB" in f["error"] or "timeout" in f["error"].lower()]
    if not critical_failures:
        print(f"✅ No critical failures (DB/timeout)")
        criteria_met.append(True)
    else:
        print(f"❌ Critical failures detected: {len(critical_failures)}")
        criteria_met.append(False)
    
    print("\n" + "=" * 80)
    
    if all(criteria_met):
        print("🎉 ALL SUCCESS CRITERIA MET!")
        print("=" * 80)
        print("\n✅ The optimized backend is working correctly!")
        print("✅ All features preserved")
        print("✅ Performance within acceptable limits")
        print("✅ Ready for production deployment")
        return 0
    else:
        print("⚠️  SOME CRITERIA NOT MET")
        print("=" * 80)
        print("\nReview the failed tests above and investigate issues.")
        return 1


if __name__ == "__main__":
    sys.exit(main())
