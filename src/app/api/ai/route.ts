import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { createClient } from '@/lib/supabase/server';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { prompt, roomId, attachmentUrl, attachmentType } = await request.json();

    if (!prompt && !attachmentUrl) {
      return NextResponse.json({ error: 'Prompt or attachment required' }, { status: 400 });
    }

    const contents: any[] = [];

    if (attachmentUrl && attachmentType?.startsWith('image/')) {
      const imgRes = await fetch(attachmentUrl);
      const buffer = await imgRes.arrayBuffer();
      contents.push({
        inlineData: {
          mimeType: attachmentType,
          data: Buffer.from(buffer).toString('base64'),
        },
      });
    }

    contents.push(prompt || 'Describe or analyze this attachment.');

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents,
    });

    const replyText = response.text || 'I could not generate a response.';

    if (roomId) {
      await supabase.from('messages').insert({
        room_id: roomId,
        content: replyText,
        user_id: user.id,
        is_ai: true,
      });
    }

    return NextResponse.json({ reply: replyText });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Failed to generate AI response' },
      { status: 500 }
    );
  }
}
