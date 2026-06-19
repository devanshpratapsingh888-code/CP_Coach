import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PYTHON_PATH_KEY = 'cf_coach_python_cmd';
// In-memory cache for prediction results: key -> { data, timestamp }
const predictionCache = new Map();
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

// Probe python command on load or first run
let detectedPythonCmd = null;

async function probePythonCommand() {
  if (detectedPythonCmd) return detectedPythonCmd;

  const testCommand = (cmd) => new Promise((resolve) => {
    const child = spawn(cmd, ['--version']);
    child.on('error', () => resolve(false));
    child.on('close', (code) => resolve(code === 0));
  });

  console.log('[PredictionService] Probing Python executable...');
  const hasPython3 = await testCommand('python3');
  if (hasPython3) {
    detectedPythonCmd = 'python3';
    console.log('[PredictionService] Python command configured as: python3');
    return 'python3';
  }

  const hasPython = await testCommand('python');
  if (hasPython) {
    detectedPythonCmd = 'python';
    console.log('[PredictionService] Python command configured as: python');
    return 'python';
  }

  // Fallback to python3 if both fail (let spawn attempt throw error)
  detectedPythonCmd = 'python3';
  console.warn('[PredictionService] Warning: Could not detect python3 or python version. Defaulting to python3.');
  return 'python3';
}

// Perform probe at startup
probePythonCommand().catch(err => {
  console.error('[PredictionService] Failed during python probe:', err.message);
});

/**
 * Run rating prediction using predictor.py
 * @param {Array} ratingsArray - Historical user contest ratings
 * @param {number|null} targetRating - Optional target rating goal
 * @param {number} forecastContests - Number of contests to simulate ahead
 * @param {string} handle - Codeforces handle (used for caching)
 */
export async function runPrediction(ratingsArray, targetRating, forecastContests, handle) {
  const normalizedHandle = handle.trim().toLowerCase();
  const cacheKey = `${normalizedHandle}_${targetRating || 'default'}_${forecastContests}`;
  const now = Date.now();

  // Check cache
  if (predictionCache.has(cacheKey)) {
    const cached = predictionCache.get(cacheKey);
    if (now - cached.timestamp < CACHE_TTL) {
      console.log(`[PredictionService] Returning cached prediction for ${handle}`);
      return cached.data;
    }
  }

  // Resolve path to predictor.py
  const scriptPath = path.resolve(__dirname, '../ml/predictor.py');
  const pythonCmd = await probePythonCommand();

  return new Promise((resolve, reject) => {
    const child = spawn(pythonCmd, [scriptPath]);

    let stdoutData = '';
    let stderrData = '';
    let isFinished = false;

    // Timeout execution after 15 seconds
    const timeoutTimer = setTimeout(() => {
      if (!isFinished) {
        isFinished = true;
        child.kill();
        reject(new Error('Prediction timed out after 15 seconds'));
      }
    }, 15000);

    // Write input JSON to stdin
    const inputPayload = JSON.stringify({
      ratings: ratingsArray,
      targetRating: targetRating || null,
      forecastContests: forecastContests
    });

    child.stdin.write(inputPayload);
    child.stdin.end();

    // Capture stdout
    child.stdout.on('data', (chunk) => {
      stdoutData += chunk;
    });

    // Capture stderr
    child.stderr.on('data', (chunk) => {
      stderrData += chunk;
    });

    child.on('error', (err) => {
      clearTimeout(timeoutTimer);
      if (!isFinished) {
        isFinished = true;
        reject(new Error(`Failed to spawn Python process: ${err.message}`));
      }
    });

    child.on('close', (code) => {
      clearTimeout(timeoutTimer);
      if (isFinished) return;
      isFinished = true;

      if (code !== 0 || stderrData.trim().length > 0) {
        reject(new Error(stderrData.trim() || `Python process exited with code ${code}`));
        return;
      }

      try {
        const parsedResult = JSON.parse(stdoutData);
        if (!parsedResult.success) {
          reject(new Error(parsedResult.error || 'Prediction script execution failed'));
          return;
        }

        // Cache successful response
        predictionCache.set(cacheKey, {
          data: parsedResult,
          timestamp: now
        });

        resolve(parsedResult);
      } catch (err) {
        reject(new Error(`Failed to parse prediction output: ${err.message}. Output was: ${stdoutData}`));
      }
    });
  });
}
