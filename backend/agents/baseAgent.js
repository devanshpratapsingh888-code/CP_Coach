import * as db from '../db/database.js';

export default class BaseAgent {
  constructor(name, model) {
    this.name = name;
    this.model = model; // 'gemini-2.5-flash' or 'gemini-2.5-pro'
    this.db = db;
  }

  async callGemini(systemPrompt, userPrompt, maxTokens = 1000, responseMimeType = "text/plain") {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not configured in .env");
    }

    let actualModelName = this.model.replace('1.5', '2.5');
    if (!actualModelName.endsWith('-latest') && !actualModelName.includes('2.5')) {
       actualModelName = `${actualModelName}-latest`;
    }

    // Determine target fallbacks
    const modelsToTry = [actualModelName];
    if (actualModelName.includes('flash')) {
      modelsToTry.push('gemini-2.5-flash-lite', 'gemini-flash-latest');
    } else if (actualModelName.includes('pro')) {
      modelsToTry.push('gemini-pro-latest');
    }

    const body = {
      system_instruction: {
        parts: [{ text: systemPrompt }]
      },
      contents: [
        { role: 'user', parts: [{ text: userPrompt }] }
      ],
      generationConfig: { 
        maxOutputTokens: maxTokens,
        temperature: 0.7,
        responseMimeType: responseMimeType
      }
    };

    const makeRequest = async (url) => {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        if (response.status === 429) {
          throw new Error('RATE_LIMIT');
        }
        const errorText = await response.text();
        throw new Error(`Gemini API Error (${response.status}): ${errorText}`);
      }

      const data = await response.json();
      return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    };

    let lastError = null;
    for (const modelName of modelsToTry) {
      const cleanName = modelName.startsWith('models/') ? modelName : `models/${modelName}`;
      const url = `https://generativelanguage.googleapis.com/v1beta/${cleanName}:generateContent?key=${apiKey}`;
      
      try {
        const result = await makeRequest(url);
        return result;
      } catch (err) {
        console.warn(`[${this.name}] Model ${modelName} failed: ${err.message}. Trying next fallback...`);
        lastError = err;
        
        // If rate limited, wait 1.5s
        if (err.message === 'RATE_LIMIT') {
          await new Promise(resolve => setTimeout(resolve, 1500));
        } else {
          // General wait
          await new Promise(resolve => setTimeout(resolve, 300));
        }
      }
    }
    
    throw lastError;
  }

  getMemory(handle, key) {
    return this.db.getMemory(handle, this.name, key);
  }

  setMemory(handle, key, value) {
    const storeValue = typeof value === 'string' ? value : JSON.stringify(value);
    return this.db.setMemory(handle, this.name, key, storeValue);
  }
}
