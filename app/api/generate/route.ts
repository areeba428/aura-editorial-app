import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const { prompt } = await req.json()
    if (!prompt) return NextResponse.json({ error: 'Prompt required' }, { status: 400 })

    const HF_TOKEN = process.env.HF_TOKEN
    if (!HF_TOKEN) return NextResponse.json({ error: 'HF_TOKEN not configured' }, { status: 500 })

    const res = await fetch(
      'https://api-inference.huggingface.co/models/black-forest-labs/FLUX.1-schnell',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${HF_TOKEN}`,
          'Content-Type': 'application/json',
          'x-wait-for-model': 'true',
        },
        body: JSON.stringify({
          inputs: prompt,
          parameters: { num_inference_steps: 4, width: 1024, height: 1024 },
        }),
      }
    )

    if (!res.ok) {
      const err = await res.text()
      if (res.status === 503) return NextResponse.json({ error: 'Model loading — retry in 20 seconds' }, { status: 503 })
      return NextResponse.json({ error: `Generation failed: ${err}` }, { status: res.status })
    }

    const buf = await res.arrayBuffer()
    const b64 = Buffer.from(buf).toString('base64')
    return NextResponse.json({ imageUrl: `data:image/jpeg;base64,${b64}` })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}
