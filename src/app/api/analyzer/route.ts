import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { extractTextFromPDF } from '@/lib/pdf';
import { analyzeSyllabusAndPYQGemini, getEffectiveGeminiKey } from '@/lib/gemini';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const topics = await db.syllabusTopic.findMany({
    where: { userId: user.userId },
    orderBy: { frequency: 'desc' },
  });

  return NextResponse.json({ topics });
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

    const formData = await req.formData();
    const syllabusFile = formData.get('syllabus') as File | null;
    // Multiple PYQ files can be attached under the same 'pyq' field name
    const pyqFiles = formData.getAll('pyq').filter((f): f is File => f instanceof File && f.size > 0);
    const rawSyllabusText = (formData.get('syllabusText') as string) || '';
    const rawPyqText = (formData.get('pyqText') as string) || '';

    let syllabusText = rawSyllabusText;
    let pyqText = rawPyqText;

    if (syllabusFile && syllabusFile.size > 0) {
      const buffer = Buffer.from(await syllabusFile.arrayBuffer());
      syllabusText = await extractTextFromPDF(buffer);
    }

    if (pyqFiles.length > 0) {
      const extractedTexts = await Promise.all(
        pyqFiles.map(async (file) => {
          const buffer = Buffer.from(await file.arrayBuffer());
          return extractTextFromPDF(buffer);
        })
      );
      // Combine text from all uploaded PYQ PDFs (plus any pasted text) so the
      // AI analyzer sees the full set of previous year questions together.
      pyqText = [...extractedTexts, rawPyqText].filter((t) => t && t.trim()).join('\n\n---\n\n');
    }

    if (!syllabusText.trim()) {
      return NextResponse.json({ error: 'Please provide a syllabus PDF or enter syllabus text.' }, { status: 400 });
    }

    const aiResult = await analyzeSyllabusAndPYQGemini(syllabusText, pyqText, apiKey);
    const extractedTopics = aiResult.topics || [];

    await db.syllabusTopic.deleteMany({
      where: { userId: user.userId },
    });

    const created = await Promise.all(
      extractedTopics.map((t: any) =>
        db.syllabusTopic.create({
          data: {
            userId: user.userId,
            topicName: t.topicName,
            frequency: Number(t.frequency) || 1,
            priority: ['HIGH', 'MEDIUM', 'LOW'].includes(t.priority?.toUpperCase())
              ? t.priority.toUpperCase()
              : 'MEDIUM',
            category: t.category || 'Core Subject',
          },
        })
      )
    );

    return NextResponse.json({ success: true, count: created.length, topics: created });
  } catch (error: any) {
    console.error('Analyzer route error:', error);
    return NextResponse.json({ error: error.message || 'Failed to analyze syllabus.' }, { status: 500 });
  }
}
