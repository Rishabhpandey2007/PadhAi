import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { askAITeacherGemini, getEffectiveGeminiKey } from '@/lib/gemini';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const messages = await db.chatMessage.findMany({
    where: { userId: user.userId },
    orderBy: { createdAt: 'asc' },
  });

  return NextResponse.json({ messages });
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

    const { question } = await req.json();

    if (!question || !question.trim()) {
      return NextResponse.json({ error: 'Question cannot be empty.' }, { status: 400 });
    }

    const historyDb = await db.chatMessage.findMany({
      where: { userId: user.userId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    const history = historyDb.reverse().map((msg) => ({
      role: msg.role as 'user' | 'assistant',
      content: msg.content,
    }));

    await db.chatMessage.create({
      data: {
        userId: user.userId,
        role: 'user',
        content: question.trim(),
      },
    });

    const aiAnswer = await askAITeacherGemini(history, question.trim(), apiKey);

    const assistantMessage = await db.chatMessage.create({
      data: {
        userId: user.userId,
        role: 'assistant',
        content: aiAnswer,
      },
    });

    return NextResponse.json({ success: true, message: assistantMessage });
  } catch (error: any) {
    console.error('Chat error:', error);
    return NextResponse.json({ error: error.message || 'AI Teacher failed to respond.' }, { status: 500 });
  }
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await db.chatMessage.deleteMany({
    where: { userId: user.userId },
  });

  return NextResponse.json({ success: true });
}
