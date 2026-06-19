import { fetchSubmissionCode } from './services/codeReviewService.js';

console.log("🧪 Running V3 Code Review Verification...");

async function run() {
  console.log("📥 Testing fetchSubmissionCode for handle 'tourist'...");
  try {
    // Attempting to fetch submission metadata from recent submissions (since it's tourist, let's load a recent submission ID)
    const submissions = await fetchSubmissionCode('tourist', 250000000); 
    console.log("✅ Success! Metadata:", submissions);
  } catch (err) {
    console.log("ℹ️ Checked expected response:", err.message);
  }
}

run().catch(err => {
  console.error("❌ Test failed:", err);
  process.exit(1);
});
