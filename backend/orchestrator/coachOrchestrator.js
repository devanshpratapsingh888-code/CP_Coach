import * as db from '../db/database.js';
import PerformanceAgent from '../agents/performanceAgent.js';
import PracticePlannerAgent from '../agents/practicePlannerAgent.js';
import ProblemRecommenderAgent from '../agents/problemRecommenderAgent.js';
import CodeReviewAgent from '../agents/codeReviewAgent.js';
import MotivationAgent from '../agents/motivationAgent.js';
import * as codeforcesService from '../services/codeforcesService.js';
import BaseAgent from '../agents/baseAgent.js';

class CoachOrchestrator {
  constructor() {
    this.db = db;
    this.performance = new PerformanceAgent();
    this.planner = new PracticePlannerAgent();
    this.recommender = new ProblemRecommenderAgent();
    this.reviewer = new CodeReviewAgent();
    this.motivation = new MotivationAgent();
    
    // We instantiate a base agent just for general chat
    this.generalChatAgent = new BaseAgent('GeneralChatAgent', 'gemini-2.5-flash');
  }

  // Helper to format Date for DB
  getTodayDateString() {
    return new Date().toISOString().split('T')[0];
  }

  async initializeCoach(handle) {
    try {
      const userStats = await codeforcesService.getUserStats(handle);
      
      // Ensure user exists in DB
      this.db.upsertUser(handle, {
        current_rating: userStats.currentRating,
        total_solved: userStats.totalSolved
      });

      this.db.upsertCoachingSession(handle);

      // Run motivation update (login event)
      const motivationResult = await this.motivation.checkAndUpdate(
        handle, 
        this.getTodayDateString(), 
        'login', 
        userStats
      );

      // Run performance analysis if last one was > 6 hours ago
      const lastAnalysisStr = this.performance.getMemory(handle, 'last_analysis');
      let analysis = null;
      if (!lastAnalysisStr || (Date.now() - parseInt(lastAnalysisStr)) > 6 * 60 * 60 * 1000) {
        analysis = await this.performance.analyze(handle, userStats);
      } else {
        // We don't return the full JSON to frontend if cached, or maybe we do? 
        // For simplicity, we just won't block the UI load, but let's fetch cached if needed.
        // In the spec, we return { analysis, motivation, currentPlan, conversationHistory, streak }
      }

      const currentPlanRow = this.db.getPlan(handle);
      const currentPlan = currentPlanRow ? JSON.parse(currentPlanRow.plan_json) : null;

      const conversationHistory = this.db.getConversationHistory(handle, 20);

      return {
        success: true,
        analysis,
        motivation: motivationResult.motivationMessage,
        newAchievements: motivationResult.newAchievements,
        streak: motivationResult.streak,
        longestStreak: motivationResult.longestStreak,
        currentPlan,
        conversationHistory
      };
    } catch (error) {
      console.error('[Orchestrator] Init error:', error);
      throw error;
    }
  }

  classifyIntent(message) {
    const msg = message.toLowerCase();
    
    // Check more specific intents first
    if (msg.match(/\b(review|check|look at|my code|solution)\b/)) {
      return 'code_review';
    }
    if (msg.match(/\b(how am i|progress|doing|rating|improving|trending)\b/)) {
      return 'progress_check';
    }
    if (msg.match(/\b(today|schedule|time|busy|adjust|only have|adapt)\b/)) {
      return 'plan_adjust';
    }
    if (msg.match(/\b(practice|solve|suggest problems|what problems|give me problems|recommend)\b/)) {
      return 'recommend_problems';
    }
    if (msg.match(/\b(motivate|encourage|feeling|stuck|give up|hard|sad)\b/)) {
      return 'motivation';
    }
    if (msg.match(/\b(plan|generate|weekly)\b/)) {
      return 'plan_generate'; // Need to add this handler!
    }
    return 'general';
  }

  async handleConversation(handle, userMessage, sessionContext) {
    this.db.saveMessage(handle, 'user', userMessage, null);
    this.db.upsertCoachingSession(handle);

    const intent = this.classifyIntent(userMessage);
    let responseText = '';
    let structuredData = null;
    let dataType = 'text';
    let agentUsed = 'General';

    try {
      const userStats = await codeforcesService.getUserStats(handle);

      if (intent === 'plan_adjust') {
        agentUsed = 'Practice Planner';
        const currentPlanRow = this.db.getPlan(handle);
        const currentPlan = currentPlanRow ? JSON.parse(currentPlanRow.plan_json) : null;
        
        structuredData = await this.planner.adaptPlan(handle, userMessage, currentPlan);
        dataType = 'plan';
        responseText = "I've updated today's plan for you based on your constraints. Here's what you should focus on today. Does this look manageable?";
        
      } else if (intent === 'recommend_problems') {
        agentUsed = 'Problem Recommender';
        structuredData = await this.recommender.recommend(handle, {
          weakTags: userStats.weakTags,
          comfortRating: userStats.comfortRating,
          solvedSet: new Set(userStats.submissions?.filter(s => s.verdict === 'OK').map(s => `${s.problem.contestId}-${s.problem.index}`) || []),
          problemPool: [] // In a real scenario, we'd fetch the pool, but the engine handles fetching internally via dataProcessor cache if not passed
        });
        dataType = 'problems';
        responseText = "Based on your weak areas, here are 8 problems I'd recommend you focus on right now. Which one are you tackling first?";
        
      } else if (intent === 'code_review') {
        agentUsed = 'Code Reviewer';
        responseText = "Please use the dedicated Code Review panel on the dashboard to submit your code for analysis!";
        
      } else if (intent === 'progress_check') {
        agentUsed = 'Performance Analyst';
        structuredData = await this.performance.analyze(handle, userStats);
        dataType = 'analysis';
        responseText = "Here is my latest assessment of your performance. Let's keep pushing those weak tags up!";
        
      } else if (intent === 'motivation') {
        agentUsed = 'Motivation Agent';
        const result = await this.motivation.checkAndUpdate(handle, this.getTodayDateString(), 'login', userStats);
        responseText = result.motivationMessage;
        
      } else if (intent === 'plan_generate') {
        agentUsed = 'Practice Planner';
        responseText = "To generate a brand new weekly plan, please use the 'Regenerate' button in the Today's Plan panel on the right!";
        
      } else {
        // General fallback
        agentUsed = 'Coach';
        const weakTagsStr = userStats.weakTags?.slice(0,3).map(t => t.tag).join(', ') || 'none specific';
        const systemPrompt = `You are an expert competitive programming coach assistant.
The user's handle is ${handle}, rating ${userStats.currentRating || 'Unrated'}, weak tags: ${weakTagsStr}.
Answer helpfully and concisely. Respond conversationally directly to the user.`;
        
        responseText = await this.generalChatAgent.callGemini(systemPrompt, userMessage, 500);
      }

      this.db.saveMessage(handle, 'assistant', responseText, agentUsed);

      return {
        message: responseText,
        agentUsed,
        structuredData,
        dataType
      };
      
    } catch (error) {
      console.error('[Orchestrator] Chat error:', error);
      const errMsg = "I hit a snag trying to process that. Let's try again or talk about something else.";
      this.db.saveMessage(handle, 'assistant', errMsg, 'System');
      return {
        message: errMsg,
        agentUsed: 'System',
        structuredData: null,
        dataType: 'text'
      };
    }
  }

  async generateWeeklyPlan(handle, preferences) {
    const userStats = await codeforcesService.getUserStats(handle);
    const plan = await this.planner.generatePlan(handle, {
      weakTags: userStats.weakTags,
      comfortRating: userStats.comfortRating,
      targetRating: preferences.targetRating,
      availableHoursPerDay: preferences.availableHoursPerDay,
      daysPerWeek: preferences.daysPerWeek,
      currentRating: userStats.currentRating
    });
    return plan;
  }

  async markTaskComplete(handle, taskId) {
    const currentPlanRow = this.db.getPlan(handle);
    if (!currentPlanRow) throw new Error("No active plan found");
    
    this.db.completeTask(handle, currentPlanRow.id, taskId);
    
    // Check motivation updates on task complete
    const stats = await codeforcesService.getUserStats(handle);
    const result = await this.motivation.checkAndUpdate(handle, this.getTodayDateString(), 'plan_task_complete', stats);
    
    return result;
  }
}

const orchestrator = new CoachOrchestrator();
export default orchestrator;
