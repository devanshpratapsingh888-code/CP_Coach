/**
 * Frontend API utilities for communicating with Express backend.
 */

const BASE_URL = 'http://localhost:5000/api';

/**
 * Fetch Codeforces submission metadata
 */
export async function fetchSubmissionMeta(handle, submissionId) {
  const response = await fetch(`${BASE_URL}/review/submission/${encodeURIComponent(handle)}/${encodeURIComponent(submissionId)}`);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Failed to fetch submission details');
  }
  return data;
}

/**
 * Send code payload to backend for Gemini review analysis
 */
export async function analyzeCode(payload) {
  const response = await fetch(`${BASE_URL}/review/analyze`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Failed to analyze code');
  }
  return data;
}

/**
 * Fetch ML performance prediction for a handle
 */
export async function fetchPrediction(handle, targetRating = null, forecastContests = 10) {
  const response = await fetch(`${BASE_URL}/predict/${encodeURIComponent(handle)}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ targetRating, forecastContests })
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Failed to fetch predictions');
  }
  return data;
}

// --- V5 COACH MULTI-AGENT ENDPOINTS ---

export async function initializeCoach(handle) {
  const response = await fetch(`${BASE_URL}/coach/init/${encodeURIComponent(handle)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Failed to initialize coach');
  return data;
}

export async function sendChatMessage(handle, message, sessionContext = {}) {
  const response = await fetch(`${BASE_URL}/coach/chat/${encodeURIComponent(handle)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, sessionContext })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Failed to send message');
  return data;
}

export async function generatePlan(handle, preferences) {
  const response = await fetch(`${BASE_URL}/coach/plan/${encodeURIComponent(handle)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(preferences)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Failed to generate plan');
  return data;
}

export async function completeTask(handle, taskId) {
  const response = await fetch(`${BASE_URL}/coach/plan/${encodeURIComponent(handle)}/task/${encodeURIComponent(taskId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' }
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Failed to complete task');
  return data;
}

export async function getMotivation(handle) {
  const response = await fetch(`${BASE_URL}/coach/motivation/${encodeURIComponent(handle)}`);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Failed to get motivation');
  return data;
}

/**
 * Fetch public share data for a handle
 */
export async function fetchShareData(handle) {
  const response = await fetch(`${BASE_URL}/share/${encodeURIComponent(handle)}/data`);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Failed to fetch share data');
  }
  return data;
}

/**
 * Get the API URL for the share card PNG image
 */
export function getShareCardUrl(handle) {
  return `${BASE_URL}/share/${encodeURIComponent(handle)}/card.png`;
}

