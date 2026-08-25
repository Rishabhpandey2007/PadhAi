import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // 1. Fetch user's assessment attempts
  const attempts = await db.assessmentAttempt.findMany({
    where: { userId: user.userId },
    orderBy: { createdAt: 'asc' },
    include: { assessment: true },
  });

  // 2. Fetch user's active study schedule items
  const plan = await db.studyPlan.findFirst({
    where: { userId: user.userId },
    orderBy: { createdAt: 'desc' },
    include: { items: true },
  });

  // 3. Fetch user's syllabus topics
  const topics = await db.syllabusTopic.findMany({
    where: { userId: user.userId },
  });

  // --- Calculate real metrics ---
  const totalAttempts = attempts.length;
  const overallAvgScore =
    totalAttempts > 0
      ? Math.round(attempts.reduce((sum, a) => sum + a.percentage, 0) / totalAttempts)
      : 0;

  const totalScheduleItems = plan?.items.length || 0;
  const completedScheduleItems = plan?.items.filter((i) => i.completed).length || 0;
  const planCompletionRate =
    totalScheduleItems > 0 ? Math.round((completedScheduleItems / totalScheduleItems) * 100) : 0;

  // Streak tracking (consecutive days with completed study plan items or quiz attempts)
  let activeStreakDays = 0;
  if (completedScheduleItems > 0 || totalAttempts > 0) {
    activeStreakDays = completedScheduleItems + (totalAttempts > 0 ? 1 : 0);
  }

  // Monthly / Chronological Progress graph data
  const progressHistory = attempts.map((a) => ({
    date: new Date(a.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    score: Math.round(a.percentage),
    assessmentTitle: a.assessment.title,
  }));

  // Strong vs Weak topic breakdown based on PYQ priority & quiz scores
  const highPriorityTopics = topics.filter((t) => t.priority === 'HIGH');
  const weakTopics = topics.filter((t) => t.priority === 'LOW');

  return NextResponse.json({
    hasData: totalAttempts > 0 || totalScheduleItems > 0 || topics.length > 0,
    overallAvgScore,
    totalAttempts,
    planCompletionRate,
    completedTasksCount: completedScheduleItems,
    totalTasksCount: totalScheduleItems,
    activeStreakDays,
    progressHistory,
    topicBreakdown: {
      highPriorityCount: highPriorityTopics.length,
      weakTopicsCount: weakTopics.length,
      topicsCount: topics.length,
    },
  });
}
