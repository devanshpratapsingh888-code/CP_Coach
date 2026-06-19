import BaseAgent from './baseAgent.js';
import { generateRecommendations } from '../services/recommendationEngine.js';
import { getProblemset } from '../services/codeforcesService.js';

export default class ProblemRecommenderAgent extends BaseAgent {
  constructor() {
    super('ProblemRecommenderAgent', 'gemini-2.5-flash');
  }

  async recommend(handle, context) {
    const { 
      weakTags = [], 
      comfortRating = 800, 
      solvedSet = new Set(), 
      problemPool = [],
      recentActivity = [],
      currentPlanTheme = null
    } = context;

    // Step 1: Call existing recommendation engine to pre-score problems
    const problemset = await getProblemset();
    const userStatsObj = {
      comfortRating: comfortRating,
      weakTags: weakTags.map(w => w.tag || w),
      attemptedTags: new Set(),
      attemptedProblems: new Set()
    };

    const preScored = generateRecommendations(
      userStatsObj, 
      solvedSet, 
      problemset
    );

    // Get top candidates across buckets to feed to Gemini
    const candidates = [
      ...(preScored.focus || []).slice(0, 10),
      ...(preScored.stretch || []).slice(0, 5),
      ...(preScored.explore || []).slice(0, 5)
    ];

    if (candidates.length === 0) {
      return [];
    }

    // Step 2: Use Gemini to pick top 8 and enrich with personalized reasons
    const systemPrompt = `You are a competitive programming coach algorithm.
Given a list of pre-scored candidate problems and the user's weak areas, select the BEST 8 problems to recommend right now.
For each problem selected, write a one-line explanation (reason) for why it was chosen based on their weaknesses or current plan theme.
Return ONLY valid JSON matching this schema exactly:
[
  {
    "problemId": "string",
    "name": "string",
    "rating": int,
    "tags": ["string"],
    "score": float,
    "url": "string",
    "reason": "string (one line)"
  }
]
Do not include any markdown formatting blocks like \`\`\`json. Return raw JSON array.`;

    const candidatesJson = JSON.stringify(candidates.map(p => ({
      problemId: `${p.contestId}-${p.index}`,
      name: p.name,
      rating: p.rating,
      tags: p.tags,
      score: p.score,
      url: p.url,
      algorithmicReasoning: p.whyRecommended // original simple reason
    })));

    const weakTagsStr = weakTags.slice(0, 3).map(t => t.tag).join(', ');

    const userPrompt = `
User Weak Tags: ${weakTagsStr}
Current Plan Theme (if any): ${currentPlanTheme || 'None'}

Pre-scored Candidates:
${candidatesJson}

Select top 8 and provide JSON.
`;

    try {
      const responseText = await this.callGemini(systemPrompt, userPrompt, 1500, "application/json");
      
      let enrichedProblems;
      const match = responseText.match(/\[[\s\S]*\]|\{[\s\S]*\}/);
      if (match) {
        enrichedProblems = JSON.parse(match[0]);
      } else {
        enrichedProblems = JSON.parse(responseText);
      }

      // Store in memory
      this.setMemory(handle, 'last_recommendations', JSON.stringify({
        date: Date.now(),
        problems: enrichedProblems.map(p => p.problemId)
      }));

      return enrichedProblems;
    } catch (error) {
      console.error('[ProblemRecommenderAgent] Failed to enrich recommendations:', error);
      // Fallback: return top 8 from preScored directly
      const fallback = candidates.slice(0, 8).map(p => ({
        problemId: `${p.contestId}-${p.index}`,
        name: p.name,
        rating: p.rating,
        tags: p.tags,
        score: p.score,
        url: p.url,
        reason: p.whyRecommended
      }));
      return fallback;
    }
  }
}
