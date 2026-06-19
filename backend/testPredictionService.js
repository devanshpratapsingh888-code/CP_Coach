import { runPrediction } from './services/predictionService.js';

async function main() {
  const ratingsMock = [
    {"contestId": 1, "newRating": 1250, "oldRating": 1200, "ratingChange": 50, "rank": 2000, "timeSeconds": 1600000000},
    {"contestId": 2, "newRating": 1310, "oldRating": 1250, "ratingChange": 60, "rank": 1500, "timeSeconds": 1601000000},
    {"contestId": 3, "newRating": 1340, "oldRating": 1310, "ratingChange": 30, "rank": 1800, "timeSeconds": 1602000000},
    {"contestId": 4, "newRating": 1390, "oldRating": 1340, "ratingChange": 50, "rank": 1200, "timeSeconds": 1603000000},
    {"contestId": 5, "newRating": 1420, "oldRating": 1390, "ratingChange": 30, "rank": 1400, "timeSeconds": 1604000000},
    {"contestId": 6, "newRating": 1480, "oldRating": 1420, "ratingChange": 60, "rank": 900, "timeSeconds": 1605000000},
    {"contestId": 7, "newRating": 1520, "oldRating": 1480, "ratingChange": 40, "rank": 1100, "timeSeconds": 1606000000},
    {"contestId": 8, "newRating": 1580, "oldRating": 1520, "ratingChange": 60, "rank": 800, "timeSeconds": 1607000000},
    {"contestId": 9, "newRating": 1620, "oldRating": 1580, "ratingChange": 40, "rank": 1000, "timeSeconds": 1608000000},
  ];

  try {
    console.log("Testing prediction service...");
    const result = await runPrediction(ratingsMock, 1800, 10, 'tourist');
    console.log("Prediction Succeeded!");
    console.log("Model Type:", result.modelInfo.type);
    console.log("Current Rating:", result.currentRating);
    console.log("Next predicted rating:", result.nextContest.predictedRating);
    console.log("Forecast length:", result.forecast.length);
    console.log("Goal Setting reachable:", result.goalSetting.reachable);
    console.log("Goal Setting estimated contests:", result.goalSetting.estimatedContests);

    // Test Caching
    console.log("Testing cache...");
    const start = Date.now();
    const resultCached = await runPrediction(ratingsMock, 1800, 10, 'tourist');
    const elapsed = Date.now() - start;
    console.log(`Second call took ${elapsed}ms (should be < 5ms if cached)`);
    
    if (elapsed > 20) {
      console.error("FAIL: Cache did not return immediately!");
      process.exit(1);
    }
    
    console.log("ALL NODE PREDICTION SERVICE TESTS PASSED!");
  } catch (err) {
    console.error("FAIL: predictionService test failed with error:", err.message);
    process.exit(1);
  }
}

main();
