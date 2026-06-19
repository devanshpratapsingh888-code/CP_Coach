import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { getCPCoachDashboard, getComparisonData, getUserSubmissions, getProblemset } from './services/codeforcesService.js';
import { computeComfortRating, computeTagStats } from './utils/dataProcessor.js';
import { generateRecommendations } from './services/recommendationEngine.js';
import { fetchSubmissionCode, reviewCode } from './services/codeReviewService.js';
import { runPrediction } from './services/predictionService.js';
import orchestrator from './orchestrator/coachOrchestrator.js';
import { getStreak, getAchievements } from './db/database.js';
import { generateShareCard } from './services/shareCardService.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Onboarding Cache & nextRank helper
const onboardingCache = new Map();
const ONBOARDING_CACHE_TTL = 30 * 60 * 1000; // 30 minutes

function calculateNextRank(rating) {
  const R = rating || 0;
  if (R < 1200) return { name: 'Pupil', ratingNeeded: 1200, pointsNeeded: 1200 - R };
  if (R < 1400) return { name: 'Specialist', ratingNeeded: 1400, pointsNeeded: 1400 - R };
  if (R < 1600) return { name: 'Expert', ratingNeeded: 1600, pointsNeeded: 1600 - R };
  if (R < 1900) return { name: 'Candidate Master', ratingNeeded: 1900, pointsNeeded: 1900 - R };
  if (R < 2100) return { name: 'Master', ratingNeeded: 2100, pointsNeeded: 2100 - R };
  if (R < 2400) return { name: 'Grandmaster', ratingNeeded: 2400, pointsNeeded: 2400 - R };
  return { name: 'Legendary Grandmaster', ratingNeeded: 3000, pointsNeeded: Math.max(0, 3000 - R) };
}

// Enable CORS for frontend dev server
app.use(cors());
app.use(express.json());

// Log incoming requests
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// GET user stats & coach suggestions
app.get('/api/user/:handle', async (req, res) => {
  const { handle } = req.params;
  if (!handle) {
    return res.status(400).json({ error: 'Handle is required' });
  }

  try {
    const data = await getCPCoachDashboard(handle);
    res.json(data);
  } catch (error) {
    console.error(`Error fetching handle ${handle}:`, error.message);
    
    // Parse error type to send appropriate status
    if (error.message.includes('not found') || error.message.includes('handles:')) {
      return res.status(404).json({ error: `Codeforces handle '${handle}' not found. Please verify the handle.` });
    }
    
    res.status(500).json({ 
      error: 'Failed to retrieve Codeforces data. The Codeforces API might be experiencing heavy load or downtime. Please try again in a moment.' 
    });
  }
});

// GET side-by-side user comparison
app.get('/api/compare', async (req, res) => {
  const { handle1, handle2 } = req.query;
  if (!handle1 || !handle2) {
    return res.status(400).json({ error: 'Both handle1 and handle2 are required' });
  }

  try {
    const data = await getComparisonData(handle1, handle2);
    res.json(data);
  } catch (error) {
    console.error(`Error comparing handles ${handle1} and ${handle2}:`, error.message);
    
    if (error.message.includes('not found') || error.message.includes('handles:')) {
      return res.status(404).json({ error: `One or both of the handles could not be found. Please check their spelling.` });
    }

    res.status(500).json({ 
      error: 'Failed to retrieve comparison data from Codeforces. Please try again.' 
    });
  }
});

// GET user smart recommendations
app.get('/api/recommendations/:handle', async (req, res) => {
  const { handle } = req.params;
  if (!handle) {
    return res.status(400).json({ error: 'Handle is required' });
  }

  try {
    const submissions = await getUserSubmissions(handle);
    const problemPool = await getProblemset();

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

    let weakTagNames = tagStats
      .filter(t => t.solveRate < 50 && t.attempted >= 3)
      .map(t => t.tag);
    
    // Fallback: use top 3 tags with lowest solve rate if no tags are below 50%
    if (weakTagNames.length === 0 && tagStats.length > 0) {
      weakTagNames = tagStats.slice(0, 3).map(t => t.tag);
    }
    
    const attemptedTags = new Set(tagStats.map(t => t.tag));

    const userStats = {
      comfortRating,
      weakTags: weakTagNames,
      attemptedTags,
      attemptedProblems
    };

    const recommendations = generateRecommendations(userStats, solvedSet, problemPool);

    let weakTagsMeta = tagStats
      .filter(t => t.solveRate < 50 && t.attempted >= 3)
      .slice(0, 3)
      .map(t => ({
        tag: t.tag,
        solveRate: t.solveRate
      }));

    // Fallback for meta stats
    if (weakTagsMeta.length === 0 && tagStats.length > 0) {
      weakTagsMeta = tagStats.slice(0, 3).map(t => ({
        tag: t.tag,
        solveRate: t.solveRate
      }));
    }

    res.json({
      focus: recommendations.focus,
      stretch: recommendations.stretch,
      explore: recommendations.explore,
      meta: {
        comfortRating,
        weakTags: weakTagsMeta
      }
    });
  } catch (error) {
    console.error(`Error generating recommendations for ${handle}:`, error.message);
    res.status(500).json({ 
      error: 'Failed to retrieve recommendation data. Codeforces API might be experiencing heavy load.' 
    });
  }
});

// Simple in-memory rate limiter Map (ip -> timestamps[])
const reviewRateLimitMap = new Map();

// GET Codeforces submission metadata
app.get('/api/review/submission/:handle/:submissionId', async (req, res) => {
  const { handle, submissionId } = req.params;
  if (!handle || !submissionId) {
    return res.status(400).json({ error: 'Both handle and submissionId are required' });
  }

  try {
    const meta = await fetchSubmissionCode(handle, submissionId);
    res.json(meta);
  } catch (error) {
    console.error(`Error fetching submission ${submissionId} for ${handle}:`, error.message);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to retrieve submission details from Codeforces.' });
  }
});

// POST analyze user solution with Gemini
app.post('/api/review/analyze', async (req, res) => {
  // 1. IP Rate Limiting (max 5 requests per minute)
  const ip = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress;
  const now = Date.now();
  
  let timestamps = reviewRateLimitMap.get(ip) || [];
  // Filter out timestamps older than 60 seconds
  timestamps = timestamps.filter(t => now - t < 60000);
  
  if (timestamps.length >= 5) {
    return res.status(429).json({ error: 'Too many requests. Please wait a minute.' });
  }
  
  timestamps.push(now);
  reviewRateLimitMap.set(ip, timestamps);

  // 2. Extract and Sanitize Inputs
  let { code, language, problemName, problemTags = [], problemRating, verdict } = req.body;

  if (!code || typeof code !== 'string') {
    return res.status(400).json({ error: 'Please paste a complete solution (min 10 characters).' });
  }

  // Strip null bytes
  code = code.replace(/\0/g, '');

  if (code.length < 10) {
    return res.status(400).json({ error: 'Please paste a complete solution (min 10 characters).' });
  }
  if (code.length > 10000) {
    return res.status(400).json({ error: 'Code exceeds maximum limit of 10,000 characters.' });
  }

  if (Array.isArray(problemTags)) {
    problemTags = problemTags.slice(0, 10); // Limit tag array to 10 items
  } else {
    problemTags = [];
  }

  // 3. Call Review Service
  try {
    const review = await reviewCode({
      code,
      language,
      problemName,
      problemTags,
      problemRating: parseInt(problemRating, 10) || 0,
      verdict
    });
    res.json(review);
  } catch (error) {
    console.error('Code review error:', error.message);
    if (
      error.message.includes('not configured') || 
      error.message.includes('API key not valid') || 
      error.message.includes('API_KEY_INVALID')
    ) {
      return res.status(400).json({ 
        error: 'Google Gemini API key is not configured or is invalid. Please edit your backend/.env file, replace the GEMINI_API_KEY with a valid key, and restart the backend server.' 
      });
    }
    res.status(500).json({ error: 'Review service unavailable. Please try again.' });
  }
});

// Rate limiting Map for predictions (ip -> timestamps[])
const predictRateLimitMap = new Map();

// POST run rating prediction and goal milestone roadmap
app.post('/api/predict/:handle', async (req, res) => {
  // Rate Limit check (max 10 requests per minute)
  const ip = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress;
  const now = Date.now();
  let timestamps = predictRateLimitMap.get(ip) || [];
  timestamps = timestamps.filter(t => now - t < 60000);
  if (timestamps.length >= 10) {
    return res.status(429).json({ error: 'Too many requests. Please wait a minute.' });
  }
  timestamps.push(now);
  predictRateLimitMap.set(ip, timestamps);

  const { handle } = req.params;
  let { targetRating, forecastContests } = req.body;

  if (!handle) {
    return res.status(400).json({ error: 'Handle is required' });
  }

  // Parse and validate parameters
  if (targetRating !== undefined && targetRating !== null) {
    targetRating = parseInt(targetRating, 10);
    if (isNaN(targetRating) || targetRating < 0 || targetRating > 4000) {
      return res.status(400).json({ error: 'Target rating must be an integer between 0 and 4000' });
    }
  } else {
    targetRating = null;
  }

  if (forecastContests !== undefined && forecastContests !== null) {
    forecastContests = parseInt(forecastContests, 10);
    if (isNaN(forecastContests)) {
      forecastContests = 10;
    } else {
      // Clamp to 5-20
      forecastContests = Math.max(5, Math.min(20, forecastContests));
    }
  } else {
    forecastContests = 10;
  }

  try {
    // 1. Fetch user data (cached or fresh)
    const dashboardData = await getCPCoachDashboard(handle);
    const contests = dashboardData.contests || [];

    if (contests.length === 0) {
      return res.status(400).json({ error: 'Need at least 1 rated contest for prediction' });
    }

    // 2. Call prediction service
    const prediction = await runPrediction(contests, targetRating, forecastContests, handle);

    // 3. If target rating is set, generate custom practice roadmap
    if (targetRating && prediction.goalSetting && !prediction.goalSetting.alreadyReached) {
      const currentRating = contests[contests.length - 1].newRating;
      const gap = targetRating - currentRating;
      
      const submissions = await getUserSubmissions(handle);
      const solvedSet = new Set();
      submissions.forEach(sub => {
        if (sub.verdict === 'OK' && sub.problem) {
          solvedSet.add(`${sub.problem.contestId}-${sub.problem.index}`);
        }
      });

      const problemPool = await getProblemset();
      const statsMap = new Map();
      if (problemPool && problemPool.problemStatistics) {
        problemPool.problemStatistics.forEach(s => {
          statsMap.set(`${s.contestId}-${s.index}`, s.solvedCount);
        });
      }

      // Helper function to query problems
      const getRecommendedProblems = (tags, minRating, maxRating, count = 3) => {
        if (!problemPool || !problemPool.problems) return [];

        const candidates = problemPool.problems.filter(p => {
          const pId = `${p.contestId}-${p.index}`;
          if (solvedSet.has(pId)) return false;
          if (!p.rating || p.rating < minRating || p.rating > maxRating) return false;
          if (tags && tags.length > 0) {
            return p.tags && p.tags.some(t => tags.includes(t));
          }
          return true;
        });

        candidates.sort((a, b) => {
          const solvedA = statsMap.get(`${a.contestId}-${a.index}`) || 0;
          const solvedB = statsMap.get(`${b.contestId}-${b.index}`) || 0;
          return solvedB - solvedA;
        });

        return candidates.slice(0, count).map(p => ({
          name: p.name,
          rating: p.rating,
          tags: p.tags,
          contestId: p.contestId,
          index: p.index,
          url: `https://codeforces.com/problemset/problem/${p.contestId}/${p.index}`
        }));
      };

      const weakTags = (dashboardData.weaknesses || []).map(w => w.tag);
      const strongTags = (dashboardData.strengths || []).map(s => s.tag);
      const goalRoadmap = [];

      if (gap <= 200) {
        goalRoadmap.push({
          phaseName: "Consistency Practice",
          description: "Focus on consistency — solve problems at your current level reliably",
          targetDifficulty: `${Math.max(800, currentRating - 100)}–${currentRating + 100}`,
          problems: getRecommendedProblems([], Math.max(800, currentRating - 100), currentRating + 100, 3)
        });
      } else if (gap <= 400) {
        const targetTags = weakTags.length > 0 ? weakTags : ['dp', 'greedy', 'math'];
        targetTags.slice(0, 3).forEach(tag => {
          goalRoadmap.push({
            phaseName: `Focus: ${tag}`,
            description: `Targeting your weak ${tag} skills to close the rating gap`,
            targetDifficulty: `${currentRating}–${targetRating}`,
            problems: getRecommendedProblems([tag], currentRating, targetRating, 3)
          });
        });
      } else {
        // gap > 400
        const p1Max = currentRating + Math.round(0.3 * gap);
        const p2Max = currentRating + Math.round(0.7 * gap);
        
        goalRoadmap.push({
          phaseName: "Phase 1: Strengthen Weak Areas",
          description: `Tackle unsolved problems in your weak topics: ${weakTags.slice(0, 3).join(', ') || 'dp, greedy'}`,
          targetDifficulty: `${currentRating}–${p1Max}`,
          problems: getRecommendedProblems(weakTags.length > 0 ? weakTags : ['dp', 'greedy', 'graphs'], currentRating, p1Max, 3)
        });

        goalRoadmap.push({
          phaseName: "Phase 2: Level Up Core Strengths",
          description: `Push yourself on harder versions of your strong topics: ${strongTags.slice(0, 3).join(', ') || 'math, implementation'}`,
          targetDifficulty: `${p1Max + 100}–${p2Max}`,
          problems: getRecommendedProblems(strongTags.length > 0 ? strongTags : ['math', 'implementation', 'strings'], p1Max + 100, p2Max, 3)
        });

        goalRoadmap.push({
          phaseName: "Phase 3: Advanced Target Prep",
          description: `Master advanced concepts to reach your target rating of ${targetRating}`,
          targetDifficulty: `${p2Max + 100}–${targetRating}`,
          problems: getRecommendedProblems(['fft', 'flows', 'geometry', 'string suffix structures', 'data structures', 'graphs', 'math', 'dp'], p2Max + 100, targetRating, 3)
        });
      }

      prediction.goalSetting.roadmap = goalRoadmap;
    }

    res.json(prediction);
  } catch (error) {
    console.error(`Error running prediction for ${handle}:`, error.message);
    res.status(500).json({ error: 'Prediction failed', detail: error.message });
  }
});

// GET custom practice roadmap based on custom difficulty
app.get('/api/user/:handle/roadmap', async (req, res) => {
  const { handle } = req.params;
  const minRating = parseInt(req.query.minRating, 10) || 800;
  const maxRating = parseInt(req.query.maxRating, 10) || 3500;
  
  if (!handle) {
    return res.status(400).json({ error: 'Handle is required' });
  }

  try {
    const dashboardData = await getCPCoachDashboard(handle);
    const submissions = await getUserSubmissions(handle);
    const problemPool = await getProblemset();
    
    const solvedProblems = new Set();
    submissions.forEach(sub => {
      if (sub.verdict === 'OK' && sub.problem) {
        solvedProblems.add(`${sub.problem.contestId}-${sub.problem.index}`);
      }
    });
    
    // weaknesses tags
    const weaknesses = dashboardData.weaknesses || [];
    const tagSummary = dashboardData.stats?.tagSummary || [];
    
    const tagsForRoadmap = weaknesses.length > 0 
      ? weaknesses 
      : tagSummary.slice(0, 3);
      
    const roadmap = [];
    tagsForRoadmap.forEach(w => {
      const tag = w.tag;
      const suggestions = [];
      if (problemPool && problemPool.problems) {
        for (const p of problemPool.problems) {
          const pId = `${p.contestId}-${p.index}`;
          if (
            !solvedProblems.has(pId) &&
            p.tags &&
            p.tags.includes(tag) &&
            p.rating &&
            p.rating >= minRating &&
            p.rating <= maxRating
          ) {
            suggestions.push({
              id: pId,
              name: p.name,
              rating: p.rating,
              tags: p.tags,
              link: `https://codeforces.com/problemset/problem/${p.contestId}/${p.index}`
            });
            if (suggestions.length >= 10) break;
          }
        }
      }
      
      roadmap.push({
        tag,
        solveRate: w.solveRate,
        solvedCount: w.solved !== undefined ? w.solved : (w.solvedCount || 0),
        attemptedCount: w.attempted !== undefined ? w.attempted : (w.attemptedCount || 0),
        targetDifficulty: `${minRating}–${maxRating}`,
        recommendation: `Solve ${Math.max(3, 10 - (w.solved !== undefined ? w.solved : (w.solvedCount || 0)))} more problems at rating ${minRating}–${maxRating}`,
        problems: suggestions
      });
    });
    
    res.json(roadmap);
  } catch (error) {
    console.error(`Error generating roadmap for ${handle}:`, error.message);
  }
});

// Rate limiting map for timer hints (ip -> timestamps[])
const hintRateLimitMap = new Map();

// POST generate lightweight CP hint using Gemini Flash
app.post('/api/timer/hint/:handle', async (req, res) => {
  const ip = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress;
  const now = Date.now();
  let timestamps = hintRateLimitMap.get(ip) || [];
  timestamps = timestamps.filter(t => now - t < 60000);
  
  if (timestamps.length >= 3) {
    return res.status(429).json({ error: 'Too many requests. Limit is 3 hints per minute.' });
  }
  
  timestamps.push(now);
  hintRateLimitMap.set(ip, timestamps);

  const { problemName, problemRating, problemTags = [] } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey === 'your_google_gemini_api_key_here' || apiKey.trim() === '') {
    return res.status(400).json({ error: 'Gemini API key is not configured.' });
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    
    const prompt = `Give a single directional hint for a Competitive Programming problem.
Do NOT reveal the algorithm or solution. Max 3 sentences.

Problem Name: ${problemName || 'Unknown'}
Rating: ${problemRating || 'Unknown'}
Tags: ${problemTags.length > 0 ? problemTags.join(', ') : 'None'}`;

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        maxOutputTokens: 250,
        temperature: 0.7,
        thinkingConfig: {
          thinkingBudget: 0
        }
      }
    });

    const hintText = result.response.text().trim();
    res.json({ hint: hintText });
  } catch (error) {
    console.error('Hint generation error:', error.message);
    res.status(500).json({ error: 'Failed to generate hint. Please try again.' });
  }
});

// --- V5 MULTI-AGENT COACH ROUTES ---

app.post('/api/coach/init/:handle', async (req, res) => {
  try {
    const data = await orchestrator.initializeCoach(req.params.handle);
    res.json(data);
  } catch (error) {
    console.error('Coach init error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/coach/chat/:handle', async (req, res) => {
  const ip = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress;
  const now = Date.now();
  let timestamps = predictRateLimitMap.get(ip) || [];
  timestamps = timestamps.filter(t => now - t < 60000);
  if (timestamps.length >= 20) return res.status(429).json({ error: 'Too many requests' });
  timestamps.push(now);
  predictRateLimitMap.set(ip, timestamps);

  try {
    const { message, sessionContext } = req.body;
    const data = await orchestrator.handleConversation(req.params.handle, message, sessionContext);
    res.json(data);
  } catch (error) {
    console.error('Coach chat error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/coach/plan/:handle', async (req, res) => {
  try {
    const data = await orchestrator.generateWeeklyPlan(req.params.handle, req.body);
    res.json(data);
  } catch (error) {
    console.error('Coach plan error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.patch('/api/coach/plan/:handle/task/:taskId', async (req, res) => {
  try {
    const data = await orchestrator.markTaskComplete(req.params.handle, req.params.taskId);
    res.json(data);
  } catch (error) {
    console.error('Coach task complete error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/coach/motivation/:handle', async (req, res) => {
  try {
    const data = await orchestrator.motivation.getStatus(req.params.handle);
    res.json(data);
  } catch (error) {
    console.error('Coach motivation error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET share card image
app.get('/api/share/:handle/card.png', async (req, res) => {
  const { handle } = req.params;
  try {
    const dashboard = await getCPCoachDashboard(handle);
    const streakData = getStreak(handle);
    const stats = {
      currentRating: dashboard.profile.rating || 0,
      maxRating: dashboard.profile.maxRating || 0,
      rank: dashboard.profile.rank || 'unrated',
      totalSolved: dashboard.stats.totalSolved || 0,
      contestCount: dashboard.contests.length || 0,
      streak: streakData.current_streak || 0,
      weakTags: dashboard.weaknesses || [],
      strongTags: dashboard.strengths || [],
      ratingHistory: dashboard.contests || []
    };

    const buffer = await generateShareCard(handle, stats);
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(buffer);
  } catch (error) {
    console.error('Error generating share card PNG:', error.message);
    res.status(500).send('Error generating share card');
  }
});

// GET share card data
app.get('/api/share/:handle/data', async (req, res) => {
  const { handle } = req.params;
  try {
    const dashboard = await getCPCoachDashboard(handle);
    const streakData = getStreak(handle);
    const achievements = getAchievements(handle);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.json({
      ...dashboard,
      streak: streakData.current_streak || 0,
      achievements: achievements || []
    });
  } catch (error) {
    console.error('Error fetching share data:', error.message);
    res.status(500).json({ error: 'Failed to retrieve share data' });
  }
});

// GET onboarding data for a handle
app.get('/api/onboarding/:handle', async (req, res) => {
  const { handle } = req.params;
  if (!handle) {
    return res.status(400).json({ error: 'Handle is required' });
  }

  const normalizedHandle = handle.trim().toLowerCase();
  const now = Date.now();

  // Check cache
  if (onboardingCache.has(normalizedHandle)) {
    const cached = onboardingCache.get(normalizedHandle);
    if (now - cached.timestamp < ONBOARDING_CACHE_TTL) {
      return res.json(cached.data);
    }
  }

  try {
    const dashboardData = await getCPCoachDashboard(handle);
    const streakData = getStreak(handle);
    const currentRating = dashboardData.profile.rating || 0;
    const contestCount = dashboardData.contests?.length || 0;
    
    // Classify track: beginner if rating < 800 OR unrated/no contests
    const track = (currentRating < 800 || contestCount === 0) ? 'beginner' : 'experienced';

    // Extract weak and strong tags
    const weakTags = dashboardData.weaknesses && dashboardData.weaknesses.length > 0
      ? dashboardData.weaknesses.map(w => w.tag)
      : (dashboardData.stats?.tagSummary || [])
          .slice()
          .sort((a, b) => a.solveRate - b.solveRate)
          .slice(0, 3)
          .map(t => t.tag);

    const strongTags = dashboardData.strengths && dashboardData.strengths.length > 0
      ? dashboardData.strengths.map(s => s.tag)
      : (dashboardData.stats?.tagSummary || [])
          .slice()
          .sort((a, b) => b.solveRate - a.solveRate)
          .slice(0, 3)
          .map(t => t.tag);

    const nextRank = calculateNextRank(currentRating);

    let keyInsights = [];

    if (track === 'experienced') {
      const userStatsForAgent = {
        currentRating,
        ratingTrend: dashboardData.contests.map(c => c.newRating),
        weakTags: dashboardData.weaknesses || [],
        strongTags: dashboardData.strengths || [],
        totalSolved: dashboardData.stats?.totalSolved || 0,
        recentContests: dashboardData.contests.slice(-5),
        daysSinceLastContest: dashboardData.contests.length > 0
          ? Math.floor((now / 1000 - dashboardData.contests[dashboardData.contests.length - 1].timestamp) / (24 * 3600))
          : null
      };

      let analysis = null;
      const lastAnalysisStr = orchestrator.performance.getMemory(handle, 'last_analysis');

      if (lastAnalysisStr && (now - parseInt(lastAnalysisStr)) < 6 * 60 * 60 * 1000) {
        const cachedAnalysisStr = orchestrator.performance.getMemory(handle, 'latest_analysis_json');
        if (cachedAnalysisStr) {
          try {
            analysis = JSON.parse(cachedAnalysisStr);
          } catch (e) {
            console.error('Failed to parse cached analysis JSON:', e);
          }
        }
      }

      if (!analysis) {
        analysis = await orchestrator.performance.analyze(handle, userStatsForAgent);
        if (analysis) {
          orchestrator.performance.setMemory(handle, 'latest_analysis_json', JSON.stringify(analysis));
        }
      }

      keyInsights = analysis?.keyInsights || [];
    }

    const onboardingData = {
      handle: dashboardData.profile.handle,
      currentRating,
      maxRating: dashboardData.profile.maxRating || 0,
      rank: dashboardData.profile.rank || 'unrated',
      totalSolved: dashboardData.stats?.totalSolved || 0,
      contestCount,
      streak: streakData.current_streak || 0,
      weakTags,
      strongTags,
      track,
      nextRank,
      keyInsights
    };

    // Save in cache
    onboardingCache.set(normalizedHandle, {
      data: onboardingData,
      timestamp: now
    });

    res.json(onboardingData);
  } catch (error) {
    console.error(`Error loading onboarding data for ${handle}:`, error.message);
    res.status(500).json({ error: 'Failed to retrieve onboarding data' });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  res.status(500).json({ error: 'An unexpected server error occurred' });
});

app.listen(PORT, () => {
  console.log(`🚀 AI CP Coach backend server is running on http://localhost:${PORT}`);
});

