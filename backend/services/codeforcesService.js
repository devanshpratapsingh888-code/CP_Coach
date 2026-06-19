import { processUserData } from '../utils/dataProcessor.js';

// Cache configurations
const USER_CACHE_TTL = 5 * 60 * 1000; // 5 minutes in milliseconds
const PROBLEMS_CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

const userCache = new Map(); // key: handle -> { data, timestamp }
const submissionsCache = new Map(); // key: handle -> { data, timestamp }
let problemsetCache = { data: null, timestamp: 0 };

/**
 * Helper to delay execution (used to prevent hitting Codeforces API limits)
 */
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Robust fetch wrapper with retries and Codeforces status checking
 */
async function fetchCF(url, retries = 3, delayMs = 1000) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url);
      
      if (!response.ok) {
        // If Codeforces returns 503 (temporary overload), retry
        if (response.status === 503 || response.status === 429) {
          if (attempt < retries) {
            await delay(delayMs * attempt);
            continue;
          }
        }
        throw new Error(`Codeforces API HTTP error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      
      if (data.status !== 'OK') {
        throw new Error(data.comment || 'Unknown Codeforces API error');
      }

      return data.result;
    } catch (error) {
      if (attempt === retries) {
        throw error;
      }
      // Wait before retrying
      await delay(delayMs * attempt);
    }
  }
}

/**
 * Fetch and cache the global problemset
 */
export async function getProblemset() {
  const now = Date.now();
  if (problemsetCache.data && (now - problemsetCache.timestamp < PROBLEMS_CACHE_TTL)) {
    return problemsetCache.data;
  }

  try {
    const result = await fetchCF('https://codeforces.com/api/problemset.problems');
    problemsetCache = {
      data: result,
      timestamp: now
    };
    return result;
  } catch (error) {
    // If global problemset fetch fails, fallback to expired cache if available
    if (problemsetCache.data) {
      console.warn("Problemset fetch failed. Falling back to cached data.", error.message);
      return problemsetCache.data;
    }
    throw error;
  }
}

/**
 * Fetch and process all profile details for a given handle
 */
export async function getCPCoachDashboard(handle) {
  const normalizedHandle = handle.trim().toLowerCase();
  const now = Date.now();

  // Check user cache
  if (userCache.has(normalizedHandle)) {
    const cached = userCache.get(normalizedHandle);
    if (now - cached.timestamp < USER_CACHE_TTL) {
      return cached.data;
    }
  }

  // Fetch from Codeforces API sequentially with 500ms gaps to avoid rate limits
  try {
    // 1. Fetch user.info
    const userInfoArray = await fetchCF(`https://codeforces.com/api/user.info?handles=${handle}`);
    if (!userInfoArray || userInfoArray.length === 0) {
      throw new Error(`User with handle '${handle}' not found`);
    }
    const userInfo = userInfoArray[0];
    await delay(500);

    // 2. Fetch user.rating (contest history)
    const userRating = await fetchCF(`https://codeforces.com/api/user.rating?handle=${handle}`);
    await delay(500);

    // 3. Fetch user.status (submissions)
    const userStatus = await fetchCF(`https://codeforces.com/api/user.status?handle=${handle}`);
    submissionsCache.set(normalizedHandle, {
      data: userStatus,
      timestamp: now
    });
    await delay(500);

    // 4. Get cached or fresh problemset list
    const problemset = await getProblemset();

    // Process the data
    const processedData = processUserData(userInfo, userRating, userStatus, problemset);

    // Save in cache
    userCache.set(normalizedHandle, {
      data: processedData,
      timestamp: now
    });

    return processedData;
  } catch (error) {
    // Check if we can fallback to expired cache
    if (userCache.has(normalizedHandle)) {
      console.warn(`Fetch failed for handle '${handle}'. Returning cached data.`, error.message);
      return userCache.get(normalizedHandle).data;
    }
    throw error;
  }
}

/**
 * Fetch and prepare comparison dashboard data for two handles
 */
export async function getComparisonData(handle1, handle2) {
  // Fetch both concurrently, but we should handle the rate limit. 
  // getCPCoachDashboard has serial delays inside, so running them in parallel might trigger 503s.
  // We will run them sequentially.
  const user1 = await getCPCoachDashboard(handle1);
  await delay(1000); // safety gap
  const user2 = await getCPCoachDashboard(handle2);
  
  return {
    user1,
    user2
  };
}

/**
 * Fetch cached or fresh user submissions status
 */
export async function getUserSubmissions(handle) {
  const normalizedHandle = handle.trim().toLowerCase();
  const now = Date.now();

  if (submissionsCache.has(normalizedHandle)) {
    const cached = submissionsCache.get(normalizedHandle);
    if (now - cached.timestamp < USER_CACHE_TTL) {
      return cached.data;
    }
  }

  const userStatus = await fetchCF(`https://codeforces.com/api/user.status?handle=${handle}`);
  submissionsCache.set(normalizedHandle, {
    data: userStatus,
    timestamp: now
  });
  return userStatus;
}

/**
 * V5 specific: get all stats directly needed by the orchestrator
 */
export async function getUserStats(handle) {
  const dashboard = await getCPCoachDashboard(handle);
  const submissions = await getUserSubmissions(handle);

  const currentRating = dashboard.profile.rating || 0;
  const comfortRating = Math.max(800, currentRating - 200);
  const solvedSet = new Set();
  
  if (submissions) {
    submissions.forEach(s => {
      if (s.verdict === 'OK' && s.problem) {
        solvedSet.add(`${s.problem.contestId}-${s.problem.index}`);
      }
    });
  }

  return {
    currentRating,
    totalSolved: solvedSet.size,
    weakTags: dashboard.weaknesses || [],
    comfortRating,
    submissions: submissions || []
  };
}
