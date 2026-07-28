#!/usr/bin/env python3
"""
Nirbaan TV Scoreboard - Kabaddi Backend Tests
Tests the 6 scenarios specified by main agent in test_result.md
"""

import requests
import json
import sys
from datetime import datetime, timedelta
import jwt

# Base URL from .env: NEXT_PUBLIC_BASE_URL
BASE_URL = "https://broadcast-overlay-2.preview.emergentagent.com"
API_BASE = f"{BASE_URL}/api"

# Test results tracking
test_results = []

def log_test(test_num, test_name, passed, details):
    """Log test result"""
    status = "✅ PASS" if passed else "❌ FAIL"
    result = {
        "test": f"Test {test_num}: {test_name}",
        "status": status,
        "passed": passed,
        "details": details
    }
    test_results.append(result)
    print(f"\n{'='*80}")
    print(f"{status} - Test {test_num}: {test_name}")
    print(f"{'='*80}")
    print(details)
    return passed

def setup_test_customer():
    """Create a new test customer and return auth token"""
    print("\n" + "="*80)
    print("SETUP: Creating new test customer")
    print("="*80)
    
    # 1. Login as super admin
    print("\n1. Logging in as super admin...")
    resp = requests.post(f"{API_BASE}/auth/login", json={
        "username": "admin",
        "password": "admin123"
    })
    
    if resp.status_code != 200:
        print(f"❌ Failed to login as admin: {resp.status_code} - {resp.text}")
        return None, None
    
    admin_token = resp.json()["token"]
    print(f"✅ Admin login successful")
    
    # 2. Create new customer
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    username = f"testuser_{timestamp}"
    password = "test123"
    expiry = (datetime.now() + timedelta(days=30)).isoformat()
    
    print(f"\n2. Creating customer: {username}")
    resp = requests.post(
        f"{API_BASE}/admin/users",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "username": username,
            "password": password,
            "expiryDate": expiry
        }
    )
    
    if resp.status_code != 200:
        print(f"❌ Failed to create customer: {resp.status_code} - {resp.text}")
        return None, None
    
    user_data = resp.json()["user"]
    user_id = user_data["id"]
    print(f"✅ Customer created: {username} (ID: {user_id})")
    
    # 3. Login as new customer
    print(f"\n3. Logging in as customer: {username}")
    resp = requests.post(f"{API_BASE}/auth/login", json={
        "username": username,
        "password": password
    })
    
    if resp.status_code != 200:
        print(f"❌ Failed to login as customer: {resp.status_code} - {resp.text}")
        return None, None
    
    customer_token = resp.json()["token"]
    print(f"✅ Customer login successful")
    print(f"✅ Setup complete - Token: {customer_token[:20]}...")
    
    return customer_token, user_id


def test_1_fresh_kabaddi_state(token):
    """Test 1: Fresh Kabaddi state has correct structure"""
    details = []
    
    print("\nFetching fresh Kabaddi state...")
    resp = requests.get(
        f"{API_BASE}/scoreboard/kabaddi",
        headers={"Authorization": f"Bearer {token}"}
    )
    
    details.append(f"Request: GET {API_BASE}/scoreboard/kabaddi")
    details.append(f"Response Status: {resp.status_code}")
    
    if resp.status_code != 200:
        details.append(f"Response Body: {resp.text}")
        return log_test(1, "Fresh Kabaddi State Structure", False, "\n".join(details))
    
    data = resp.json()
    details.append(f"Response Body: {json.dumps(data, indent=2)}")
    
    # Check showMatchName
    if "showMatchName" not in data:
        details.append("❌ Missing 'showMatchName' field")
        return log_test(1, "Fresh Kabaddi State Structure", False, "\n".join(details))
    
    if data["showMatchName"] != True:
        details.append(f"❌ showMatchName is {data['showMatchName']}, expected True")
        return log_test(1, "Fresh Kabaddi State Structure", False, "\n".join(details))
    
    details.append("✅ showMatchName === true")
    
    # Check customOverlay.elements keys
    if "customOverlay" not in data or "elements" not in data["customOverlay"]:
        details.append("❌ Missing customOverlay.elements")
        return log_test(1, "Fresh Kabaddi State Structure", False, "\n".join(details))
    
    elements = data["customOverlay"]["elements"]
    expected_keys = {"teamAName", "teamBName", "teamAScore", "teamBScore", "matchName"}
    actual_keys = set(elements.keys())
    
    details.append(f"Expected keys: {expected_keys}")
    details.append(f"Actual keys: {actual_keys}")
    
    if actual_keys != expected_keys:
        details.append(f"❌ Keys mismatch!")
        if "matchType" in actual_keys:
            details.append("❌ CRITICAL: 'matchType' key found (should be removed)")
        return log_test(1, "Fresh Kabaddi State Structure", False, "\n".join(details))
    
    if "matchType" in actual_keys:
        details.append("❌ CRITICAL: 'matchType' key found (should be removed)")
        return log_test(1, "Fresh Kabaddi State Structure", False, "\n".join(details))
    
    details.append("✅ customOverlay.elements has exactly the correct 5 keys")
    details.append("✅ NO 'matchType' key present")
    
    # Check basic structure
    if data.get("teamA", {}).get("score") != 0:
        details.append(f"⚠️  teamA.score is {data.get('teamA', {}).get('score')}, expected 0")
    if data.get("teamB", {}).get("score") != 0:
        details.append(f"⚠️  teamB.score is {data.get('teamB', {}).get('score')}, expected 0")
    if data.get("matchName") != "Match 1":
        details.append(f"⚠️  matchName is '{data.get('matchName')}', expected 'Match 1'")
    
    return log_test(1, "Fresh Kabaddi State Structure", True, "\n".join(details))


def test_2_show_match_name_persistence(token):
    """Test 2: showMatchName boolean persists via PATCH"""
    details = []
    
    # Set to false
    print("\nPATCH showMatchName to false...")
    resp = requests.patch(
        f"{API_BASE}/scoreboard/kabaddi",
        headers={"Authorization": f"Bearer {token}"},
        json={"showMatchName": False}
    )
    
    details.append(f"Request 1: PATCH {API_BASE}/scoreboard/kabaddi")
    details.append(f"Body: {{'showMatchName': False}}")
    details.append(f"Response Status: {resp.status_code}")
    
    if resp.status_code != 200:
        details.append(f"Response Body: {resp.text}")
        return log_test(2, "showMatchName Persistence", False, "\n".join(details))
    
    data = resp.json()
    if data.get("showMatchName") != False:
        details.append(f"❌ After PATCH false, showMatchName is {data.get('showMatchName')}")
        return log_test(2, "showMatchName Persistence", False, "\n".join(details))
    
    details.append("✅ PATCH response: showMatchName === false")
    
    # GET to verify
    print("GET to verify false...")
    resp = requests.get(
        f"{API_BASE}/scoreboard/kabaddi",
        headers={"Authorization": f"Bearer {token}"}
    )
    
    details.append(f"\nRequest 2: GET {API_BASE}/scoreboard/kabaddi")
    details.append(f"Response Status: {resp.status_code}")
    
    if resp.status_code != 200:
        details.append(f"Response Body: {resp.text}")
        return log_test(2, "showMatchName Persistence", False, "\n".join(details))
    
    data = resp.json()
    if data.get("showMatchName") != False:
        details.append(f"❌ GET after PATCH false: showMatchName is {data.get('showMatchName')}")
        return log_test(2, "showMatchName Persistence", False, "\n".join(details))
    
    details.append("✅ GET confirms: showMatchName === false")
    
    # Set to true
    print("PATCH showMatchName to true...")
    resp = requests.patch(
        f"{API_BASE}/scoreboard/kabaddi",
        headers={"Authorization": f"Bearer {token}"},
        json={"showMatchName": True}
    )
    
    details.append(f"\nRequest 3: PATCH {API_BASE}/scoreboard/kabaddi")
    details.append(f"Body: {{'showMatchName': True}}")
    details.append(f"Response Status: {resp.status_code}")
    
    if resp.status_code != 200:
        details.append(f"Response Body: {resp.text}")
        return log_test(2, "showMatchName Persistence", False, "\n".join(details))
    
    data = resp.json()
    if data.get("showMatchName") != True:
        details.append(f"❌ After PATCH true, showMatchName is {data.get('showMatchName')}")
        return log_test(2, "showMatchName Persistence", False, "\n".join(details))
    
    details.append("✅ PATCH response: showMatchName === true")
    
    # GET to verify
    print("GET to verify true...")
    resp = requests.get(
        f"{API_BASE}/scoreboard/kabaddi",
        headers={"Authorization": f"Bearer {token}"}
    )
    
    details.append(f"\nRequest 4: GET {API_BASE}/scoreboard/kabaddi")
    details.append(f"Response Status: {resp.status_code}")
    
    if resp.status_code != 200:
        details.append(f"Response Body: {resp.text}")
        return log_test(2, "showMatchName Persistence", False, "\n".join(details))
    
    data = resp.json()
    if data.get("showMatchName") != True:
        details.append(f"❌ GET after PATCH true: showMatchName is {data.get('showMatchName')}")
        return log_test(2, "showMatchName Persistence", False, "\n".join(details))
    
    details.append("✅ GET confirms: showMatchName === true")
    details.append("✅ showMatchName toggles correctly and persists")
    
    return log_test(2, "showMatchName Persistence", True, "\n".join(details))


def test_3_custom_overlay_extended_props(token):
    """Test 3: customOverlay with extended text style props persists"""
    details = []
    
    overlay_data = {
        "customOverlay": {
            "enabled": True,
            "pngUrl": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
            "elements": {
                "teamAName": {
                    "x": 20, "y": 50, "fontSize": 60, "color": "#00ff00",
                    "bold": True, "italic": True, "fontFamily": "Impact", "letterSpacing": 3, "show": True
                },
                "teamBName": {
                    "x": 80, "y": 50, "fontSize": 60, "color": "#ff0000",
                    "bold": False, "italic": False, "fontFamily": "Georgia", "letterSpacing": 0, "show": True
                },
                "teamAScore": {
                    "x": 35, "y": 55, "fontSize": 100, "color": "#ffff00",
                    "bold": True, "italic": False, "fontFamily": "Arial", "letterSpacing": 0, "show": True
                },
                "teamBScore": {
                    "x": 65, "y": 55, "fontSize": 100, "color": "#ffffff",
                    "bold": True, "italic": False, "fontFamily": "Arial", "letterSpacing": 0, "show": True
                },
                "matchName": {
                    "x": 50, "y": 10, "fontSize": 40, "color": "#ffffff",
                    "bold": True, "italic": False, "fontFamily": "Inter", "letterSpacing": 1, "show": False
                }
            }
        }
    }
    
    print("\nPATCH customOverlay with extended props...")
    resp = requests.patch(
        f"{API_BASE}/scoreboard/kabaddi",
        headers={"Authorization": f"Bearer {token}"},
        json=overlay_data
    )
    
    details.append(f"Request: PATCH {API_BASE}/scoreboard/kabaddi")
    details.append(f"Body: {json.dumps(overlay_data, indent=2)}")
    details.append(f"Response Status: {resp.status_code}")
    
    if resp.status_code != 200:
        details.append(f"Response Body: {resp.text}")
        return log_test(3, "Custom Overlay Extended Props Persistence", False, "\n".join(details))
    
    # GET to verify
    print("GET to verify persistence...")
    resp = requests.get(
        f"{API_BASE}/scoreboard/kabaddi",
        headers={"Authorization": f"Bearer {token}"}
    )
    
    details.append(f"\nRequest: GET {API_BASE}/scoreboard/kabaddi")
    details.append(f"Response Status: {resp.status_code}")
    
    if resp.status_code != 200:
        details.append(f"Response Body: {resp.text}")
        return log_test(3, "Custom Overlay Extended Props Persistence", False, "\n".join(details))
    
    data = resp.json()
    
    # Verify customOverlay.enabled
    if data.get("customOverlay", {}).get("enabled") != True:
        details.append(f"❌ customOverlay.enabled is {data.get('customOverlay', {}).get('enabled')}, expected True")
        return log_test(3, "Custom Overlay Extended Props Persistence", False, "\n".join(details))
    
    details.append("✅ customOverlay.enabled === true")
    
    # Verify pngUrl
    png_url = data.get("customOverlay", {}).get("pngUrl", "")
    if not png_url.startswith("data:image/png;base64,"):
        details.append(f"❌ pngUrl doesn't start with 'data:image/png;base64,': {png_url[:50]}")
        return log_test(3, "Custom Overlay Extended Props Persistence", False, "\n".join(details))
    
    details.append("✅ pngUrl persisted (base64 data URL)")
    
    # Verify all elements and their extended props
    elements = data.get("customOverlay", {}).get("elements", {})
    expected_elements = overlay_data["customOverlay"]["elements"]
    
    all_match = True
    for elem_name, expected_props in expected_elements.items():
        if elem_name not in elements:
            details.append(f"❌ Missing element: {elem_name}")
            all_match = False
            continue
        
        actual_props = elements[elem_name]
        mismatches = []
        
        for prop, expected_val in expected_props.items():
            actual_val = actual_props.get(prop)
            if actual_val != expected_val:
                mismatches.append(f"  {prop}: expected {expected_val}, got {actual_val}")
        
        if mismatches:
            details.append(f"❌ Element '{elem_name}' has mismatches:")
            details.extend(mismatches)
            all_match = False
        else:
            details.append(f"✅ Element '{elem_name}' - all props match (including italic, fontFamily, letterSpacing)")
    
    if not all_match:
        return log_test(3, "Custom Overlay Extended Props Persistence", False, "\n".join(details))
    
    details.append("\n✅ All elements persisted with correct extended properties")
    return log_test(3, "Custom Overlay Extended Props Persistence", True, "\n".join(details))


def test_4_public_overlay_endpoint(token, user_id):
    """Test 4: Public overlay endpoint returns persisted data"""
    details = []
    
    print(f"\nGET public overlay endpoint (no auth)...")
    print(f"User ID: {user_id}")
    
    resp = requests.get(f"{API_BASE}/overlay/{user_id}/kabaddi")
    
    details.append(f"Request: GET {API_BASE}/overlay/{user_id}/kabaddi")
    details.append(f"Headers: NO Authorization header (public endpoint)")
    details.append(f"Response Status: {resp.status_code}")
    
    if resp.status_code != 200:
        details.append(f"Response Body: {resp.text}")
        return log_test(4, "Public Overlay Endpoint", False, "\n".join(details))
    
    data = resp.json()
    
    # Verify showMatchName
    if "showMatchName" not in data:
        details.append("❌ Missing 'showMatchName' field")
        return log_test(4, "Public Overlay Endpoint", False, "\n".join(details))
    
    details.append(f"✅ showMatchName present: {data['showMatchName']}")
    
    # Verify customOverlay structure
    if "customOverlay" not in data:
        details.append("❌ Missing 'customOverlay' field")
        return log_test(4, "Public Overlay Endpoint", False, "\n".join(details))
    
    overlay = data["customOverlay"]
    
    if overlay.get("enabled") != True:
        details.append(f"⚠️  customOverlay.enabled is {overlay.get('enabled')}, expected True from Test 3")
    else:
        details.append("✅ customOverlay.enabled === true")
    
    if not overlay.get("pngUrl", "").startswith("data:image/png;base64,"):
        details.append(f"⚠️  pngUrl not persisted correctly")
    else:
        details.append("✅ pngUrl persisted")
    
    # Check elements have extended props
    elements = overlay.get("elements", {})
    if "teamAName" in elements:
        team_a = elements["teamAName"]
        has_extended = all(k in team_a for k in ["italic", "fontFamily", "letterSpacing"])
        if has_extended:
            details.append(f"✅ Elements have extended props (italic, fontFamily, letterSpacing)")
            details.append(f"   teamAName sample: italic={team_a.get('italic')}, fontFamily={team_a.get('fontFamily')}, letterSpacing={team_a.get('letterSpacing')}")
        else:
            details.append(f"❌ Elements missing extended props")
            return log_test(4, "Public Overlay Endpoint", False, "\n".join(details))
    
    details.append("\n✅ Public endpoint returns persisted customOverlay and showMatchName")
    return log_test(4, "Public Overlay Endpoint", True, "\n".join(details))


def test_5_kabaddi_delta_regression(token):
    """Test 5: Kabaddi +1.5 score button works correctly (regression)"""
    details = []
    
    # Reset score first
    print("\nResetting scores...")
    resp = requests.post(
        f"{API_BASE}/scoreboard/kabaddi/reset",
        headers={"Authorization": f"Bearer {token}"},
        json={}
    )
    
    if resp.status_code != 200:
        details.append(f"⚠️  Reset failed: {resp.status_code}")
    else:
        details.append("✅ Scores reset")
    
    # First +1.5
    print("POST action: team A, delta 1.5 (first time)...")
    resp = requests.post(
        f"{API_BASE}/scoreboard/kabaddi/action",
        headers={"Authorization": f"Bearer {token}"},
        json={"team": "A", "delta": 1.5}
    )
    
    details.append(f"Request 1: POST {API_BASE}/scoreboard/kabaddi/action")
    details.append(f"Body: {{'team': 'A', 'delta': 1.5}}")
    details.append(f"Response Status: {resp.status_code}")
    
    if resp.status_code != 200:
        details.append(f"Response Body: {resp.text}")
        return log_test(5, "Kabaddi +1.5 Delta Regression", False, "\n".join(details))
    
    data = resp.json()
    score_after_first = data.get("teamA", {}).get("score")
    details.append(f"Team A score after first +1.5: {score_after_first}")
    
    if score_after_first != 1.5:
        details.append(f"❌ Expected 1.5, got {score_after_first}")
        return log_test(5, "Kabaddi +1.5 Delta Regression", False, "\n".join(details))
    
    details.append("✅ First +1.5 applied correctly")
    
    # Second +1.5
    print("POST action: team A, delta 1.5 (second time)...")
    resp = requests.post(
        f"{API_BASE}/scoreboard/kabaddi/action",
        headers={"Authorization": f"Bearer {token}"},
        json={"team": "A", "delta": 1.5}
    )
    
    details.append(f"\nRequest 2: POST {API_BASE}/scoreboard/kabaddi/action")
    details.append(f"Body: {{'team': 'A', 'delta': 1.5}}")
    details.append(f"Response Status: {resp.status_code}")
    
    if resp.status_code != 200:
        details.append(f"Response Body: {resp.text}")
        return log_test(5, "Kabaddi +1.5 Delta Regression", False, "\n".join(details))
    
    data = resp.json()
    score_after_second = data.get("teamA", {}).get("score")
    details.append(f"Team A score after second +1.5: {score_after_second}")
    
    if score_after_second != 3.0:
        details.append(f"❌ Expected 3.0, got {score_after_second}")
        return log_test(5, "Kabaddi +1.5 Delta Regression", False, "\n".join(details))
    
    details.append("✅ Second +1.5 applied correctly")
    details.append("✅ Total score is 3.0 (1.5 + 1.5)")
    
    return log_test(5, "Kabaddi +1.5 Delta Regression", True, "\n".join(details))


def test_6_non_kabaddi_regression(token):
    """Test 6: Non-Kabaddi sports (basketball) still persist tournament/venue/referee"""
    details = []
    
    patch_data = {
        "tournament": "NBA Finals",
        "venue": "MSG",
        "referee": "Doe"
    }
    
    print("\nPATCH basketball with tournament/venue/referee...")
    resp = requests.patch(
        f"{API_BASE}/scoreboard/basketball",
        headers={"Authorization": f"Bearer {token}"},
        json=patch_data
    )
    
    details.append(f"Request: PATCH {API_BASE}/scoreboard/basketball")
    details.append(f"Body: {json.dumps(patch_data, indent=2)}")
    details.append(f"Response Status: {resp.status_code}")
    
    if resp.status_code != 200:
        details.append(f"Response Body: {resp.text}")
        return log_test(6, "Non-Kabaddi Regression (Basketball)", False, "\n".join(details))
    
    # GET to verify
    print("GET basketball to verify...")
    resp = requests.get(
        f"{API_BASE}/scoreboard/basketball",
        headers={"Authorization": f"Bearer {token}"}
    )
    
    details.append(f"\nRequest: GET {API_BASE}/scoreboard/basketball")
    details.append(f"Response Status: {resp.status_code}")
    
    if resp.status_code != 200:
        details.append(f"Response Body: {resp.text}")
        return log_test(6, "Non-Kabaddi Regression (Basketball)", False, "\n".join(details))
    
    data = resp.json()
    
    # Verify fields
    all_match = True
    for field, expected_val in patch_data.items():
        actual_val = data.get(field)
        if actual_val != expected_val:
            details.append(f"❌ {field}: expected '{expected_val}', got '{actual_val}'")
            all_match = False
        else:
            details.append(f"✅ {field} === '{expected_val}'")
    
    if not all_match:
        return log_test(6, "Non-Kabaddi Regression (Basketball)", False, "\n".join(details))
    
    details.append("\n✅ All basketball fields persisted correctly")
    return log_test(6, "Non-Kabaddi Regression (Basketball)", True, "\n".join(details))


def main():
    """Run all tests"""
    print("\n" + "="*80)
    print("NIRBAAN TV SCOREBOARD - KABADDI BACKEND TESTS")
    print("="*80)
    print(f"Base URL: {BASE_URL}")
    print(f"API Base: {API_BASE}")
    
    # Setup
    token, user_id = setup_test_customer()
    if not token or not user_id:
        print("\n❌ SETUP FAILED - Cannot proceed with tests")
        sys.exit(1)
    
    # Run all 6 tests
    test_1_fresh_kabaddi_state(token)
    test_2_show_match_name_persistence(token)
    test_3_custom_overlay_extended_props(token)
    test_4_public_overlay_endpoint(token, user_id)
    test_5_kabaddi_delta_regression(token)
    test_6_non_kabaddi_regression(token)
    
    # Summary
    print("\n" + "="*80)
    print("TEST SUMMARY")
    print("="*80)
    
    passed = sum(1 for r in test_results if r["passed"])
    total = len(test_results)
    
    for result in test_results:
        print(f"{result['status']} - {result['test']}")
    
    print(f"\n{'='*80}")
    print(f"TOTAL: {passed}/{total} tests passed")
    print(f"{'='*80}")
    
    if passed == total:
        print("\n✅ ALL TESTS PASSED")
        sys.exit(0)
    else:
        print(f"\n❌ {total - passed} TEST(S) FAILED")
        sys.exit(1)


if __name__ == "__main__":
    main()
