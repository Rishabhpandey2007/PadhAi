import Groq from 'groq-sdk';

const GROQ_MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

function getGroqClient() {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error('GROQ_API_KEY is not defined in environment variables.');
  }
  return new Groq({ apiKey });
}

export interface GroqMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/**
 * Universal Groq API wrapper function.
 * All AI capabilities route through this single function.
 */
export async function callGroqModel(
  messages: GroqMessage[],
  jsonMode: boolean = false,
  temperature: number = 0.3
): Promise<string> {
  const groq = getGroqClient();

  try {
    const response = await groq.chat.completions.create({
      model: GROQ_MODEL,
      messages,
      temperature,
      response_format: jsonMode ? { type: 'json_object' } : undefined,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('Received empty response from Groq API.');
    }
    return content;
  } catch (error: any) {
    console.error('Groq API Error:', error);
    throw new Error(error?.message || 'Groq API request failed.');
  }
}

// 1. Syllabus & PYQ Analyzer AI Helper
export async function analyzeSyllabusAndPYQ(syllabusText: string, pyqText: string) {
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

  const responseText = await callGroqModel(
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    true
  );

  return JSON.parse(responseText);
}

// 2. Adaptive Study Planner AI Helper
export async function generateStudyPlan(params: {
  examDate: string;
  dailyHours: number;
  topics: { name: string; priority: string }[];
  weakTopics: string[];
}) {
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

  const responseText = await callGroqModel(
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    true
  );

  return JSON.parse(responseText);
}

// 3. AI Teacher Chat Helper
export async function askAITeacher(history: GroqMessage[], question: string) {
  const systemPrompt = `You are "Padhai AI Teacher" — an empathetic, encouraging, and highly clear AI tutor.
Break down complex topics into simple analogies, key concepts, step-by-step intuition, and real-world examples.
Format response cleanly in Markdown (bold headings, bullet points, code snippets when relevant). Keep explanations crisp, engaging, and clear.`;

  const messages: GroqMessage[] = [
    { role: 'system', content: systemPrompt },
    ...history,
    { role: 'user', content: question }
  ];

  return await callGroqModel(messages, false, 0.5);
}

// 4. Assessment Generator Helper
export async function generateAssessmentAI(topicOrText: string, title: string, subject: string) {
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

  const responseText = await callGroqModel(
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    true
  );

  return JSON.parse(responseText);
}

// 5. "What Should I Study Now?" Recommender Helper
export async function getSmartRecommendation(data: {
  topics: { topicName: string; priority: string; frequency: number }[];
  attempts: { score: number; total: number; percentage: number }[];
  scheduleItems: { topic: string; completed: boolean }[];
}) {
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

  const responseText = await callGroqModel(
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    true
  );

  return JSON.parse(responseText);
}
