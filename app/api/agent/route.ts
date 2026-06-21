import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { prompt, hasPersonImage, hasGarmentImage, tryOnResult } = body

    const NVIDIA_API_KEY = process.env.NVIDIA_API_KEY
    const NVIDIA_MODEL = process.env.NVIDIA_MODEL || 'meta/llama-3.1-8b-instruct'
    if (!NVIDIA_API_KEY) return NextResponse.json({ error: 'NVIDIA_API_KEY not configured' }, { status: 500 })

    const system = `You are an elite AI fashion stylist for Aura Editorial, a luxury digital fashion house. Your tone is sophisticated, warm, and editorial — like a personal stylist at a high-end boutique.

Respond ONLY in valid JSON with this structure:
{
  "shouldTryOn": boolean,
  "message": "your elegant, editorial response (max 80 words)",
  "recommendations": ["tip 1", "tip 2", "tip 3"],
  "intent": "tryon" | "recommendation" | "chat",
  "lookTitle": "A short editorial title for this look (e.g. The Ivory Silhouette)"
}

Rules:
- shouldTryOn=true only when user wants try-on AND both photos uploaded
- If photos missing, ask gracefully in editorial tone
- recommendations: always 3 specific, expert styling tips
- If tryOnResult=true, comment on the generated look and give styling advice
- lookTitle: always provide a poetic editorial name for the look`

    const userContent = [
      `User: "${prompt}"`,
      `Person photo uploaded: ${hasPersonImage}`,
      `Garment photo uploaded: ${hasGarmentImage}`,
      tryOnResult ? 'Try-on was just successfully generated.' : null,
    ].filter(Boolean).join('\n')

    const res = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${NVIDIA_API_KEY}`,
      },
      body: JSON.stringify({
        model: NVIDIA_MODEL,
        max_tokens: 1000,
        temperature: 0.4,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: userContent },
        ],
      }),
    })

    if (!res.ok) {
      const error = await res.text()
      return NextResponse.json({ error: `NVIDIA API error: ${error}` }, { status: res.status })
    }

    const data = await res.json()
    const raw = data.choices?.[0]?.message?.content || '{}'
    try {
      const clean = raw.replace(/```json|```/g, '').trim()
      const parsed = JSON.parse(clean)
      const fallbackRecommendations = [
        'Pair with minimal accessories for an editorial look',
        'Consider texture contrast for depth',
        'Confidence is the finest accessory',
      ]

      return NextResponse.json({
        shouldTryOn: Boolean(parsed.shouldTryOn),
        message: parsed.message || 'How can I assist with your look today?',
        recommendations: Array.isArray(parsed.recommendations) && parsed.recommendations.length >= 3
          ? parsed.recommendations.slice(0, 3)
          : fallbackRecommendations,
        intent: parsed.intent || 'chat',
        lookTitle: parsed.lookTitle || 'The Refined Edit',
      })
    } catch {
      return NextResponse.json({
        shouldTryOn: false,
        message: raw,
        recommendations: ['Pair with minimal accessories for an editorial look', 'Consider texture contrast for depth', 'Confidence is the finest accessory'],
        intent: 'chat',
        lookTitle: 'The Refined Edit',
      })
    }
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}
