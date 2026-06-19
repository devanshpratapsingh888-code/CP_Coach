import dotenv from 'dotenv';

dotenv.config();

const port = process.env.PORT || 5000;
const url = `http://localhost:${port}/api/timer/hint/dev8808`;

async function testHint() {
  console.log("Testing backend timer hint endpoint at:", url);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        problemName: 'A. Sum of Digits',
        problemRating: 800,
        problemTags: ['math', 'implementation']
      })
    });
    
    const data = await response.json();
    console.log("Response status:", response.status);
    console.log("Response body:", data);
  } catch (error) {
    console.error("❌ Test request failed:", error.message);
  }
}

testHint();
