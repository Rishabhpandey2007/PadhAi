import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { assessmentId, answers } = await req.json(); // answers is key-value: { questionId: selectedOptionOrText }

    if (!assessmentId || !answers) {
      return NextResponse.json({ error: 'Assessment ID and answers required.' }, { status: 400 });
    }

    const assessment = await db.assessment.findUnique({
      where: { id: assessmentId },
      include: { questions: true },
    });

    if (!assessment) {
      return NextResponse.json({ error: 'Assessment not found.' }, { status: 404 });
    }

    let score = 0;
    const total = assessment.questions.length;

    assessment.questions.forEach((q) => {
      const userAns = answers[q.id];
      if (userAns && userAns.trim().toLowerCase() === q.answer.trim().toLowerCase()) {
        score += 1;
      }
    });

    const percentage = total > 0 ? (score / total) * 100 : 0;

    const attempt = await db.assessmentAttempt.create({
      data: {
        userId: user.userId,
        assessmentId,
        score,
        total,
        percentage,
        answersJson: JSON.stringify(answers),
      },
    });

    return NextResponse.json({ success: true, attempt });
  } catch (error: any) {
    console.error('Attempt submission error:', error);
    return NextResponse.json({ error: error.message || 'Failed to record attempt.' }, { status: 500 });
  }
}
