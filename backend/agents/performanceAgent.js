import BaseAgent from './baseAgent.js';

export default class PerformanceAgent extends BaseAgent {
  constructor() {
    super('PerformanceAgent', 'gemini-2.5-flash');
  }

  async analyze(handle, userStats) {
    const { 
      currentRating,
      ratingTrend = [], 
      weakTags = [], 
      strongTags = [], 
      totalSolved,
      recentContests = [],
      daysSinceLastContest
    } = userStats;

    // Build the system prompt
    const systemPrompt = `You are a competitive programming performance analyst.
Analyze the user's data and return ONLY valid JSON matching this schema exactly:
{
  "overallAssessment": "string (2-3 sentences)",
  "ratingTrend": "improving" | "stable" | "declining",
  "primaryWeakness": "tag name",
  "keyInsights": ["insight1", "insight2", "insight3"],
  "urgentFocus": "one specific recommendation",
  "readinessScore": 1-10
}
Do not include any markdown formatting blocks like \`\`\`json. Return raw JSON.`;

    // Extract recent rating delta
    const last5Deltas = ratingTrend.slice(-5).join(', ');
    
    // Format weak/strong tags
    const weakTagsStr = weakTags.slice(0, 3).map(t => `${t.tag} (${t.solveRate}%)`).join(', ');
    const strongTagsStr = strongTags.slice(0, 3).map(t => `${t.tag} (${t.solveRate}%)`).join(', ');

    // Build the user prompt
    const userPrompt = `
User Handle: ${handle}
Current Rating: ${currentRating || 'Unrated'}
Total Solved: ${totalSolved || 0}
Recent Rating Deltas: [${last5Deltas}]
Top 3 Weak Tags: ${weakTagsStr || 'Not enough data'}
Top 3 Strong Tags: ${strongTagsStr || 'Not enough data'}
Days Since Last Contest: ${daysSinceLastContest ?? 'N/A'}

Provide the JSON analysis.
`;

    try {
      const responseText = await this.callGemini(systemPrompt, userPrompt, 500, "application/json");
      
      let parsedJson;
      const match = responseText.match(/\[[\s\S]*\]|\{[\s\S]*\}/);
      if (match) {
        parsedJson = JSON.parse(match[0]);
      } else {
        parsedJson = JSON.parse(responseText);
      }

      // Save snapshots to memory
      this.setMemory(handle, 'last_analysis', Date.now().toString());
      this.setMemory(handle, 'weak_tags_snapshot', JSON.stringify(weakTags));

      return parsedJson;
    } catch (error) {
      console.error('[PerformanceAgent] Failed to analyze:', error);
      
      // Fallback response structure
      return {
        overallAssessment: "I couldn't analyze your data completely at this moment, but keep practicing and focusing on your weak areas.",
        ratingTrend: "stable",
        primaryWeakness: weakTags[0]?.tag || "unknown",
        keyInsights: [
          "Focus on consistency.",
          "Solve problems slightly above your rating."
        ],
        urgentFocus: "Practice your lowest solve-rate topics.",
        readinessScore: 5
      };
    }
  }
}
