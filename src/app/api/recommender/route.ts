import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { getEffectiveGeminiKey, getSmartRecommendationGemini } from '@/lib/gemini';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const apiKey = await getEffectiveGeminiKey(user.userId);

    const topics = await db.syllabusTopic.findMany({
      where: { userId: user.userId },
      select: { topicName: true, priority: true, frequency: true },
    });

    const attempts = await db.assessmentAttempt.findMany({
      where: { userId: user.userId },
      select: { score: true, total: true, percentage: true },
      take: 5,
    });

    const plan = await db.studyPlan.findFirst({
      where: { userId: user.userId },
      include: { items: true },
    });

    if (!apiKey) {
      return NextResponse.json({
        hasData: false,
        recommendation: {
          recommendedTopic: 'Configure Gemini API Key in Settings',
          priorityReason: 'Please add your Gemini API key in Settings to allow Padhai AI to generate personalized recommendations.',
          actionableSteps: ['Go to Settings module', 'Paste your Gemini API Key', 'Test Connection & Save'],
        },
      });
    }

    if (topics.length === 0 && (!plan || plan.items.length === 0)) {
      return NextResponse.json({
        hasData: false,
        recommendation: {
          recommendedTopic: 'Upload Syllabus & PYQ First',
          priorityReason: 'No syllabus data uploaded yet. Upload your course material in the Syllabus Analyzer module to generate tailored recommendations.',
          actionableSteps: ['Go to Syllabus & PYQ Analyzer module', 'Upload syllabus PDF', 'Generate topic heatmap'],
        },
      });
    }

    const recommendation = await getSmartRecommendationGemini(
      {
        topics: topics.map((t) => ({ topicName: t.topicName, priority: t.priority, frequency: t.frequency })),
        attempts: attempts.map((a) => ({ score: a.score, total: a.total, percentage: a.percentage })),
        scheduleItems: (plan?.items || []).map((i) => ({ topic: i.topic, completed: i.completed })),
      },
      apiKey
    );

    return NextResponse.json({
      hasData: true,
      recommendation,
    });
  } catch (error: any) {
    console.error('Recommender route error:', error);
    return NextResponse.json({ error: error.message || 'Failed to generate recommendation.' }, { status: 500 });
  }
}
