import { getUserSubmissions, getProblemset } from './services/codeforcesService.js';
import { computeComfortRating, computeTagStats } from './utils/dataProcessor.js';
import { generateRecommendations } from './services/recommendationEngine.js';

console.log("🧪 Running V2 Recommendation Engine Verification...");

async function run() {
  console.log("📥 Loading data for handle: 'tourist'...");
  const submissions = await getUserSubmissions('tourist');
  const problemPool = await getProblemset();

  console.log("📊 Raw submissions count:", submissions.length);

  const solvedSet = new Set();
  const attemptedProblems = new Set();

  submissions.forEach(sub => {
    if (!sub.problem || sub.problem.type !== "PROGRAMMING") return;
    const problemId = `${sub.problem.contestId}-${sub.problem.index}`;
    attemptedProblems.add(problemId);
    if (sub.verdict === 'OK') {
      solvedSet.add(problemId);
    }
  });

  const comfortRating = computeComfortRating(submissions);
  const tagStats = computeTagStats(submissions);

  console.log("⭐️ Calculated Comfort Rating:", comfortRating);
  console.log("🏷️ Attempted tags count:", tagStats.length);
  
  let weakTagsMeta = tagStats.filter(t => t.solveRate < 50 && t.attempted >= 3);
  console.log("⚠️ Found Weak Tags (solveRate < 50%, min 3 attempts):", weakTagsMeta.map(t => `${t.tag} (${t.solveRate}%)`));

  // Apply fallback
  if (weakTagsMeta.length === 0 && tagStats.length > 0) {
    console.log("💡 No weak tags found. Falling back to lowest solve rate tags...");
    weakTagsMeta = tagStats.slice(0, 3);
  }

  const weakTagNames = weakTagsMeta.map(t => t.tag);
  const attemptedTags = new Set(tagStats.map(t => t.tag));

  const userStats = {
    comfortRating,
    weakTags: weakTagNames,
    attemptedTags,
    attemptedProblems
  };

  console.log("🔮 Scoring candidate problems...");
  const recs = generateRecommendations(userStats, solvedSet, problemPool);

  console.log("✅ Success! Recommendation engine finished compiling and scoring.");
  console.log(`🎯 [Focus Bucket] Suggested: ${recs.focus.length} problems`);
  if (recs.focus.length > 0) {
    console.log("   👉 Top suggestion:", recs.focus[0].name, `(Rating: ${recs.focus[0].rating}, Score: ${recs.focus[0].score}, Reason: ${recs.focus[0].whyRecommended})`);
  }
  
  console.log(`🚀 [Stretch Bucket] Suggested: ${recs.stretch.length} problems`);
  if (recs.stretch.length > 0) {
    console.log("   👉 Top suggestion:", recs.stretch[0].name, `(Rating: ${recs.stretch[0].rating}, Score: ${recs.stretch[0].score}, Reason: ${recs.stretch[0].whyRecommended})`);
  }
  
  console.log(`🧭 [Explore Bucket] Suggested: ${recs.explore.length} problems`);
  if (recs.explore.length > 0) {
    console.log("   👉 Top suggestion:", recs.explore[0].name, `(Rating: ${recs.explore[0].rating}, Score: ${recs.explore[0].score}, Reason: ${recs.explore[0].whyRecommended})`);
  }
}

run().catch(err => {
  console.error("❌ Test run failed:", err);
  process.exit(1);
});
