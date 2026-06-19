import BaseAgent from './baseAgent.js';

export default class CodeReviewAgent extends BaseAgent {
  constructor() {
    super('CodeReviewAgent', 'gemini-2.5-flash'); // Restored to 2.5-flash for free tier quota compatibility
  }

  async review(handle, payload) {
    const { code, language, problemName, problemTags, problemRating, verdict } = payload;

    // Load common mistakes from memory
    const memoryKey = 'common_mistakes';
    const commonMistakesStr = this.getMemory(handle, memoryKey);
    let commonMistakes = {};
    if (commonMistakesStr) {
      try {
        commonMistakes = JSON.parse(commonMistakesStr);
      } catch (e) {
        // ignore
      }
    }

    const mistakeSummary = Object.entries(commonMistakes)
      .sort((a, b) => b[1] - a[1])
      .map(([mistake, count]) => `${mistake} (seen ${count} times)`)
      .join(', ');

    const systemPrompt = `You are an expert Competitive Programming coach and code reviewer.
Your goal is to review the user's code submission and provide structured feedback.
The user has a history of these mistake patterns: [${mistakeSummary || 'None recorded yet'}].
Pay extra attention to these. Also compare to typical best practices.

Return ONLY valid JSON matching this exact schema:
{
  "summary": "High level summary of the approach and feedback (2-3 sentences)",
  "complexity": {
    "time": "O(N) etc",
    "space": "O(N) etc",
    "explanation": "Brief explanation of complexity"
  },
  "issues": [
    {
      "category": "logic | edge_case | performance | style | syntax",
      "severity": "critical | warning | nitpick",
      "line": "approximate line number or null",
      "description": "What is wrong and why",
      "suggestion": "How to fix it"
    }
  ],
  "learnings": ["Key takeaway 1", "Key takeaway 2"],
  "improvedCode": "A rewritten version of the code implementing the suggestions"
}
Do not include any markdown formatting blocks like \`\`\`json. Return raw JSON.`;

    const userPrompt = `
Problem: ${problemName} (Rating: ${problemRating})
Tags: ${problemTags?.join(', ') || 'None'}
Language: ${language}
Verdict: ${verdict}

Code:
${code}
`;

    try {
      const responseText = await this.callGemini(systemPrompt, userPrompt, 2500);
      const cleanText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const reviewJson = JSON.parse(cleanText);

      // Update memory with new mistakes found
      if (reviewJson.issues && Array.isArray(reviewJson.issues)) {
        reviewJson.issues.forEach(issue => {
          const cat = issue.category;
          if (cat) {
            commonMistakes[cat] = (commonMistakes[cat] || 0) + 1;
          }
        });
        this.setMemory(handle, memoryKey, JSON.stringify(commonMistakes));
      }

      // Increment review count
      const countStr = this.getMemory(handle, 'reviews_count') || '0';
      const newCount = parseInt(countStr, 10) + 1;
      this.setMemory(handle, 'reviews_count', newCount.toString());

      return reviewJson;
    } catch (error) {
      console.error('[CodeReviewAgent] Failed to review code:', error);
      throw new Error("Failed to review code. Ensure it is valid and try again.");
    }
  }
}
