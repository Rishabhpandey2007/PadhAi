import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getEffectiveGeminiKey, testGeminiConnection } from '@/lib/gemini';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json().catch(() => ({}));
    let apiKeyToTest = body.apiKey;

    if (!apiKeyToTest || !apiKeyToTest.trim()) {
      apiKeyToTest = await getEffectiveGeminiKey(user.userId);
    }

    if (!apiKeyToTest) {
      return NextResponse.json({
        success: false,
        message: 'No Gemini API key provided or configured.',
      });
    }

    const testResult = await testGeminiConnection(apiKeyToTest);
    return NextResponse.json(testResult);
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      message: error.message || 'Connection test failed.',
    });
  }
}
