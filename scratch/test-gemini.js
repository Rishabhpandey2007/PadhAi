const { GoogleGenerativeAI } = require('@google/generative-ai');

async function testKey(apiKey, modelName) {
  console.log(`\n--- Testing model: ${modelName} ---`);
  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: modelName });
    const result = await model.generateContent('Hello');
    const response = await result.response;
    console.log('SUCCESS:', response.text());
  } catch (err) {
    console.error('ERROR Message:', err.message);
    if (err.status) console.error('Status Code:', err.status);
  }
}

async function listModels(apiKey) {
  console.log('\n--- Listing Models ---');
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    const data = await res.json();
    console.log('List models response:', JSON.stringify(data, null, 2));
  } catch (err) {
    console.error('List models error:', err);
  }
}

async function main() {
  const keyRaw = process.env.GEMINI_API_KEY;
  
  await listModels(keyRaw);
  await testKey(keyRaw, 'gemini-3.5-flash-lite');
  await testKey(keyRaw, 'gemini-2.5-flash');
}

main();
