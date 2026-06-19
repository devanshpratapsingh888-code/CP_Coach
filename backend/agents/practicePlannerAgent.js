import BaseAgent from './baseAgent.js';

export default class PracticePlannerAgent extends BaseAgent {
  constructor() {
    super('PracticePlannerAgent', 'gemini-2.5-flash');
  }

  async generatePlan(handle, context) {
    const { 
      weakTags = [], 
      comfortRating = 800, 
      targetRating, 
      availableHoursPerDay,
      daysPerWeek, 
      currentRating, 
      recentSolvedProblems = [] 
    } = context;

    // Check DB: if active plan exists and was created < 7 days ago, return it
    const existingPlan = this.db.getPlan(handle);
    if (existingPlan) {
      const planAgeDays = (Date.now() - existingPlan.created_at) / (1000 * 60 * 60 * 24);
      if (planAgeDays < 7) {
        return JSON.parse(existingPlan.plan_json);
      }
    }

    const systemPrompt = `You are an expert competitive programming practice planner.
Based on the user's data, generate a weekly practice schedule for ${daysPerWeek} days (e.g. Mon-Fri).
Return ONLY valid JSON matching this schema exactly:
{
  "weekSummary": "string",
  "dailyPlans": [
    {
      "day": "Monday",
      "theme": "string (e.g. DP Fundamentals)",
      "estimatedMinutes": int,
      "tasks": [
        {
          "taskId": "unique string e.g. mon_1",
          "type": "solve" | "read" | "review" | "contest",
          "title": "string",
          "description": "string",
          "problemLink": "url (For 'solve' and 'contest' tasks, provide a valid Codeforces or external link. For 'read' tasks, always provide a link to a high-quality educational resource, tutorial, or blog post from cp-algorithms.com, codeforces.com/blog, or geeksforgeeks.org. Do not return null for 'read' or 'solve' tasks)",
          "problemRating": int or null,
          "tags": ["string"],
          "durationMinutes": int
        }
      ]
    }
  ],
  "weeklyGoal": "string",
  "successMetric": "string"
}
Do not include any markdown formatting blocks like \`\`\`json. Return raw JSON.`;

    const weakTagsStr = weakTags.slice(0, 4).map(t => t.tag).join(', ');

    const userPrompt = `
User Data:
- Current Rating: ${currentRating || 'Unrated'}
- Comfort Rating: ${comfortRating}
- Target Rating: ${targetRating}
- Weak Tags to Focus On: ${weakTagsStr || 'General Practice'}
- Available Time: ${availableHoursPerDay} hours/day
- Days/Week: ${daysPerWeek} days

Generate the customized weekly practice plan JSON. Provide structured tasks.
Make sure total daily task duration does not exceed ${availableHoursPerDay * 60} minutes.
`;

    try {
      const responseText = await this.callGemini(systemPrompt, userPrompt, 8192, "application/json");
      
      let planJson;
      const match = responseText.match(/\[[\s\S]*\]|\{[\s\S]*\}/);
      if (match) {
        planJson = JSON.parse(match[0]);
      } else {
        planJson = JSON.parse(responseText);
      }

      // Save plan to practice_plans table
      const weekStart = Date.now();
      this.db.savePlan(handle, JSON.stringify(planJson), weekStart);

      // Store plan summary in agent_memory
      this.setMemory(handle, 'current_plan_summary', planJson.weekSummary || "Active Plan");

      return planJson;
    } catch (error) {
      console.error('[PracticePlannerAgent] Failed to generate plan:', error);
      throw new Error("Failed to generate practice plan. Please try again.");
    }
  }

  async adaptPlan(handle, userMessage, currentPlan) {
    const systemPrompt = `You are a highly adaptable competitive programming coach.
The user wants to change their practice plan for TODAY.
Given their current plan and their request, generate an updated list of tasks for TODAY ONLY.
Return ONLY valid JSON containing an array of task objects:
[
  {
    "taskId": "unique string e.g. adapted_1",
    "type": "solve" | "read" | "review" | "contest",
    "title": "string",
    "description": "string",
    "problemLink": "url or null",
    "problemRating": int or null,
    "tags": ["string"],
    "durationMinutes": int
  }
]
Do not include any markdown formatting blocks like \`\`\`json. Return raw JSON.`;

    const planSummary = currentPlan ? JSON.stringify(currentPlan.dailyPlans?.[0] || "No daily plan found") : "No plan active";

    const userPrompt = `
Today's Scheduled Plan:
${planSummary}

User Request: "${userMessage}"

Generate the adapted task list for today as a JSON array.
`;

    try {
      const responseText = await this.callGemini(systemPrompt, userPrompt, 800, "application/json");
      const cleanText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      return JSON.parse(cleanText);
    } catch (error) {
      console.error('[PracticePlannerAgent] Failed to adapt plan:', error);
      throw new Error("Failed to adapt plan.");
    }
  }
}
