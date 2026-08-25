import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { getEffectiveGeminiKey } from '@/lib/gemini';

function maskApiKey(key: string): string {
  if (!key || key.length < 8) return '••••••••';
  const firstFour = key.slice(0, 4);
  const lastFour = key.slice(-4);
  return `${firstFour}••••••••${lastFour}`;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const settings = await db.userSettings.findUnique({
    where: { userId: user.userId },
  });

  const effectiveKey = await getEffectiveGeminiKey(user.userId);
  const source = settings?.geminiApiKey ? 'DATABASE' : process.env.GEMINI_API_KEY ? 'ENVIRONMENT' : 'NONE';

  return NextResponse.json({
    keyConfigured: Boolean(effectiveKey),
    maskedKey: effectiveKey ? maskApiKey(effectiveKey) : null,
    source,
  });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { geminiApiKey } = await req.json();

    const updated = await db.userSettings.upsert({
      where: { userId: user.userId },
      update: { geminiApiKey: geminiApiKey?.trim() || null },
      create: { userId: user.userId, geminiApiKey: geminiApiKey?.trim() || null },
    });

    const effectiveKey = await getEffectiveGeminiKey(user.userId);

    return NextResponse.json({
      success: true,
      keyConfigured: Boolean(effectiveKey),
      maskedKey: effectiveKey ? maskApiKey(effectiveKey) : null,
      source: updated.geminiApiKey ? 'DATABASE' : process.env.GEMINI_API_KEY ? 'ENVIRONMENT' : 'NONE',
    });
  } catch (error: any) {
    console.error('Settings update error:', error);
    return NextResponse.json({ error: error.message || 'Failed to update settings.' }, { status: 500 });
  }
}
