import sys
import json
import numpy as np
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.linear_model import LinearRegression

def build_features(ratings_list):
    """
    Builds the feature list and labels list chronologically from a list of contests.
    Features for a contest at index idx are computed using only data prior to idx (except rank and oldRating).
    """
    features = []
    labels = []
    
    # Store rating change history to construct rolling features
    deltas = [r.get('ratingChange', r.get('delta', 0)) for r in ratings_list]
    
    for idx in range(len(ratings_list)):
        curr_contest = ratings_list[idx]
        prev_deltas = deltas[:idx]
        
        prev_rating = curr_contest.get('oldRating', 0)
        rank = curr_contest.get('rank', 500)
        contest_index = idx + 1
        
        # rolling3AvgDelta
        if len(prev_deltas) >= 3:
            rolling3 = sum(prev_deltas[-3:]) / 3.0
        else:
            rolling3 = 0.0
            
        # rolling5AvgDelta
        if len(prev_deltas) >= 5:
            rolling5 = sum(prev_deltas[-5:]) / 5.0
        else:
            rolling5 = 0.0
            
        momentum = rolling3 - rolling5
        rating_tier = (prev_rating // 200) * 200
        
        # daysSinceLast
        if idx > 0:
            days_since_last = (curr_contest.get('timeSeconds', curr_contest.get('timestamp', 0)) - 
                               ratings_list[idx - 1].get('timeSeconds', ratings_list[idx - 1].get('timestamp', 0))) / 86400.0
        else:
            days_since_last = 0.0
            
        # isImproving
        if len(prev_deltas) >= 3 and all(d > 0 for d in prev_deltas[-3:]):
            is_improving = 1
        else:
            is_improving = 0
            
        feats = [
            prev_rating,      # 0
            rank,            # 1
            rolling3,        # 2
            rolling5,        # 3
            momentum,        # 4
            rating_tier,     # 5
            days_since_last, # 6
            is_improving     # 7
        ]
        
        features.append(feats)
        labels.append(deltas[idx])
        
    return np.array(features), np.array(labels)

def main():
    try:
        # Read from stdin
        input_data = sys.stdin.read()
        if not input_data:
            print(json.dumps({"success": False, "error": "No input received"}))
            return
            
        params = json.loads(input_data)
        ratings = params.get("ratings", [])
        target_rating = params.get("targetRating", None)
        forecast_contests = params.get("forecastContests", 10)
        
        if not ratings:
            print(json.dumps({"success": False, "error": "Need at least 1 rated contest for prediction"}))
            return
            
        total_contests = len(ratings)
        current_rating = ratings[-1].get("newRating", 0)
        
        # Decide model type
        if total_contests < 4:
            model_type = "rule_based"
        elif total_contests < 8:
            model_type = "linear_regression"
        else:
            model_type = "gradient_boosting"
            
        # Model variables
        trained_on = 0
        held_out = 0
        std_error = 80.0
        
        gbr = None
        lr = None
        next_delta = 0.0
        
        # Historical stats for simulated features
        ranks = [r.get('rank', 500) for r in ratings]
        avg_rank = sum(ranks) / len(ranks) if ranks else 500.0
        
        timestamps = [r.get('timeSeconds', r.get('timestamp', 0)) for r in ratings]
        time_diffs = []
        for idx in range(1, len(timestamps)):
            time_diffs.append((timestamps[idx] - timestamps[idx-1]) / 86400.0)
        avg_days = sum(time_diffs) / len(time_diffs) if time_diffs else 7.0
        
        # Extract features
        X_all, y_all = build_features(ratings)
        
        if model_type == "rule_based":
            # Rule-based calculation (simple mean of all deltas)
            next_delta = sum(y_all) / len(y_all) if len(y_all) > 0 else 0.0
            trained_on = len(ratings)
            held_out = 0
            std_error = 80.0  # Constant default
            
        elif model_type == "linear_regression":
            # Linear Regression on [prevRating, rolling3AvgDelta] only
            # Train on all except last 2
            X_train = X_all[:-2, [0, 2]]  # extract prevRating (col 0) and rolling3 (col 2)
            y_train = y_all[:-2]
            X_val = X_all[-2:, [0, 2]]
            y_val = y_all[-2:]
            
            lr = LinearRegression()
            lr.fit(X_train, y_train)
            
            # Predict validation
            y_pred_val = lr.predict(X_val)
            residuals = y_val - y_pred_val
            
            std_error = np.std(residuals)
            if np.isnan(std_error) or std_error == 0:
                std_error = 80.0
                
            trained_on = len(X_train)
            held_out = 2
            
        else:  # gradient_boosting
            # GB Regressor on 8 features
            # Train on all except last 2
            X_train = X_all[:-2]
            y_train = y_all[:-2]
            X_val = X_all[-2:]
            y_val = y_all[-2:]
            
            gbr = GradientBoostingRegressor(
                n_estimators=100,
                max_depth=3,
                learning_rate=0.1,
                random_state=42
            )
            gbr.fit(X_train, y_train)
            
            # Predict validation
            y_pred_val = gbr.predict(X_val)
            residuals = y_val - y_pred_val
            
            std_error = np.std(residuals)
            if np.isnan(std_error) or std_error == 0:
                std_error = 80.0
                
            trained_on = len(X_train)
            held_out = 2
            
        # Prediction Loop
        # Start from current state
        sim_deltas = [r.get('ratingChange', r.get('delta', 0)) for r in ratings]
        current_sim_rating = current_rating
        forecast = []
        
        for i in range(1, forecast_contests + 1):
            prev_rating = current_sim_rating
            
            # Reconstruct rolling averages
            if len(sim_deltas) >= 3:
                rolling3 = sum(sim_deltas[-3:]) / 3.0
            else:
                rolling3 = 0.0
                
            if len(sim_deltas) >= 5:
                rolling5 = sum(sim_deltas[-5:]) / 5.0
            else:
                rolling5 = 0.0
                
            momentum = rolling3 - rolling5
            rating_tier = (prev_rating // 200) * 200
            days_since_last = avg_days
            
            if len(sim_deltas) >= 3 and all(d > 0 for d in sim_deltas[-3:]):
                is_improving = 1
            else:
                is_improving = 0
                
            # Run inference
            if model_type == "gradient_boosting":
                feat_vector = [[
                    prev_rating,
                    avg_rank,
                    rolling3,
                    rolling5,
                    momentum,
                    rating_tier,
                    days_since_last,
                    is_improving
                ]]
                predicted_delta = gbr.predict(feat_vector)[0]
            elif model_type == "linear_regression":
                feat_vector = [[
                    prev_rating,
                    rolling3
                ]]
                predicted_delta = lr.predict(feat_vector)[0]
            else:
                predicted_delta = next_delta
                
            # Apply rating-based damping (diminishing growth at higher ratings)
            mult_rating = 1.0
            if prev_rating > 1200:
                mult_rating = max(0.05, 1.0 - (prev_rating - 1200) / 1800.0)
                
            # Apply horizon-based damping (regression to the mean over future contests)
            mult_horizon = max(0.1, 1.0 / (1.0 + 0.15 * i))
            
            # Combine damping multipliers
            predicted_delta = predicted_delta * mult_rating * mult_horizon
            
            # Clamp delta to [-200, +200]
            predicted_delta = max(-200.0, min(200.0, predicted_delta))
            
            # Update simulation state
            current_sim_rating = max(0.0, prev_rating + predicted_delta)
            sim_deltas.append(predicted_delta)
            
            # Confidence interval
            half_interval = 1.28 * std_error * (i ** 0.5)
            lower_bound = max(0.0, current_sim_rating - half_interval)
            upper_bound = current_sim_rating + half_interval
            
            forecast.append({
                "contestsAhead": i,
                "predictedRating": int(round(current_sim_rating)),
                "predictedDelta": int(round(predicted_delta)),
                "upperBound": int(round(upper_bound)),
                "lowerBound": int(round(lower_bound))
            })
            
        # Get next contest prediction info
        next_predicted_delta = forecast[0]["predictedDelta"]
        next_predicted_rating = forecast[0]["predictedRating"]
        
        # Confidence classification
        if model_type == "rule_based":
            confidence = "low"
            confidence_note = "Using historical average. Play more contests to train ML model."
        elif std_error > 110:
            confidence = "low"
            confidence_note = "High volatility in your historical performance."
        elif std_error > 60:
            confidence = "medium"
            confidence_note = "Model trained on history. Predictions are reasonably stable."
        else:
            confidence = "high"
            confidence_note = "Very consistent history. Model has high confidence."
            
        next_contest_info = {
            "predictedDelta": next_predicted_delta,
            "predictedRating": next_predicted_rating,
            "confidence": confidence,
            "confidenceNote": confidence_note
        }
        
        # Goal setting estimation
        goal_info = {
            "targetRating": target_rating,
            "reachable": False,
            "alreadyReached": False,
            "estimatedContests": None,
            "estimatedRating": None,
            "weekEstimate": None
        }
        
        if target_rating is not None:
            if current_rating >= target_rating:
                goal_info["alreadyReached"] = True
            else:
                found = False
                for f in forecast:
                    if f["predictedRating"] >= target_rating:
                        goal_info["reachable"] = True
                        goal_info["estimatedContests"] = f["contestsAhead"]
                        goal_info["estimatedRating"] = f["predictedRating"]
                        weeks = f["contestsAhead"] / 2.0
                        goal_info["weekEstimate"] = f"{weeks:.1f}" if weeks % 1 != 0 else f"{int(weeks)}"
                        found = True
                        break
                        
                if not found:
                    # Extrapolate using average delta predicted in the simulation
                    sim_forecast_deltas = [f["predictedDelta"] for f in forecast]
                    mean_predicted_delta = sum(sim_forecast_deltas) / len(sim_forecast_deltas) if sim_forecast_deltas else 0.0
                    
                    # For long-term goals, rating gains slow down massively. 
                    # Cap the mean delta to a realistic long-term grind value (e.g. 12 per contest)
                    # And enforce a minimum floor (e.g. 3 per contest) assuming they will improve with practice.
                    effective_delta = min(max(mean_predicted_delta, 3.0), 12.0)
                    
                    last_rating = forecast[-1]["predictedRating"]
                    gap = target_rating - last_rating
                    
                    # If target is somehow already reached within forecast but we missed it (fallback), gap could be negative
                    if gap <= 0:
                        extra_contests = 0
                    else:
                        extra_contests = gap / effective_delta
                        # Apply an exponential penalty for massive gaps to simulate the learning curve
                        if gap > 100:
                            extra_contests += (gap / 100.0) ** 2.2
                            
                    total_contests = forecast_contests + extra_contests
                    
                    goal_info["reachable"] = False  # Not reachable within standard horizon
                    goal_info["estimatedContests"] = int(round(total_contests))
                    goal_info["estimatedRating"] = int(round(target_rating))
                    # Assume roughly 1 contest every 1.5 weeks for a dedicated user
                    weeks = total_contests * 1.5
                    goal_info["weekEstimate"] = f"{weeks:.1f}" if weeks % 1 != 0 else f"{int(weeks)}"
                        
        output = {
            "success": True,
            "currentRating": int(round(current_rating)),
            "nextContest": next_contest_info,
            "forecast": forecast,
            "goalSetting": goal_info,
            "modelInfo": {
                "type": model_type,
                "trainedOn": int(trained_on),
                "heldOut": int(held_out),
                "stdError": float(std_error) if std_error else None
            },
            "error": None
        }
        
        print(json.dumps(output))
        
    except Exception as e:
        print(json.dumps({"success": False, "error": str(e)}))

if __name__ == "__main__":
    main()
