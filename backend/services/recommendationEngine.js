/**
 * Smart Recommendation Engine for Codeforces Coach
 */

export function generateRecommendations(userStats, solvedSet, problemPool) {
  const { comfortRating, weakTags, attemptedTags, attemptedProblems } = userStats;

  // 1. Build solved count map and find max solved count among candidate problems
  const solvedCountsMap = new Map();
  if (problemPool && problemPool.problemStatistics) {
    problemPool.problemStatistics.forEach(s => {
      const key = `${s.contestId}-${s.index}`;
      solvedCountsMap.set(key, s.solvedCount);
    });
  }

  // 2. Identify candidates and find max solved count in candidate pool
  let maxCandidateSolvedCount = 1;
  const candidateProblems = [];

  if (problemPool && problemPool.problems) {
    problemPool.problems.forEach(p => {
      const pId = `${p.contestId}-${p.index}`;
      
      // Skip already solved problems
      if (solvedSet.has(pId)) return;
      // Skip problems without rating (since difficulty fit is essential)
      if (!p.rating) return;

      const solvedCount = solvedCountsMap.get(pId) || 0;
      if (solvedCount > maxCandidateSolvedCount) {
        maxCandidateSolvedCount = solvedCount;
      }
      candidateProblems.push(p);
    });
  }

  // Helper to score a candidate problem under a specific configuration
  const scoreProblem = (p, isStretch = false, isExplore = false) => {
    const pId = `${p.contestId}-${p.index}`;
    const pTags = p.tags || [];

    // A. tagRelevanceScore (0-1)
    let tagRelevance = 0.2;
    const hasWeakTag = pTags.some(t => weakTags.includes(t));
    const hasNewTag = pTags.some(t => !attemptedTags.has(t));

    if (hasWeakTag) {
      tagRelevance = 1.0;
    } else if (hasNewTag) {
      tagRelevance = 0.7;
    } else if (pTags.length > 0) {
      tagRelevance = 0.2; // tried and not weak (strong)
    }

    // B. difficultyFitScore (0-1)
    let difficultyFit = 0.1;
    let targetMin, targetMax, center;

    if (isStretch) {
      // Stretch targets slightly above comfort zone (+350 to +600)
      targetMin = comfortRating + 350;
      targetMax = comfortRating + 600;
      center = comfortRating + 475;
    } else if (isExplore) {
      // Explore targets a comfortable rating range (+0 to +250) for testing new tags
      targetMin = comfortRating;
      targetMax = comfortRating + 250;
      center = comfortRating + 125;
    } else {
      // Focus targets the ideal range (+100 to +350)
      targetMin = comfortRating + 100;
      targetMax = comfortRating + 350;
      center = comfortRating + 225;
    }

    if (p.rating >= targetMin && p.rating <= targetMax) {
      const width = targetMax - center; // 125 for focus/stretch, 125 for explore
      const dist = Math.abs(p.rating - center);
      difficultyFit = 1.0 - (dist / width) * 0.6; // Scale between 1.0 (center) and 0.4 (edges)
    } else {
      difficultyFit = 0.1;
    }

    // C. popularityScore (0-1)
    const solvedCount = solvedCountsMap.get(pId);
    const popularity = solvedCount !== undefined 
      ? (solvedCount / maxCandidateSolvedCount) 
      : 0.5;

    // D. recencyPenalty (0-1)
    let recencyPenalty = 1.0;
    if (attemptedProblems.has(pId)) {
      recencyPenalty = 0.3; // attempted but not AC
    }

    // Weighted Score
    const score = (tagRelevance * 0.35)
                + (difficultyFit * 0.30)
                + (popularity * 0.20)
                + (recencyPenalty * 0.15);

    // Dynamic "why recommended" message
    let whyRecommended = "Recommended practice problem";
    if (isExplore) {
      const newTag = pTags.find(t => !attemptedTags.has(t));
      whyRecommended = newTag ? `New topic exposure: ${newTag}` : "Explore new topics";
    } else if (isStretch) {
      whyRecommended = "Stretch challenge to test your limits";
    } else if (hasWeakTag) {
      const weakTag = pTags.find(t => weakTags.includes(t));
      whyRecommended = `Targets your weak ${weakTag} skills`;
    }

    return {
      name: p.name,
      rating: p.rating,
      tags: pTags,
      contestId: p.contestId,
      index: p.index,
      url: `https://codeforces.com/problemset/problem/${p.contestId}/${p.index}`,
      solvedCount: solvedCount || 0,
      score: parseFloat(score.toFixed(3)),
      whyRecommended
    };
  };

  // Grouping candidates based on criteria
  
  // 1. Focus Candidates (has weak tag, rating fits comfort+100 to comfort+350)
  const focusPool = candidateProblems
    .filter(p => p.tags && p.tags.some(t => weakTags.includes(t)) && p.rating >= comfortRating + 100 && p.rating <= comfortRating + 350)
    .map(p => ({ ...scoreProblem(p, false, false), bucket: 'Focus' }))
    .sort((a, b) => b.score - a.score);

  // 2. Stretch Candidates (rating fits comfort+350 to comfort+600)
  const stretchPool = candidateProblems
    .filter(p => p.rating >= comfortRating + 350 && p.rating <= comfortRating + 600)
    .map(p => ({ ...scoreProblem(p, true, false), bucket: 'Stretch' }))
    .sort((a, b) => b.score - a.score);

  // 3. Explore Candidates (has new tag, rating fits comfort to comfort+250)
  const explorePool = candidateProblems
    .filter(p => p.tags && p.tags.some(t => !attemptedTags.has(t)) && p.rating >= comfortRating && p.rating <= comfortRating + 250)
    .map(p => ({ ...scoreProblem(p, false, true), bucket: 'Explore' }))
    .sort((a, b) => b.score - a.score);

  // Fallbacks if pool counts are low
  // If focusPool is empty, fill it with problems containing weak tags with closest rating, or lowest solve rate tags
  let finalFocus = focusPool.slice(0, 7);
  if (finalFocus.length < 7) {
    const backupFocus = candidateProblems
      .filter(p => p.tags && p.tags.some(t => weakTags.includes(t)) && !focusPool.some(f => f.contestId === p.contestId && f.index === p.index))
      .map(p => ({ ...scoreProblem(p, false, false), bucket: 'Focus' }))
      .sort((a, b) => b.score - a.score);
    finalFocus = [...finalFocus, ...backupFocus].slice(0, 7);
  }

  let finalStretch = stretchPool.slice(0, 7);
  if (finalStretch.length < 7) {
    const backupStretch = candidateProblems
      .filter(p => p.rating >= comfortRating + 200 && !stretchPool.some(s => s.contestId === p.contestId && s.index === p.index))
      .map(p => ({ ...scoreProblem(p, true, false), bucket: 'Stretch' }))
      .sort((a, b) => b.score - a.score);
    finalStretch = [...finalStretch, ...backupStretch].slice(0, 7);
  }

  let finalExplore = explorePool.slice(0, 6);
  if (finalExplore.length < 6) {
    // Backup: just suggest problems with lowest count/popularity tags or some standard topics
    const backupExplore = candidateProblems
      .filter(p => !explorePool.some(e => e.contestId === p.contestId && e.index === p.index))
      .map(p => ({ ...scoreProblem(p, false, true), bucket: 'Explore' }))
      .sort((a, b) => b.score - a.score);
    finalExplore = [...finalExplore, ...backupExplore].slice(0, 6);
  }

  return {
    focus: finalFocus,
    stretch: finalStretch,
    explore: finalExplore
  };
}
