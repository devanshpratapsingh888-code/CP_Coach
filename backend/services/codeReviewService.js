import { GoogleGenerativeAI } from '@google/generative-ai';
import { getUserSubmissions } from './codeforcesService.js';

/**
 * Fetch the metadata of a specific Codeforces submission from the last 50 submissions
 */
export async function fetchSubmissionCode(handle, submissionId) {
  const submissions = await getUserSubmissions(handle);
  const targetId = parseInt(submissionId, 10);

  const sub = submissions.find(s => s.id === targetId);

  if (!sub) {
    throw new Error(`Submission #${submissionId} not found in the last 50 submissions for handle '${handle}'`);
  }

  // Codeforces API does NOT return the source code, so we return metadata and mark codeFetchable: false
  return {
    problemName: sub.problem?.name || "Unknown",
    tags: sub.problem?.tags || [],
    rating: sub.problem?.rating || 0,
    verdict: sub.verdict || "UNKNOWN",
    language: sub.programmingLanguage || "C++",
    contestId: sub.problem?.contestId || 0,
    index: sub.problem?.index || "",
    submissionId: sub.id,
    codeFetchable: false
  };
}

/**
 * Strip markdown fences ```json ... ``` from response
 */
function stripMarkdownFences(text) {
  let cleaned = text.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.slice(7);
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.slice(3);
  }
  if (cleaned.endsWith('```')) {
    cleaned = cleaned.slice(0, -3);
  }
  return cleaned.trim();
}

/**
 * Defensively validate and fill in default keys to prevent frontend crashes
 */
function validateJSONReview(data) {
  if (!data || typeof data !== 'object') {
    throw new Error("Response is not a valid JSON object");
  }
  if (!data.summary || typeof data.summary !== 'string') {
    data.summary = "Overall analysis completed.";
  }
  if (!data.verdict || !['GOOD', 'NEEDS_WORK', 'CRITICAL_ISSUES'].includes(data.verdict)) {
    data.verdict = "NEEDS_WORK";
  }
  if (!data.complexity || typeof data.complexity !== 'object') {
    data.complexity = { time: "O(?)", space: "O(?)", isOptimal: false, optimalWouldBe: null };
  }
  if (!Array.isArray(data.issues)) {
    data.issues = [];
  } else {
    data.issues.forEach(issue => {
      if (!issue.severity) issue.severity = "warning";
      if (!issue.category) issue.category = "other";
      if (!issue.title) issue.title = "Issue identified";
      if (!issue.description) issue.description = "Code correction recommended.";
      if (issue.lineHint === undefined) issue.lineHint = null;
      if (!issue.fix) issue.fix = "";
    });
  }
  if (!Array.isArray(data.patterns)) {
    data.patterns = [];
  }
  if (!Array.isArray(data.cpPitfalls)) {
    data.cpPitfalls = [];
  }
  if (!data.readability || typeof data.readability !== 'object') {
    data.readability = { score: 5, positives: [], improvements: [] };
  } else {
    if (typeof data.readability.score !== 'number') data.readability.score = 5;
    if (!Array.isArray(data.readability.positives)) data.readability.positives = [];
    if (!Array.isArray(data.readability.improvements)) data.readability.improvements = [];
  }
}

/**
 * Send source code to Gemini API and parse structured CP report
 */
export async function reviewCode(payload) {
  const { code, language, problemName, problemTags = [], problemRating, verdict } = payload;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_google_gemini_api_key_here' || apiKey.trim() === '') {
    throw new Error("GEMINI_API_KEY is not configured. Please add a valid Google Gemini API key to your backend/.env file.");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const modelsToTry = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-flash-latest'];

  const callGenerativeAI = async (promptText, temp) => {
    let lastError = null;
    for (const modelName of modelsToTry) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent({
          contents: [{ role: 'user', parts: [{ text: promptText }] }],
          generationConfig: {
            temperature: temp,
            maxOutputTokens: 8192,
            responseMimeType: "application/json"
          }
        });
        return result;
      } catch (err) {
        console.warn(`[CodeReviewService] Model ${modelName} failed: ${err.message}. Trying next fallback...`);
        lastError = err;
        await new Promise(resolve => setTimeout(resolve, 300));
      }
    }
    throw lastError;
  };

  const prompt = `You are an expert competitive programming coach reviewing a solution.
Respond ONLY in valid JSON. No markdown, no explanation outside JSON.
Problem context:

Problem: ${problemName || "Unknown"}
Tags: ${problemTags.length > 0 ? problemTags.join(", ") : "Unknown"}
Difficulty rating: ${problemRating || "Unknown"}
Language: ${language}
Judge verdict: ${verdict || "Not provided"}

Source code:
\`\`\`${language}
${code}
\`\`\`

Return this exact JSON structure:
{
  "summary": "2-3 sentence overall assessment",
  "verdict": "GOOD" | "NEEDS_WORK" | "CRITICAL_ISSUES",
  "complexity": {
    "time": "O(...) — explanation",
    "space": "O(...) — explanation",
    "isOptimal": true | false,
    "optimalWouldBe": "O(...) if not optimal, else null"
  },
  "issues": [
    {
      "severity": "critical" | "warning" | "suggestion",
      "category": "overflow" | "off_by_one" | "modulo" | "complexity" | "pattern" | "style" | "logic" | "edge_case" | "other",
      "title": "short issue title",
      "description": "detailed explanation",
      "lineHint": "rough line reference or null",
      "fix": "concrete fix suggestion or code snippet"
    }
  ],
  "patterns": [
    {
      "detected": "pattern name e.g. BFS, DP on intervals, Two pointers",
      "correct": true | false,
      "suggestion": "alternative pattern if incorrect, else null"
    }
  ],
  "cpPitfalls": [
    {
      "type": "integer_overflow" | "wrong_modulo" | "uninitialized_var" | "off_by_one" | "precision_error" | "stack_overflow" | "other",
      "found": true | false,
      "detail": "explanation if found, else null"
    }
  ],
  "readability": {
    "score": 1-10,
    "positives": ["positive point 1", "positive point 2"],
    "improvements": ["improvement point 1", "improvement point 2"]
  },
  "optimizedApproach": "paragraph describing a better approach if exists, else null",
  "learningTips": ["tip 1", "tip 2", "tip 3"]
}
`;

  try {
    const result = await callGenerativeAI(prompt, 0.2);

    const responseText = result.response.text();
    const cleanedText = stripMarkdownFences(responseText);
    const parsedData = JSON.parse(cleanedText);

    validateJSONReview(parsedData);
    return parsedData;
  } catch (error) {
    console.warn("First review parsing attempt failed. Retrying with a stricter prompt...", error.message);

    const retryPrompt = `You are an expert competitive programming coach. Your previous response failed to parse as valid JSON.
Please return ONLY the valid JSON structure matching the requested schema. No conversational preamble, no markdown formatting fences.

Requested JSON Schema:
{
  "summary": "overall assessment",
  "verdict": "GOOD" | "NEEDS_WORK" | "CRITICAL_ISSUES",
  "complexity": { "time": "O(...)", "space": "O(...)", "isOptimal": true|false, "optimalWouldBe": "O(...)"|null },
  "issues": [ { "severity": "critical"|"warning"|"suggestion", "category": "overflow"|"off_by_one"|"modulo"|"complexity"|"pattern"|"style"|"logic"|"edge_case"|"other", "title": "title", "description": "desc", "lineHint": "line"|null, "fix": "fix" } ],
  "patterns": [ { "detected": "pattern", "correct": true|false, "suggestion": "suggest"|null } ],
  "cpPitfalls": [ { "type": "integer_overflow"|"wrong_modulo"|"uninitialized_var"|"off_by_one"|"precision_error"|"stack_overflow"|"other", "found": true|false, "detail": "explanation"|null } ],
  "readability": { "score": 1-10, "positives": ["..."], "improvements": ["..."] },
  "optimizedApproach": "approach"|null,
  "learningTips": ["..."]
}

Underlying error: ${error.message}

Source code to review:
\`\`\`${language}
${code}
\`\`\`
`;

    try {
      const result = await callGenerativeAI(retryPrompt, 0.1);

      const responseText = result.response.text();
      const cleanedText = stripMarkdownFences(responseText);
      const parsedData = JSON.parse(cleanedText);

      validateJSONReview(parsedData);
      return parsedData;
    } catch (retryError) {
      console.error("Retry of code review failed:", retryError.message);
      throw new Error(`Review generation failed: ${retryError.message}`);
    }
  }
}
