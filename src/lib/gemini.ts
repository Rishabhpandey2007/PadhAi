import { GoogleGenerativeAI } from '@google/generative-ai';
import { db } from '@/lib/db';

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.6-flash';

export interface GeminiChatMessage {
  role: 'user' | 'model';
  parts: { text: string }[];
}

/**
 * Retrieve user's saved Gemini API Key from database or fallback to process.env.GEMINI_API_KEY
 */
export async function getEffectiveGeminiKey(userId: string): Promise<string | null> {
  try {
    const userSettings = await db.userSettings.findUnique({
      where: { userId },
    });

    if (userSettings?.geminiApiKey && userSettings.geminiApiKey.trim()) {
      return userSettings.geminiApiKey.trim();
    }
  } catch (err) {
    console.error('Error fetching user settings:', err);
  }

  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()) {
    return process.env.GEMINI_API_KEY.trim();
  }

  return null;
}

/**
 * Universal Google Gemini API wrapper.
 * Connects to Gemini 3.6 Flash with fallbacks.
 */
export async function callGeminiModel(
  promptOrMessages: string | GeminiChatMessage[],
  jsonMode: boolean = false,
  apiKey: string,
  systemInstruction?: string
): Promise<string> {
  if (!apiKey || !apiKey.trim()) {
    throw new Error('Please add your Gemini API key in Settings to use this feature.');
  }

  const tryCall = async (modelName: string) => {
    const genAI = new GoogleGenerativeAI(apiKey.trim());
    const model = genAI.getGenerativeModel({
      model: modelName,
      systemInstruction,
      generationConfig: jsonMode ? { responseMimeType: 'application/json' } : undefined,
    });

    if (typeof promptOrMessages === 'string') {
      const result = await model.generateContent(promptOrMessages);
      const response = await result.response;
      return response.text();
    } else {
      const history = promptOrMessages.slice(0, -1);
      const lastMessage = promptOrMessages[promptOrMessages.length - 1];

      const chat = model.startChat({ history });
      const result = await chat.sendMessage(lastMessage.parts[0].text);
      const response = await result.response;
      return response.text();
    }
  };

  const candidateModels = [GEMINI_MODEL, 'gemini-3.5-flash-lite', 'gemini-2.5-flash'];
  let lastError: any = null;

  for (const modelName of candidateModels) {
    try {
      return await tryCall(modelName);
    } catch (error: any) {
      lastError = error;
      if (
        error?.message?.includes('404') ||
        error?.message?.includes('not found') ||
        error?.message?.includes('deprecated')
      ) {
        console.warn(`Model ${modelName} unavailable, trying next candidate...`);
        continue;
      }
      throw error;
    }
  }

  throw lastError || new Error('Failed to query Gemini API.');
}

/**
 * Test Connection helper to verify Gemini API Key validity
 */
export async function testGeminiConnection(apiKey: string): Promise<{ success: boolean; message: string }> {
  if (!apiKey || !apiKey.trim()) {
    return { success: false, message: 'API key cannot be empty.' };
  }

  try {
    const resultText = await callGeminiModel('Hello! Respond with "OK" if you can hear me.', false, apiKey);
    if (resultText && resultText.length > 0) {
      return { success: true, message: 'Connection successful! Gemini API key is valid.' };
    }
    return { success: false, message: 'Received empty response from Gemini API.' };
  } catch (error: any) {
    console.error('Gemini test connection error:', error);
    return {
      success: false,
      message: error?.message || 'Failed to connect to Gemini API. Please check your key.',
    };
  }
}

// 1. Syllabus & PYQ Analyzer Gemini Helper
export async function analyzeSyllabusAndPYQGemini(syllabusText: string, pyqText: string, apiKey: string) {
  const systemPrompt = `You are an expert academic curriculum analyzer. Analyze the provided syllabus text and Previous Year Questions (PYQs).
Identify main topics, calculate estimated frequency based on PYQs, assign priority (HIGH, MEDIUM, LOW), and assign a category.
Return STRICT valid JSON in the following format:
{
  "topics": [
    {
      "topicName": "Recursion & Backtracking",
      "frequency": 8,
      "priority": "HIGH",
      "category": "Data Structures & Algorithms"
    }
  ]
}`;

  const userPrompt = `Syllabus Content:\n${syllabusText.slice(0, 4000)}\n\nPrevious Year Questions Content:\n${pyqText.slice(0, 4000)}`;

  const responseText = await callGeminiModel(userPrompt, true, apiKey, systemPrompt);
  return JSON.parse(responseText);
}

// 2. Adaptive Study Planner Gemini Helper
export async function generateStudyPlanGemini(
  params: {
    examDate: string;
    dailyHours: number;
    topics: { name: string; priority: string }[];
    weakTopics: string[];
  },
  apiKey: string
) {
  const systemPrompt = `You are an AI Study Planner. Create a structured day-by-day study schedule starting from today leading up to the exam date (${params.examDate}).
Focus heavily on weak topics and HIGH priority topics. Allocate daily available study hours (${params.dailyHours} hrs/day).
Return STRICT valid JSON in the following format:
{
  "schedule": [
    {
      "dayNumber": 1,
      "date": "2026-08-24",
      "topic": "Recursion & Tree Traversals",
      "allocatedHours": 2.5,
      "notes": "Focus on base cases and state space trees."
    }
  ]
}`;

  const userPrompt = `Exam Date: ${params.examDate}
Daily Hours: ${params.dailyHours}
All Syllabus Topics: ${JSON.stringify(params.topics)}
Weak Topics Identified by Student: ${JSON.stringify(params.weakTopics)}`;

  const responseText = await callGeminiModel(userPrompt, true, apiKey, systemPrompt);
  return JSON.parse(responseText);
}

// 3. AI Teacher Chat Gemini Helper
export async function askAITeacherGemini(
  history: { role: 'user' | 'assistant'; content: string }[],
  question: string,
  apiKey: string
) {
  const systemPrompt = `You are "Padhai AI Teacher" — an empathetic, encouraging, and highly clear AI tutor.
Break down complex topics into simple analogies, key concepts, step-by-step intuition, and real-world examples.
Format response cleanly in Markdown (bold headings, bullet points, code snippets when relevant). Keep explanations crisp, engaging, and clear.`;

  const formattedHistory: GeminiChatMessage[] = history.map((h) => ({
    role: h.role === 'user' ? 'user' : 'model',
    parts: [{ text: h.content }],
  }));

  formattedHistory.push({
    role: 'user',
    parts: [{ text: question }],
  });

  return await callGeminiModel(formattedHistory, false, apiKey, systemPrompt);
}

// 4. Assessment Generator Gemini Helper
export async function generateAssessmentGemini(
  topicOrText: string,
  title: string,
  subject: string,
  apiKey: string
) {
  const systemPrompt = `You are an AI Test Creator. Generate an exam paper with MCQs, Short Questions, and Long Questions based on the given topic/text.
Return STRICT valid JSON in the following format:
{
  "title": "${title}",
  "subject": "${subject}",
  "questions": [
    {
      "type": "MCQ",
      "questionText": "What is the time complexity of building a heap from an array of size n?",
      "options": ["O(n log n)", "O(n)", "O(n^2)", "O(log n)"],
      "answer": "O(n)",
      "explanation": "Building a heap bottom-up takes linear time O(n).",
      "difficulty": "MEDIUM"
    },
    {
      "type": "SHORT",
      "questionText": "Explain the difference between process and thread.",
      "options": [],
      "answer": "A process has its own independent memory space, whereas threads share the memory space of their parent process.",
      "explanation": "Processes are isolated, threads share heap memory.",
      "difficulty": "EASY"
    }
  ]
}`;

  const userPrompt = `Generate a balanced assessment based on this material:\n${topicOrText.slice(0, 4000)}`;

  const responseText = await callGeminiModel(userPrompt, true, apiKey, systemPrompt);
  return JSON.parse(responseText);
}

// 5. "What Should I Study Now?" Recommender Gemini Helper
export async function getSmartRecommendationGemini(
  data: {
    topics: { topicName: string; priority: string; frequency: number }[];
    attempts: { score: number; total: number; percentage: number }[];
    scheduleItems: { topic: string; completed: boolean }[];
  },
  apiKey: string
) {
  const systemPrompt = `You are Padhai's Smart Academic Recommender. Analyze the user's PYQ topic priorities, recent test scores, and study plan progress.
Recommend EXACTLY ONE single top-priority topic to study RIGHT NOW, explaining why with strong data-backed reasoning.
Return STRICT valid JSON in the following format:
{
  "recommendedTopic": "Dynamic Programming & Knapsack Problem",
  "priorityReason": "High PYQ appearance frequency (9 occurrences) combined with low recent quiz performance (45%).",
  "actionableSteps": [
    "Review basic 0/1 Knapsack recursive formula",
    "Solve 3 medium difficulty MCQs",
    "Complete tomorrow's scheduled study block early"
  ]
}`;

  const userPrompt = `User Data Context:
Syllabus & PYQ Topics: ${JSON.stringify(data.topics)}
Recent Test Performance: ${JSON.stringify(data.attempts)}
Study Plan Progress: ${JSON.stringify(data.scheduleItems.slice(0, 10))}`;

  const responseText = await callGeminiModel(userPrompt, true, apiKey, systemPrompt);
  return JSON.parse(responseText);
}
