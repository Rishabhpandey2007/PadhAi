import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { generateStudyPlanGemini, getEffectiveGeminiKey } from '@/lib/gemini';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const plan = await db.studyPlan.findFirst({
    where: { userId: user.userId },
    orderBy: { createdAt: 'desc' },
    include: {
      items: {
        orderBy: { dayNumber: 'asc' },
      },
    },
  });

  return NextResponse.json({ plan });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const apiKey = await getEffectiveGeminiKey(user.userId);
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Please add your Gemini API key in Settings to use this feature.' },
        { status: 400 }
      );
    }

    const { examDate, dailyHours, weakTopics } = await req.json();

    if (!examDate || !dailyHours) {
      return NextResponse.json({ error: 'Exam date and daily hours are required.' }, { status: 400 });
    }

    const dbTopics = await db.syllabusTopic.findMany({
      where: { userId: user.userId },
    });

    const topicsFormatted = dbTopics.map((t) => ({
      name: t.topicName,
      priority: t.priority,
    }));

    const aiPlan = await generateStudyPlanGemini(
      {
        examDate,
        dailyHours: Number(dailyHours),
        topics: topicsFormatted.length > 0 ? topicsFormatted : [{ name: 'General Preparation', priority: 'HIGH' }],
        weakTopics: Array.isArray(weakTopics) ? weakTopics : [],
      },
      apiKey
    );

    const scheduleList = aiPlan.schedule || [];

    await db.studyPlan.deleteMany({
      where: { userId: user.userId },
    });

    const newPlan = await db.studyPlan.create({
      data: {
        userId: user.userId,
        examDate,
        dailyHours: Number(dailyHours),
        items: {
          create: scheduleList.map((item: any, idx: number) => ({
            dayNumber: item.dayNumber || idx + 1,
            date: item.date || new Date(Date.now() + idx * 86400000).toISOString().split('T')[0],
            topic: item.topic || 'Revision',
            allocatedHours: Number(item.allocatedHours) || Number(dailyHours),
            notes: item.notes || '',
            completed: false,
          })),
        },
      },
      include: {
        items: true,
      },
    });

    return NextResponse.json({ success: true, plan: newPlan });
  } catch (error: any) {
    console.error('Planner route error:', error);
    return NextResponse.json({ error: error.message || 'Failed to generate study plan.' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { itemId, completed } = await req.json();
    if (!itemId) return NextResponse.json({ error: 'Item ID required' }, { status: 400 });

    const updated = await db.studyScheduleItem.update({
      where: { id: itemId },
      data: { completed: Boolean(completed) },
    });

    return NextResponse.json({ success: true, item: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update item.' }, { status: 500 });
  }
}
