import BaseAgent from './baseAgent.js';

export default class MotivationAgent extends BaseAgent {
  constructor() {
    super('MotivationAgent', 'gemini-2.5-flash');
  }

  async checkAndUpdate(handle, activityDate, eventType, userStats = {}) {
    // 1. Update streak
    this.db.updateStreak(handle, activityDate);
    const streakData = this.db.getStreak(handle);

    // 2. Check achievements
    const newAchievements = [];
    const { totalSolved = 0, currentRating = 0, ratedContests = 0 } = userStats;

    const checkUnlock = (key, title, desc) => {
      if (this.db.unlockAchievement(handle, key, title, desc)) {
        newAchievements.push({ key, title, desc });
      }
    };

    if (eventType === 'submission') {
      checkUnlock('FIRST_SOLVE', 'First Blood', 'Submitted your first solution');
    }

    if (streakData.current_streak >= 7) {
      checkUnlock('WEEK_STREAK', 'On Fire', '7-day practice streak');
    }
    if (streakData.current_streak >= 30) {
      checkUnlock('MONTH_STREAK', 'Unstoppable', '30-day practice streak');
    }
    if (totalSolved >= 100) {
      checkUnlock('CENTURY_SOLVER', 'Century Club', 'Solved 100 problems');
    }
    if (ratedContests >= 10) {
      checkUnlock('CONTEST_VETERAN', 'Battle Hardened', 'Participated in 10 rated contests');
    }

    const milestones = [
      { r: 1200, key: 'RATING_1200', title: 'Pupil Achieved' },
      { r: 1400, key: 'RATING_1400', title: 'Specialist Achieved' },
      { r: 1600, key: 'RATING_1600', title: 'Expert Achieved' },
      { r: 1900, key: 'RATING_1900', title: 'Candidate Master' },
      { r: 2100, key: 'RATING_2100', title: 'Master Achieved' },
      { r: 2400, key: 'RATING_2400', title: 'Grandmaster' }
    ];

    for (const m of milestones) {
      if (currentRating >= m.r) {
        checkUnlock(m.key, m.title, `Reached ${m.r} rating`);
      }
    }

    // 3. Check if we need to generate a new motivation message
    const lastMsgDateStr = this.getMemory(handle, 'last_motivation_message_date');
    const now = Date.now();
    let generateNewMessage = false;

    if (!lastMsgDateStr || newAchievements.length > 0) {
      generateNewMessage = true;
    } else {
      const lastMsgDate = parseInt(lastMsgDateStr, 10);
      const daysSinceLastMsg = (now - lastMsgDate) / (1000 * 60 * 60 * 24);
      if (daysSinceLastMsg > 3) {
        generateNewMessage = true;
      }
    }

    let motivationMessage = this.getMemory(handle, 'last_motivation_message') || "Keep up the great work! Consistency is key.";

    if (generateNewMessage) {
      let achievementText = '';
      if (newAchievements.length > 0) {
        achievementText = `They just unlocked the achievement(s): ${newAchievements.map(a => `'${a.title}'`).join(', ')}.`;
      }

      const systemPrompt = `You are an encouraging, expert competitive programming coach.
Write a short (2-3 sentence) motivational message for the user.
Be specific, genuine, and energetic. No generic platitudes.
Return ONLY the text of the message.`;

      const userPrompt = `
User: ${handle}
Current Streak: ${streakData.current_streak} days
Current Rating: ${currentRating || 'Unrated'}
Total Solved: ${totalSolved}
${achievementText}
`;

      try {
        motivationMessage = await this.callGemini(systemPrompt, userPrompt, 150);
        this.setMemory(handle, 'last_motivation_message', motivationMessage);
        this.setMemory(handle, 'last_motivation_message_date', now.toString());
      } catch (e) {
        console.error('[MotivationAgent] Failed to generate message:', e);
      }
    }

    return {
      newAchievements,
      motivationMessage,
      streak: streakData.current_streak,
      longestStreak: streakData.longest_streak
    };
  }

  getStatus(handle) {
    const streakData = this.db.getStreak(handle);
    const achievements = this.db.getAchievements(handle);
    const motivationMessage = this.getMemory(handle, 'last_motivation_message') || "Keep pushing your limits! Every problem solved is a step forward.";

    return {
      streak: streakData.current_streak,
      longestStreak: streakData.longest_streak,
      achievements,
      motivationMessage
    };
  }
}
