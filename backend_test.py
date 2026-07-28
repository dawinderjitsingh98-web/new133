#!/usr/bin/env python3
"""
Backend test suite for Nirbaan TV Scoreboard - Bug Fix Round 2
Tests the latest fix: custom overlay activates on 'enabled' alone (no pngUrl required)
"""
import requests
import json
import time
from datetime import datetime, timedelta

# Base URL from .env
BASE_URL = "https://broadcast-overlay-2.preview.emergentagent.com"
API_BASE = f"{BASE_URL}/api"

def print_test(name, passed, details=""):
    status = "✅ PASS" if passed else "❌ FAIL"
    print(f"\n{status}: {name}")
    if details:
        print(f"  {details}")

def create_test_user():
    """Create a fresh test customer account"""
    # Login as admin
    admin_resp = requests.post(f"{API_BASE}/auth/login", json={
        "username": "admin",
        "password": "admin123"
    })
    if admin_resp.status_code != 200:
        print(f"❌ Admin login failed: {admin_resp.status_code} {admin_resp.text}")
        return None, None
    
    admin_token = admin_resp.json()["token"]
    
    # Create customer
    ts = datetime.now().strftime("%Y%m%d_%H%M%S")
    username = f"testuser_display_{ts}"
    expiry = (datetime.now() + timedelta(days=7)).isoformat()
    
    create_resp = requests.post(
        f"{API_BASE}/admin/users",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "username": username,
            "password": "test123",
            "expiryDate": expiry
        }
    )
    
    if create_resp.status_code != 200:
        print(f"❌ Customer creation failed: {create_resp.status_code} {create_resp.text}")
        return None, None
    
    customer_id = create_resp.json()["user"]["id"]
    
    # Login as customer
    login_resp = requests.post(f"{API_BASE}/auth/login", json={
        "username": username,
        "password": "test123"
    })
    
    if login_resp.status_code != 200:
        print(f"❌ Customer login failed: {login_resp.status_code} {login_resp.text}")
        return None, None
    
    customer_token = login_resp.json()["token"]
    print(f"✅ Created test customer: {username} (ID: {customer_id})")
    
    return customer_token, customer_id


def test_t1_fresh_football_state(token):
    """T1: Fresh FOOTBALL state has all 12 elements with extended props"""
    print("\n" + "="*80)
    print("TEST T1: Fresh FOOTBALL state - 12 elements with extended props")
    print("="*80)
    
    resp = requests.get(
        f"{API_BASE}/scoreboard/football",
        headers={"Authorization": f"Bearer {token}"}
    )
    
    if resp.status_code != 200:
        print_test("T1", False, f"GET failed: {resp.status_code}")
        return False
    
    data = resp.json()
    elements = data.get("customOverlay", {}).get("elements", {})
    
    # Expected 12 keys for football
    expected_keys = [
        "teamAName", "teamBName", "teamAScore", "teamBScore", "matchName",
        "tournament", "venue", "referee", "matchStatus", "timer", "period", "half"
    ]
    
    actual_keys = set(elements.keys())
    expected_set = set(expected_keys)
    
    # Check all 12 keys present
    missing = expected_set - actual_keys
    extra = actual_keys - expected_set
    
    if missing:
        print_test("T1", False, f"Missing keys: {missing}")
        return False
    
    if "matchType" in actual_keys:
        print_test("T1", False, "matchType key should NOT be present")
        return False
    
    # Check extended style props on all elements
    required_props = ["x", "y", "fontSize", "color", "bold", "italic", "fontFamily", "letterSpacing", "show"]
    
    for key in expected_keys:
        elem = elements[key]
        for prop in required_props:
            if prop not in elem:
                print_test("T1", False, f"Element '{key}' missing prop '{prop}'")
                return False
        
        # Validate types
        if not isinstance(elem["italic"], bool):
            print_test("T1", False, f"Element '{key}' italic should be bool, got {type(elem['italic'])}")
            return False
        
        if not isinstance(elem["fontFamily"], str):
            print_test("T1", False, f"Element '{key}' fontFamily should be str, got {type(elem['fontFamily'])}")
            return False
        
        if not isinstance(elem["letterSpacing"], (int, float)):
            print_test("T1", False, f"Element '{key}' letterSpacing should be number, got {type(elem['letterSpacing'])}")
            return False
    
    print_test("T1", True, f"All 12 elements present with extended props. Sample: {list(elements.keys())[:5]}...")
    return True


def test_t2_fresh_kabaddi_state(token):
    """T2: Fresh KABADDI state has exactly 5 elements, showMatchName=true"""
    print("\n" + "="*80)
    print("TEST T2: Fresh KABADDI state - 5 elements only")
    print("="*80)
    
    resp = requests.get(
        f"{API_BASE}/scoreboard/kabaddi",
        headers={"Authorization": f"Bearer {token}"}
    )
    
    if resp.status_code != 200:
        print_test("T2", False, f"GET failed: {resp.status_code}")
        return False
    
    data = resp.json()
    elements = data.get("customOverlay", {}).get("elements", {})
    show_match_name = data.get("showMatchName")
    
    # Expected 5 keys for kabaddi
    expected_keys = {"teamAName", "teamBName", "teamAScore", "teamBScore", "matchName"}
    
    # Should NOT have these
    forbidden_keys = {"tournament", "venue", "referee", "matchStatus", "timer", "period", "half", "matchType"}
    
    actual_keys = set(elements.keys())
    
    if actual_keys != expected_keys:
        print_test("T2", False, f"Expected exactly {expected_keys}, got {actual_keys}")
        return False
    
    has_forbidden = actual_keys & forbidden_keys
    if has_forbidden:
        print_test("T2", False, f"Should NOT contain: {has_forbidden}")
        return False
    
    if show_match_name != True:
        print_test("T2", False, f"showMatchName should be true, got {show_match_name}")
        return False
    
    print_test("T2", True, f"Exactly 5 elements: {actual_keys}, showMatchName=true")
    return True


def test_t3_custom_overlay_without_png(token, user_id):
    """T3: Custom overlay enabled WITHOUT pngUrl - public endpoint returns enabled=true"""
    print("\n" + "="*80)
    print("TEST T3: Custom overlay enable WITHOUT PNG")
    print("="*80)
    
    # PATCH with enabled=true but empty pngUrl
    patch_data = {
        "customOverlay": {
            "enabled": True,
            "pngUrl": "",
            "elements": {
                "teamAName": {"x": 20, "y": 50, "fontSize": 40, "color": "#ff0000", "bold": True, "italic": False, "fontFamily": "Inter", "letterSpacing": 0, "show": True},
                "teamBName": {"x": 80, "y": 50, "fontSize": 40, "color": "#00ff00", "bold": True, "italic": False, "fontFamily": "Inter", "letterSpacing": 0, "show": True},
                "teamAScore": {"x": 35, "y": 50, "fontSize": 80, "color": "#ffff00", "bold": True, "italic": False, "fontFamily": "Inter", "letterSpacing": 0, "show": True},
                "teamBScore": {"x": 65, "y": 50, "fontSize": 80, "color": "#ffff00", "bold": True, "italic": False, "fontFamily": "Inter", "letterSpacing": 0, "show": True},
                "matchName": {"x": 50, "y": 15, "fontSize": 30, "color": "#ffffff", "bold": True, "italic": False, "fontFamily": "Inter", "letterSpacing": 0, "show": True}
            }
        }
    }
    
    patch_resp = requests.patch(
        f"{API_BASE}/scoreboard/kabaddi",
        headers={"Authorization": f"Bearer {token}"},
        json=patch_data
    )
    
    if patch_resp.status_code != 200:
        print_test("T3", False, f"PATCH failed: {patch_resp.status_code}")
        return False
    
    # GET public overlay endpoint (NO auth)
    public_resp = requests.get(f"{API_BASE}/overlay/{user_id}/kabaddi")
    
    if public_resp.status_code != 200:
        print_test("T3", False, f"Public GET failed: {public_resp.status_code}")
        return False
    
    public_data = public_resp.json()
    overlay = public_data.get("customOverlay", {})
    
    if overlay.get("enabled") != True:
        print_test("T3", False, f"enabled should be true, got {overlay.get('enabled')}")
        return False
    
    if overlay.get("pngUrl") != "":
        print_test("T3", False, f"pngUrl should be empty string, got {overlay.get('pngUrl')}")
        return False
    
    # Verify element props round-trip
    if overlay.get("elements", {}).get("teamAName", {}).get("color") != "#ff0000":
        print_test("T3", False, "Element props did not round-trip correctly")
        return False
    
    print_test("T3", True, "Custom overlay enabled=true with empty pngUrl, public endpoint returns correctly")
    return True


def test_t4_full_customization_football(token):
    """T4: Full customization round-trip for football with all 12 elements"""
    print("\n" + "="*80)
    print("TEST T4: Full customization round-trip for FOOTBALL")
    print("="*80)
    
    # Create full customOverlay with all 12 elements and extended props
    custom_elements = {
        "teamAName": {"x": 10, "y": 40, "fontSize": 50, "color": "#ff0000", "bold": True, "italic": True, "fontFamily": "Impact", "letterSpacing": 3, "show": True},
        "teamBName": {"x": 90, "y": 40, "fontSize": 50, "color": "#0000ff", "bold": True, "italic": False, "fontFamily": "Impact", "letterSpacing": 3, "show": True},
        "teamAScore": {"x": 30, "y": 50, "fontSize": 100, "color": "#ffff00", "bold": True, "italic": False, "fontFamily": "Impact", "letterSpacing": 2, "show": True},
        "teamBScore": {"x": 70, "y": 50, "fontSize": 100, "color": "#ffff00", "bold": True, "italic": False, "fontFamily": "Impact", "letterSpacing": 2, "show": True},
        "matchName": {"x": 50, "y": 10, "fontSize": 35, "color": "#ffffff", "bold": True, "italic": True, "fontFamily": "Impact", "letterSpacing": 5, "show": True},
        "tournament": {"x": 50, "y": 5, "fontSize": 24, "color": "#93c5fd", "bold": False, "italic": True, "fontFamily": "Impact", "letterSpacing": 4, "show": True},
        "venue": {"x": 50, "y": 90, "fontSize": 22, "color": "#e2e8f0", "bold": False, "italic": False, "fontFamily": "Impact", "letterSpacing": 1, "show": True},
        "referee": {"x": 85, "y": 85, "fontSize": 20, "color": "#e2e8f0", "bold": False, "italic": True, "fontFamily": "Impact", "letterSpacing": 2, "show": True},
        "matchStatus": {"x": 50, "y": 20, "fontSize": 26, "color": "#22d3ee", "bold": True, "italic": False, "fontFamily": "Impact", "letterSpacing": 3, "show": True},
        "timer": {"x": 50, "y": 15, "fontSize": 45, "color": "#ffffff", "bold": True, "italic": False, "fontFamily": "Impact", "letterSpacing": 1, "show": True},
        "period": {"x": 40, "y": 25, "fontSize": 22, "color": "#94a3b8", "bold": False, "italic": True, "fontFamily": "Impact", "letterSpacing": 2, "show": True},
        "half": {"x": 60, "y": 25, "fontSize": 22, "color": "#94a3b8", "bold": False, "italic": True, "fontFamily": "Impact", "letterSpacing": 2, "show": True}
    }
    
    patch_data = {
        "customOverlay": {
            "enabled": True,
            "pngUrl": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
            "elements": custom_elements
        }
    }
    
    patch_resp = requests.patch(
        f"{API_BASE}/scoreboard/football",
        headers={"Authorization": f"Bearer {token}"},
        json=patch_data
    )
    
    if patch_resp.status_code != 200:
        print_test("T4", False, f"PATCH failed: {patch_resp.status_code}")
        return False
    
    # GET back and verify
    get_resp = requests.get(
        f"{API_BASE}/scoreboard/football",
        headers={"Authorization": f"Bearer {token}"}
    )
    
    if get_resp.status_code != 200:
        print_test("T4", False, f"GET failed: {get_resp.status_code}")
        return False
    
    data = get_resp.json()
    overlay = data.get("customOverlay", {})
    elements = overlay.get("elements", {})
    
    # Verify all 12 elements
    if len(elements) != 12:
        print_test("T4", False, f"Expected 12 elements, got {len(elements)}")
        return False
    
    # Spot check a few elements with extended props
    checks = [
        ("teamAName", "italic", True),
        ("teamAName", "fontFamily", "Impact"),
        ("teamAName", "letterSpacing", 3),
        ("tournament", "italic", True),
        ("tournament", "letterSpacing", 4),
        ("period", "italic", True),
        ("half", "fontFamily", "Impact")
    ]
    
    for elem_key, prop, expected_val in checks:
        actual_val = elements.get(elem_key, {}).get(prop)
        if actual_val != expected_val:
            print_test("T4", False, f"Element '{elem_key}' prop '{prop}' expected {expected_val}, got {actual_val}")
            return False
    
    # Verify pngUrl persisted
    if not overlay.get("pngUrl", "").startswith("data:image/png;base64"):
        print_test("T4", False, "pngUrl did not persist correctly")
        return False
    
    print_test("T4", True, "All 12 elements with extended props round-tripped successfully")
    return True


def test_t5_visibility_regression(token, user_id):
    """T5: PATCH visible=false, public endpoint still returns data"""
    print("\n" + "="*80)
    print("TEST T5: Visibility regression - visible=false still returns data")
    print("="*80)
    
    # PATCH visible to false
    patch_resp = requests.patch(
        f"{API_BASE}/scoreboard/kabaddi",
        headers={"Authorization": f"Bearer {token}"},
        json={"visible": False}
    )
    
    if patch_resp.status_code != 200:
        print_test("T5", False, f"PATCH failed: {patch_resp.status_code}")
        return False
    
    # GET public overlay - should still return data
    public_resp = requests.get(f"{API_BASE}/overlay/{user_id}/kabaddi")
    
    if public_resp.status_code != 200:
        print_test("T5", False, f"Public GET failed: {public_resp.status_code}")
        return False
    
    data = public_resp.json()
    
    if data.get("visible") != False:
        print_test("T5", False, f"visible should be false, got {data.get('visible')}")
        return False
    
    # Should still have all the data
    if "customOverlay" not in data:
        print_test("T5", False, "customOverlay missing from response")
        return False
    
    print_test("T5", True, "Public endpoint returns data even when visible=false")
    return True


def test_t6_public_endpoint_no_auth(user_id):
    """T6: Public overlay endpoint works without Authorization header"""
    print("\n" + "="*80)
    print("TEST T6: Public overlay endpoint - no auth required")
    print("="*80)
    
    # GET without Authorization header
    resp = requests.get(f"{API_BASE}/overlay/{user_id}/football")
    
    if resp.status_code != 200:
        print_test("T6", False, f"GET failed: {resp.status_code}")
        return False
    
    data = resp.json()
    
    # Should have basic structure
    if "sport" not in data or "customOverlay" not in data:
        print_test("T6", False, "Response missing expected fields")
        return False
    
    print_test("T6", True, "Public endpoint accessible without auth")
    return True


def main():
    print("="*80)
    print("NIRBAAN TV SCOREBOARD - BACKEND TEST SUITE")
    print("Bug Fix Round 2: Custom overlay activates on 'enabled' alone")
    print("="*80)
    
    # Create test user
    token, user_id = create_test_user()
    if not token or not user_id:
        print("\n❌ FATAL: Could not create test user")
        return
    
    # Run all tests
    results = {}
    
    results["T1"] = test_t1_fresh_football_state(token)
    results["T2"] = test_t2_fresh_kabaddi_state(token)
    results["T3"] = test_t3_custom_overlay_without_png(token, user_id)
    results["T4"] = test_t4_full_customization_football(token)
    results["T5"] = test_t5_visibility_regression(token, user_id)
    results["T6"] = test_t6_public_endpoint_no_auth(user_id)
    
    # Summary
    print("\n" + "="*80)
    print("TEST SUMMARY")
    print("="*80)
    
    passed = sum(1 for v in results.values() if v)
    total = len(results)
    
    for test_name, result in results.items():
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{status}: {test_name}")
    
    print(f"\nTotal: {passed}/{total} tests passed")
    
    if passed == total:
        print("\n🎉 ALL TESTS PASSED!")
        return 0
    else:
        print(f"\n⚠️  {total - passed} test(s) failed")
        return 1


if __name__ == "__main__":
    exit(main())
