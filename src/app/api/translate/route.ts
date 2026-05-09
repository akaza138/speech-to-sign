import { NextRequest, NextResponse } from 'next/server';

const SYSTEM_PROMPT = `You are an expert American Sign Language (ASL) linguist specializing in English-to-ASL gloss translation.

Your job is to convert English text into ASL gloss notation — the written representation of ASL signs.

Rules:
1. ASL uses Topic-Comment structure, not English word order
2. Drop articles (a, an, the), most prepositions, and helper verbs (is, am, are, was, were)
3. Use base/root forms of words (no -ing, -ed, -s suffixes unless meaningful)
4. Map synonyms to the most common ASL sign (e.g. "hi", "hey" → "HELLO")
5. Numbers should stay as digits: "three" → "3"
6. IMPORTANT: If the input is "alphabet" or "alphabets", return EXACTLY the 26 letters as individual elements
7. For proper names or words with no direct sign, fingerspell using hyphen notation: "ALEX" → "A-L-E-X"
8. Return ONLY a raw JSON array of gloss tokens in uppercase — no explanation, no markdown, no code fences

Examples:
- "Hello, how are you?" → ["HELLO", "HOW", "YOU"]
- "I am going to the store" → ["ME", "GO", "STORE"]
- "My name is Alex" → ["MY", "NAME", "A-L-E-X"]
- "Thank you very much" → ["THANK-YOU"]
- "I love you" → ["ME", "LOVE", "YOU"]
- "Good morning" → ["GOOD", "MORNING"]
- "alphabets" → ["A","B","C","D","E","F","G","H","I","J","K","L","M","N","O","P","Q","R","S","T","U","V","W","X","Y","Z"]`;

export async function POST(req: NextRequest) {
  try {
    const { text } = await req.json();

    if (!text || typeof text !== 'string' || !text.trim()) {
      return NextResponse.json({ tokens: [] });
    }

    // Use raw fetch instead of SDK to avoid browser-API polyfill issues in Next.js
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': process.env.ANTHROPIC_API_KEY!,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: 'claude-3-5-haiku-20241022',
        max_tokens: 512,
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: 'user',
            content: `Convert this to ASL gloss: "${text.trim()}"`,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      const fs = require('fs');
      const errLog = `[Claude HTTP Error] Status: ${response.status}\nBody: ${errBody}\n\n`;
      fs.appendFileSync('claude_error.log', errLog);
      console.error('[Claude HTTP Error] Status:', response.status);
      console.error('[Claude HTTP Error] Body:', errBody);
      return NextResponse.json({ tokens: [], error: `Claude API ${response.status}`, details: errBody }, { status: response.status });
    }

    const data = await response.json();
    console.log('[Claude API Response Data]:', JSON.stringify(data, null, 2));
    
    const raw: string = data.content?.[0]?.text?.trim() ?? '[]';
    console.log('[Claude raw text response]:', raw);

    // Parse the JSON array Claude returns
    let tokens: string[] = [];
    try {
      // Clean up the response in case Claude adds markdown code blocks
      const cleanRaw = raw.replace(/```json\n?|```/g, '').trim();
      tokens = JSON.parse(cleanRaw);
    } catch (parseErr) {
      console.error('[JSON Parse Error] Raw content:', raw);
      console.error('[JSON Parse Error] Details:', parseErr);
      // Fallback: try to split by commas/newlines if it's not valid JSON
      tokens = raw.split(/[\n,]+/).map(t => t.replace(/[\[\]"']/g, '').trim()).filter(Boolean);
    }

    // Post-process: expand special macro tokens
    tokens = tokens.flatMap((token: string) => {
      const t = token.toUpperCase();
      if (t === 'ALPHABETS' || t === 'ALPHABET') {
        return 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
      }
      if (t === 'NUMBERS' || t === 'DIGITS') {
        return ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
      }
      // Expand fingerspelling notation: "J-O-H-N" → ["J","O","H","N"]
      if (/^[A-Z](-[A-Z])+$/.test(t)) {
        return t.split('-');
      }
      return token;
    });

    console.log('[Final Tokens sent to frontend]:', tokens);
    return NextResponse.json({ tokens });

  } catch (err: any) {
    console.error('[Translate API Route Exception]:', err);
    return NextResponse.json({ tokens: [], error: err.message || String(err) }, { status: 500 });
  }
}
