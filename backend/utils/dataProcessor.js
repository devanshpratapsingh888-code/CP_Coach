/**
 * Processes Codeforces API data for CP Coach dashboard.
 */
export function processUserData(userInfo, userRating, userStatus, allProblems) {
  // 1. Profile details
  const profile = {
    handle: userInfo.handle,
    avatar: userInfo.titlePhoto || userInfo.avatar,
    rank: userInfo.rank || 'unrated',
    maxRank: userInfo.maxRank || 'unrated',
    rating: userInfo.rating || 0,
    maxRating: userInfo.maxRating || 0,
    country: userInfo.country || 'Unknown',
    contribution: userInfo.contribution || 0,
    organization: userInfo.organization || 'None',
  };

  // 2. Rating History & Contests
  const contests = userRating.map(contest => ({
    contestId: contest.contestId,
    contestName: contest.contestName,
    rank: contest.rank,
    date: new Date(contest.ratingUpdateTimeSeconds * 1000).toLocaleDateString(),
    timestamp: contest.ratingUpdateTimeSeconds,
    oldRating: contest.oldRating,
    newRating: contest.newRating,
    delta: contest.newRating - contest.oldRating,
  }));

  const contestTable = [...contests].reverse();

  // 3. Submissions data processing
  const solvedProblems = new Set(); // Stores 'contestId-index'
  const attemptedProblems = new Set(); // Stores 'contestId-index'
  const verdictCounts = {};
  const difficultyCounts = {};
  const tagStats = {}; // { tag: { solved: Set, attempted: Set, recentSubmissions: [] } }

  // We process submissions from oldest to newest to track recent attempts chronological progress
  const submissionsChronological = [...userStatus].reverse();

  submissionsChronological.forEach(sub => {
    if (!sub.problem || sub.problem.type !== "PROGRAMMING") return;

    const problemId = `${sub.problem.contestId}-${sub.problem.index}`;
    const verdict = sub.verdict || 'UNKNOWN';

    // Track verdict distribution
    verdictCounts[verdict] = (verdictCounts[verdict] || 0) + 1;

    // Track attempts
    attemptedProblems.add(problemId);

    const tags = sub.problem.tags || [];
    tags.forEach(tag => {
      if (!tagStats[tag]) {
        tagStats[tag] = {
          solved: new Set(),
          attempted: new Set(),
          recentSubmissions: []
        };
      }
      tagStats[tag].attempted.add(problemId);
      // Track the 5 most recent submissions for this tag
      tagStats[tag].recentSubmissions.push(verdict === 'OK');
      if (tagStats[tag].recentSubmissions.length > 5) {
        tagStats[tag].recentSubmissions.shift();
      }
    });

    if (verdict === 'OK') {
      solvedProblems.add(problemId);
      tags.forEach(tag => {
        tagStats[tag].solved.add(problemId);
      });

      // Track difficulty count (rating)
      if (sub.problem.rating) {
        difficultyCounts[sub.problem.rating] = (difficultyCounts[sub.problem.rating] || 0) + 1;
      }
    }
  });

  // Calculate tag stats summaries
  const tagSummary = [];
  Object.keys(tagStats).forEach(tag => {
    const attemptedCount = tagStats[tag].attempted.size;
    const solvedCount = tagStats[tag].solved.size;
    const solveRate = attemptedCount > 0 ? (solvedCount / attemptedCount) : 0;
    
    // Check if recent attempts are failing
    const recent = tagStats[tag].recentSubmissions;
    let recentFailing = false;
    if (recent.length >= 3) {
      // If 3 or more of the last 5 attempts are failures, mark as failing
      const failures = recent.filter(ok => !ok).length;
      if (failures >= 3) recentFailing = true;
    }

    tagSummary.push({
      tag,
      attempted: attemptedCount,
      solved: solvedCount,
      solveRate: parseFloat((solveRate * 100).toFixed(1)),
      recentFailing
    });
  });

  // 4. Strengths & Weaknesses
  // Filter: Minimum 5 attempts per tag to qualify
  const qualifiedTags = tagSummary.filter(t => t.attempted >= 5);
  
  // Strength = solve rate > 70% AND solved count >= 5
  const strengths = qualifiedTags
    .filter(t => t.solveRate >= 70 && t.solved >= 5)
    .sort((a, b) => b.solveRate - a.solveRate || b.solved - a.solved)
    .slice(0, 3);

  // Weakness = solve rate < 50% OR most recent attempts are failing
  const weaknesses = qualifiedTags
    .filter(t => t.solveRate < 50 || t.recentFailing)
    .sort((a, b) => a.solveRate - b.solveRate || b.attempted - a.attempted)
    .slice(0, 3);

  // 5. Activity Heatmap
  const activityMap = {};
  const oneYearAgo = Date.now() - 365 * 24 * 60 * 60 * 1000;
  userStatus.forEach(sub => {
    const timestampMs = sub.creationTimeSeconds * 1000;
    if (timestampMs >= oneYearAgo) {
      // Date in YYYY-MM-DD
      const dateStr = new Date(timestampMs).toISOString().split('T')[0];
      activityMap[dateStr] = (activityMap[dateStr] || 0) + 1;
    }
  });

  // 6. Practice Roadmap
  // Target difficulty = user's max solved difficulty + 100 to +300 (clamped between 800 and 3500)
  let maxSolvedDifficulty = 800;
  userStatus.forEach(sub => {
    if (sub.verdict === 'OK' && sub.problem && sub.problem.rating) {
      if (sub.problem.rating > maxSolvedDifficulty) {
        maxSolvedDifficulty = sub.problem.rating;
      }
    }
  });
  
  if (maxSolvedDifficulty < 800) maxSolvedDifficulty = 800;
  
  const targetMin = Math.max(800, Math.floor((maxSolvedDifficulty + 100) / 100) * 100);
  const targetMax = Math.min(3500, Math.floor((maxSolvedDifficulty + 300) / 100) * 100);

  // Pick up to 3 weak tags for recommendations
  const tagsForRoadmap = weaknesses.length > 0 
    ? weaknesses 
    : tagSummary.sort((a, b) => a.solveRate - b.solveRate).slice(0, 3);

  const roadmap = [];
  tagsForRoadmap.forEach(w => {
    const tag = w.tag;
    const suggestions = [];
    if (allProblems && allProblems.problems) {
      for (const p of allProblems.problems) {
        const pId = `${p.contestId}-${p.index}`;
        // Unsolved, matching tag, and rating in target range
        if (
          !solvedProblems.has(pId) && 
          p.tags && 
          p.tags.includes(tag) && 
          p.rating && 
          p.rating >= targetMin && 
          p.rating <= targetMax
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
      solvedCount: w.solved,
      attemptedCount: w.attempted,
      targetDifficulty: `${targetMin}–${targetMax}`,
      recommendation: `Solve ${Math.max(3, 10 - w.solved)} more problems at rating ${targetMin}–${targetMax}`,
      problems: suggestions
    });
  });

  return {
    profile,
    contests,
    contestTable,
    stats: {
      totalSolved: solvedProblems.size,
      totalSubmissions: userStatus.length,
      verdictCounts,
      difficultyCounts,
      tagSummary: tagSummary.sort((a, b) => b.solved - a.solved),
    },
    strengths,
    weaknesses,
    activityMap,
    roadmap
  };
}

/**
 * Computes comfort rating: weighted average of solved problem ratings,
 * with recent (last 30 days) solves weighted 2x and older solves weighted 1x,
 * capped at the last 100 solved problems.
 */
export function computeComfortRating(submissions) {
  // Filter to OK (AC) submissions with a valid problem rating
  const acSubmissions = submissions
    .filter(sub => sub.verdict === 'OK' && sub.problem && sub.problem.rating)
    .sort((a, b) => b.creationTimeSeconds - a.creationTimeSeconds) // newest first
    .slice(0, 100);

  if (acSubmissions.length === 0) {
    return 800; // Default Codeforces rating floor
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  const thirtyDaysInSeconds = 30 * 24 * 60 * 60;
  
  let weightedSum = 0;
  let totalWeight = 0;

  acSubmissions.forEach(sub => {
    const rating = sub.problem.rating;
    const ageSeconds = nowSeconds - sub.creationTimeSeconds;
    const weight = ageSeconds <= thirtyDaysInSeconds ? 2 : 1;

    weightedSum += rating * weight;
    totalWeight += weight;
  });

  const average = weightedSum / totalWeight;
  return Math.round(average / 100) * 100; // Round to nearest 100
}

/**
 * Computes solve rate details for all tags, sorted by solve rate ascending.
 */
export function computeTagStats(submissions) {
  const tagMap = {}; // tag -> { attempted: Set, solved: Set }

  submissions.forEach(sub => {
    if (!sub.problem || sub.problem.type !== "PROGRAMMING") return;

    const problemId = `${sub.problem.contestId}-${sub.problem.index}`;
    const verdict = sub.verdict || 'UNKNOWN';
    const tags = sub.problem.tags || [];

    tags.forEach(tag => {
      if (!tagMap[tag]) {
        tagMap[tag] = {
          attempted: new Set(),
          solved: new Set()
        };
      }

      tagMap[tag].attempted.add(problemId);
      if (verdict === 'OK') {
        tagMap[tag].solved.add(problemId);
      }
    });
  });

  const tagSummary = Object.keys(tagMap).map(tag => {
    const attemptedCount = tagMap[tag].attempted.size;
    const solvedCount = tagMap[tag].solved.size;
    const solveRate = attemptedCount > 0 ? (solvedCount / attemptedCount) : 0;
    
    return {
      tag,
      attempted: attemptedCount,
      solved: solvedCount,
      solveRate: parseFloat((solveRate * 100).toFixed(1))
    };
  });

  // Sort by solve rate ascending (lowest first, meaning weakest first)
  return tagSummary.sort((a, b) => a.solveRate - b.solveRate);
}

