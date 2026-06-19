import { getCPCoachDashboard } from './services/codeforcesService.js';

console.log("🧪 Running backend test for handle: 'tourist'...");

getCPCoachDashboard('tourist')
  .then(data => {
    console.log("✅ Success!");
    console.log("👤 Handle:", data.profile.handle);
    console.log("⭐ Rank:", data.profile.rank);
    console.log("📈 Rating:", data.profile.rating);
    console.log("🏆 Total Contests:", data.contests.length);
    console.log("🎯 Solved Problems Unique Count:", data.stats.totalSolved);
    console.log("🔥 Strengths (top 3):", data.strengths.map(s => `${s.tag} (${s.solveRate}%)`));
    console.log("⚠️ Weaknesses (top 3):", data.weaknesses.map(w => `${w.tag} (${w.solveRate}%)`));
    console.log("🗺️ Roadmap Items:", data.roadmap.map(r => `${r.tag}: ${r.recommendation} (found ${r.problems.length} problems)`));
    process.exit(0);
  })
  .catch(err => {
    console.error("❌ Test failed:", err.message);
    process.exit(1);
  });
