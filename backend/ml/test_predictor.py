import subprocess
import json
import sys

def run_test(ratings, target_rating, forecast_contests):
    payload = {
        "ratings": ratings,
        "targetRating": target_rating,
        "forecastContests": forecast_contests
    }
    
    try:
        proc = subprocess.Popen(
            [sys.executable, 'predictor.py'],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True
        )
        stdout, stderr = proc.communicate(input=json.dumps(payload))
        
        if proc.returncode != 0:
            print(f"FAIL: Return code {proc.returncode}")
            print("Stderr:", stderr)
            return None
            
        result = json.loads(stdout)
        return result
    except Exception as e:
        print("FAIL: Exception", str(e))
        return None

def main():
    # 1. Test rule-based (fewer than 4 contests)
    ratings_small = [
        {"contestId": 1, "newRating": 1250, "oldRating": 1200, "ratingChange": 50, "rank": 2000, "timeSeconds": 1600000000},
        {"contestId": 2, "newRating": 1310, "oldRating": 1250, "ratingChange": 60, "rank": 1500, "timeSeconds": 1601000000},
    ]
    res_small = run_test(ratings_small, 1400, 5)
    print("Rule-based (< 4 contests) Model Type:", res_small.get("modelInfo", {}).get("type"))
    print("Rule-based Reachable:", res_small.get("goalSetting", {}).get("reachable"))
    print("Rule-based Estimated Contests:", res_small.get("goalSetting", {}).get("estimatedContests"))
    assert res_small.get("success") == True
    assert res_small.get("modelInfo", {}).get("type") == "rule_based"
    
    # 2. Test linear regression (4-7 contests)
    ratings_medium = [
        {"contestId": 1, "newRating": 1250, "oldRating": 1200, "ratingChange": 50, "rank": 2000, "timeSeconds": 1600000000},
        {"contestId": 2, "newRating": 1310, "oldRating": 1250, "ratingChange": 60, "rank": 1500, "timeSeconds": 1601000000},
        {"contestId": 3, "newRating": 1340, "oldRating": 1310, "ratingChange": 30, "rank": 1800, "timeSeconds": 1602000000},
        {"contestId": 4, "newRating": 1390, "oldRating": 1340, "ratingChange": 50, "rank": 1200, "timeSeconds": 1603000000},
        {"contestId": 5, "newRating": 1420, "oldRating": 1390, "ratingChange": 30, "rank": 1400, "timeSeconds": 1604000000},
    ]
    res_medium = run_test(ratings_medium, 1500, 10)
    print("Linear Regression (4-7 contests) Model Type:", res_medium.get("modelInfo", {}).get("type"))
    print("Linear Regression Reachable:", res_medium.get("goalSetting", {}).get("reachable"))
    print("Linear Regression Estimated Contests:", res_medium.get("goalSetting", {}).get("estimatedContests"))
    assert res_medium.get("success") == True
    assert res_medium.get("modelInfo", {}).get("type") == "linear_regression"

    # 3. Test gradient boosting (>= 8 contests)
    ratings_large = [
        {"contestId": 1, "newRating": 1250, "oldRating": 1200, "ratingChange": 50, "rank": 2000, "timeSeconds": 1600000000},
        {"contestId": 2, "newRating": 1310, "oldRating": 1250, "ratingChange": 60, "rank": 1500, "timeSeconds": 1601000000},
        {"contestId": 3, "newRating": 1340, "oldRating": 1310, "ratingChange": 30, "rank": 1800, "timeSeconds": 1602000000},
        {"contestId": 4, "newRating": 1390, "oldRating": 1340, "ratingChange": 50, "rank": 1200, "timeSeconds": 1603000000},
        {"contestId": 5, "newRating": 1420, "oldRating": 1390, "ratingChange": 30, "rank": 1400, "timeSeconds": 1604000000},
        {"contestId": 6, "newRating": 1480, "oldRating": 1420, "ratingChange": 60, "rank": 900, "timeSeconds": 1605000000},
        {"contestId": 7, "newRating": 1520, "oldRating": 1480, "ratingChange": 40, "rank": 1100, "timeSeconds": 1606000000},
        {"contestId": 8, "newRating": 1580, "oldRating": 1520, "ratingChange": 60, "rank": 800, "timeSeconds": 1607000000},
        {"contestId": 9, "newRating": 1620, "oldRating": 1580, "ratingChange": 40, "rank": 1000, "timeSeconds": 1608000000},
    ]
    res_large = run_test(ratings_large, 1800, 10)
    print("Gradient Boosting (>=8 contests) Model Type:", res_large.get("modelInfo", {}).get("type"))
    print("Gradient Boosting Reachable:", res_large.get("goalSetting", {}).get("reachable"))
    print("Gradient Boosting Estimated Contests:", res_large.get("goalSetting", {}).get("estimatedContests"))
    assert res_large.get("success") == True
    assert res_large.get("modelInfo", {}).get("type") == "gradient_boosting"
    
    print("ALL TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    main()
