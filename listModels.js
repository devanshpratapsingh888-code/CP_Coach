import { GoogleGenerativeAI } from '@google/generative-ai';
import 'dotenv/config';

async function list() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("No API key found in process.env");
    return;
  }
  console.log("Using API Key starting with:", apiKey.substring(0, 10));
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
  const res = await fetch(url);
  const data = await res.json();
  if (data.error) {
    console.error("Error from API:", data.error);
  } else {
    console.log("Available models count:", data.models ? data.models.length : 0);
    if (data.models) {
      console.log("Models list:");
      data.models.forEach(m => {
        console.log(`- ${m.name} (${m.displayName})`);
      });
    }
  }
}

list().catch(console.error);
