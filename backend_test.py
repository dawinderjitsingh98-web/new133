#!/usr/bin/env python3
"""
Regression Test Suite - Round 3
Tests backend API endpoints after frontend-only changes (textShadow removal, live value display)
"""

import requests
import json
from datetime import datetime, timedelta

# Base URL from .env
BASE_URL = "https://broadcast-overlay-2.preview.emergentagent.com/api"

def print_test(name, passed, details=""):
    status = "✅ PASS" if passed else "❌ FAIL"
    print(f"\n{status}: {name}")
    if details:
        print(f"  {details}")

def test_r1_auth():
    """R1: Auth login (admin/admin123 works; wrong password 401)"""
    print("\n" + "="*60)
    print("R1: Authentication Test")
    print("="*60)
    
    # Test valid credentials
    resp = requests.post(f"{BASE_URL}/auth/login", json={
        "username": "admin",
        "password": "admin123"
    })
    
    valid_login = resp.status_code == 200 and "token" in resp.json() and "user" in resp.json()
    print_test("Valid admin login returns token + user", valid_login, 
               f"Status: {resp.status_code}, Keys: {list(resp.json().keys())}")
    
    # Test invalid credentials
    resp_bad = requests.post(f"{BASE_URL}/auth/login", json={
        "username": "admin",
        "password": "wrongpassword"
    })
    
    invalid_login = resp_bad.status_code == 401
    print_test("Invalid password returns 401", invalid_login,
               f"Status: {resp_bad.status_code}")
    
    return valid_login and invalid_login, resp.json().get("token") if valid_login else None

def create_test_customer(admin_token):
    """Create a fresh test customer for regression tests"""
    ts = datetime.now().strftime("%Y%m%d_%H%M%S")
    username = f"testuser_r3_{ts}"
    expiry = (datetime.now() + timedelta(days=7)).isoformat()
    
    resp = requests.post(
        f"{BASE_URL}/admin/users",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "username": username,
            "password": "test123",
            "expiryDate": expiry
        }
    )
    
    if resp.status_code != 200:
        print(f"❌ Failed to create test customer: {resp.status_code} {resp.text}")
        return None, None
    
    user_id = resp.json()["user"]["id"]
    print(f"✅ Created test customer: {username} (ID: {user_id})")
    
    # Login as customer
    login_resp = requests.post(f"{BASE_URL}/auth/login", json={
        "username": username,
        "password": "test123"
    })
    
    if login_resp.status_code != 200:
        print(f"❌ Failed to login as customer: {login_resp.status_code}")
        return None, None
    
    customer_token = login_resp.json()["token"]
    return customer_token, user_id

def test_r2_kabaddi_fresh_state(token):
    """R2: Kabaddi fresh state (5 elements, showMatchName=true, no matchType)"""
    print("\n" + "="*60)
    print("R2: Fresh Kabaddi State Test")
    print("="*60)
    
    resp = requests.get(
        f"{BASE_URL}/scoreboard/kabaddi",
        headers={"Authorization": f"Bearer {token}"}
    )
    
    if resp.status_code != 200:
        print_test("GET /api/scoreboard/kabaddi", False, f"Status: {resp.status_code}")
        return False
    
    data = resp.json()
    
    # Check showMatchName
    has_show_match_name = data.get("showMatchName") == True
    print_test("showMatchName === true", has_show_match_name,
               f"Value: {data.get('showMatchName')}")
    
    # Check customOverlay.elements has exactly 5 keys
    elements = data.get("customOverlay", {}).get("elements", {})
    element_keys = set(elements.keys())
    expected_keys = {"teamAName", "teamBName", "teamAScore", "teamBScore", "matchName"}
    
    has_5_elements = element_keys == expected_keys
    print_test("customOverlay.elements has exactly 5 keys", has_5_elements,
               f"Keys: {sorted(element_keys)}")
    
    # Check NO matchType
    has_no_match_type = "matchType" not in elements
    print_test("No matchType in elements", has_no_match_type,
               f"matchType present: {'matchType' in elements}")
    
    return has_show_match_name and has_5_elements and has_no_match_type

def test_r3_football_fresh_state(token):
    """R3: Football fresh state (12 elements with italic/fontFamily/letterSpacing defaults)"""
    print("\n" + "="*60)
    print("R3: Fresh Football State Test")
    print("="*60)
    
    resp = requests.get(
        f"{BASE_URL}/scoreboard/football",
        headers={"Authorization": f"Bearer {token}"}
    )
    
    if resp.status_code != 200:
        print_test("GET /api/scoreboard/football", False, f"Status: {resp.status_code}")
        return False
    
    data = resp.json()
    elements = data.get("customOverlay", {}).get("elements", {})
    
    # Check for all 12 expected keys
    expected_keys = {
        "teamAName", "teamBName", "teamAScore", "teamBScore", "matchName",
        "tournament", "venue", "referee", "matchStatus", "timer", "period", "half"
    }
    element_keys = set(elements.keys())
    
    has_12_elements = element_keys == expected_keys
    print_test("customOverlay.elements has all 12 keys", has_12_elements,
               f"Keys: {sorted(element_keys)}")
    
    # Check each element has italic, fontFamily, letterSpacing
    all_have_extended_props = True
    for key, elem in elements.items():
        if not all(prop in elem for prop in ["italic", "fontFamily", "letterSpacing"]):
            all_have_extended_props = False
            print(f"  ⚠️  Element '{key}' missing extended props")
    
    print_test("All elements have italic/fontFamily/letterSpacing", all_have_extended_props)
    
    # Sample check: verify defaults
    sample_elem = elements.get("teamAName", {})
    has_defaults = (
        isinstance(sample_elem.get("italic"), bool) and
        isinstance(sample_elem.get("fontFamily"), str) and
        isinstance(sample_elem.get("letterSpacing"), (int, float))
    )
    print_test("Extended props have correct types", has_defaults,
               f"teamAName: italic={sample_elem.get('italic')}, fontFamily={sample_elem.get('fontFamily')}, letterSpacing={sample_elem.get('letterSpacing')}")
    
    return has_12_elements and all_have_extended_props and has_defaults

def test_r4_custom_overlay_roundtrip(token):
    """R4: Custom overlay round-trip for kabaddi (enabled=true with empty pngUrl works)"""
    print("\n" + "="*60)
    print("R4: Custom Overlay Round-trip Test")
    print("="*60)
    
    # PATCH with enabled=true and empty pngUrl
    patch_data = {
        "customOverlay": {
            "enabled": True,
            "pngUrl": "",
            "elements": {
                "teamAName": {"x": 20, "y": 50, "fontSize": 50, "color": "#ff0000", "bold": True, "italic": True, "fontFamily": "Arial", "letterSpacing": 2, "show": True},
                "teamBName": {"x": 80, "y": 50, "fontSize": 50, "color": "#00ff00", "bold": True, "italic": False, "fontFamily": "Verdana", "letterSpacing": 1, "show": True},
                "teamAScore": {"x": 35, "y": 50, "fontSize": 100, "color": "#ffff00", "bold": True, "italic": False, "fontFamily": "Inter", "letterSpacing": 0, "show": True},
                "teamBScore": {"x": 65, "y": 50, "fontSize": 100, "color": "#ffff00", "bold": True, "italic": False, "fontFamily": "Inter", "letterSpacing": 0, "show": True},
                "matchName": {"x": 50, "y": 15, "fontSize": 35, "color": "#ffffff", "bold": True, "italic": True, "fontFamily": "Georgia", "letterSpacing": 3, "show": True}
            }
        }
    }
    
    patch_resp = requests.patch(
        f"{BASE_URL}/scoreboard/kabaddi",
        headers={"Authorization": f"Bearer {token}"},
        json=patch_data
    )
    
    if patch_resp.status_code != 200:
        print_test("PATCH custom overlay", False, f"Status: {patch_resp.status_code}")
        return False
    
    print_test("PATCH custom overlay", True, "Status: 200")
    
    # GET and verify persistence
    get_resp = requests.get(
        f"{BASE_URL}/scoreboard/kabaddi",
        headers={"Authorization": f"Bearer {token}"}
    )
    
    if get_resp.status_code != 200:
        print_test("GET after PATCH", False, f"Status: {get_resp.status_code}")
        return False
    
    data = get_resp.json()
    overlay = data.get("customOverlay", {})
    
    # Verify enabled=true
    enabled_persisted = overlay.get("enabled") == True
    print_test("enabled=true persisted", enabled_persisted,
               f"Value: {overlay.get('enabled')}")
    
    # Verify pngUrl="" (empty string)
    pngurl_persisted = overlay.get("pngUrl") == ""
    print_test("pngUrl='' persisted", pngurl_persisted,
               f"Value: '{overlay.get('pngUrl')}'")
    
    # Verify element properties
    elements = overlay.get("elements", {})
    teamAName = elements.get("teamAName", {})
    
    props_match = (
        teamAName.get("x") == 20 and
        teamAName.get("italic") == True and
        teamAName.get("fontFamily") == "Arial" and
        teamAName.get("letterSpacing") == 2
    )
    print_test("Element extended props persisted", props_match,
               f"teamAName: x={teamAName.get('x')}, italic={teamAName.get('italic')}, fontFamily={teamAName.get('fontFamily')}, letterSpacing={teamAName.get('letterSpacing')}")
    
    return enabled_persisted and pngurl_persisted and props_match

def test_r5_kabaddi_delta(token):
    """R5: +1.5 delta twice → score=3"""
    print("\n" + "="*60)
    print("R5: Kabaddi +1.5 Delta Test")
    print("="*60)
    
    # Reset score first
    reset_resp = requests.post(
        f"{BASE_URL}/scoreboard/kabaddi/reset",
        headers={"Authorization": f"Bearer {token}"}
    )
    
    if reset_resp.status_code != 200:
        print_test("Reset score", False, f"Status: {reset_resp.status_code}")
        return False
    
    print_test("Reset score", True, "Status: 200")
    
    # Apply +1.5 delta twice
    for i in range(2):
        action_resp = requests.post(
            f"{BASE_URL}/scoreboard/kabaddi/action",
            headers={"Authorization": f"Bearer {token}"},
            json={"team": "A", "delta": 1.5}
        )
        
        if action_resp.status_code != 200:
            print_test(f"Apply +1.5 delta (attempt {i+1})", False, f"Status: {action_resp.status_code}")
            return False
        
        score = action_resp.json().get("teamA", {}).get("score")
        print(f"  After delta {i+1}: teamA.score = {score}")
    
    # Verify final score
    get_resp = requests.get(
        f"{BASE_URL}/scoreboard/kabaddi",
        headers={"Authorization": f"Bearer {token}"}
    )
    
    if get_resp.status_code != 200:
        print_test("GET final score", False, f"Status: {get_resp.status_code}")
        return False
    
    final_score = get_resp.json().get("teamA", {}).get("score")
    score_correct = final_score == 3.0
    
    print_test("Final score = 3.0", score_correct,
               f"teamA.score = {final_score}")
    
    return score_correct

def test_r6_public_overlay(user_id):
    """R6: Public overlay endpoint (no auth) returns state"""
    print("\n" + "="*60)
    print("R6: Public Overlay Endpoint Test")
    print("="*60)
    
    # GET without Authorization header
    resp = requests.get(f"{BASE_URL}/overlay/{user_id}/kabaddi")
    
    if resp.status_code != 200:
        print_test("GET /api/overlay/{userId}/kabaddi (no auth)", False, 
                   f"Status: {resp.status_code}")
        return False
    
    data = resp.json()
    
    # Verify it returns state data
    has_state = all(key in data for key in ["sport", "teamA", "teamB", "customOverlay"])
    print_test("Public overlay returns state", has_state,
               f"Keys present: {list(data.keys())[:10]}...")
    
    # Verify it has the data we set in previous tests
    overlay = data.get("customOverlay", {})
    has_custom_data = overlay.get("enabled") == True
    print_test("Public overlay has custom data", has_custom_data,
               f"enabled={overlay.get('enabled')}")
    
    return has_state and has_custom_data

def main():
    print("\n" + "="*70)
    print("REGRESSION TEST SUITE - ROUND 3")
    print("Backend API Tests After Frontend-Only Changes")
    print("="*70)
    
    results = {}
    
    # R1: Auth
    r1_pass, admin_token = test_r1_auth()
    results["R1_Auth"] = r1_pass
    
    if not admin_token:
        print("\n❌ CRITICAL: Cannot proceed without admin token")
        return
    
    # Create test customer
    customer_token, user_id = create_test_customer(admin_token)
    if not customer_token or not user_id:
        print("\n❌ CRITICAL: Cannot proceed without customer account")
        return
    
    # R2: Kabaddi fresh state
    results["R2_Kabaddi_Fresh"] = test_r2_kabaddi_fresh_state(customer_token)
    
    # R3: Football fresh state
    results["R3_Football_Fresh"] = test_r3_football_fresh_state(customer_token)
    
    # R4: Custom overlay round-trip
    results["R4_Custom_Overlay"] = test_r4_custom_overlay_roundtrip(customer_token)
    
    # R5: Kabaddi +1.5 delta
    results["R5_Kabaddi_Delta"] = test_r5_kabaddi_delta(customer_token)
    
    # R6: Public overlay
    results["R6_Public_Overlay"] = test_r6_public_overlay(user_id)
    
    # Summary
    print("\n" + "="*70)
    print("REGRESSION TEST SUMMARY")
    print("="*70)
    
    all_passed = True
    for test_name, passed in results.items():
        status = "✅ PASS" if passed else "❌ FAIL"
        print(f"{status}: {test_name}")
        if not passed:
            all_passed = False
    
    print("\n" + "="*70)
    if all_passed:
        print("✅ ALL REGRESSION TESTS PASSED")
    else:
        print("❌ SOME REGRESSION TESTS FAILED")
    print("="*70)
    
    return all_passed

if __name__ == "__main__":
    main()
