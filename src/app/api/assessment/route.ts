import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { extractTextFromPDF } from '@/lib/pdf';
import { generateAssessmentGemini, getEffectiveGeminiKey } from '@/lib/gemini';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const assessments = await db.assessment.findMany({
    where: { userId: user.userId },
    orderBy: { createdAt: 'desc' },
    include: {
      questions: true,
      attempts: {
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  return NextResponse.json({ assessments });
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

    const contentType = req.headers.get('content-type') || '';

    let topicOrText = '';
    let title = 'General Assessment';
    let subject = 'Computer Science';

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file') as File | null;
      title = (formData.get('title') as string) || title;
      subject = (formData.get('subject') as string) || subject;
      const rawText = (formData.get('text') as string) || '';

      if (file && file.size > 0) {
        const buffer = Buffer.from(await file.arrayBuffer());
        topicOrText = await extractTextFromPDF(buffer);
      } else {
        topicOrText = rawText;
      }
    } else {
      const body = await req.json();
      topicOrText = body.text || body.topic || '';
      title = body.title || title;
      subject = body.subject || subject;
    }

    if (!topicOrText.trim()) {
      return NextResponse.json({ error: 'Please provide text, a topic name, or a PDF file.' }, { status: 400 });
    }

    const aiAssessment = await generateAssessmentGemini(topicOrText, title, subject, apiKey);
    const questionsList = aiAssessment.questions || [];

    const assessment = await db.assessment.create({
      data: {
        userId: user.userId,
        title: aiAssessment.title || title,
        subject: aiAssessment.subject || subject,
        questions: {
          create: questionsList.map((q: any) => ({
            type: ['MCQ', 'SHORT', 'LONG'].includes(q.type) ? q.type : 'MCQ',
            questionText: q.questionText,
            optionsJson: Array.isArray(q.options) ? JSON.stringify(q.options) : null,
            answer: q.answer || '',
            explanation: q.explanation || '',
            difficulty: ['EASY', 'MEDIUM', 'HARD'].includes(q.difficulty) ? q.difficulty : 'MEDIUM',
          })),
        },
      },
      include: {
        questions: true,
      },
    });

    return NextResponse.json({ success: true, assessment });
  } catch (error: any) {
    console.error('Assessment generation error:', error);
    return NextResponse.json({ error: error.message || 'Failed to generate assessment.' }, { status: 500 });
  }
}
