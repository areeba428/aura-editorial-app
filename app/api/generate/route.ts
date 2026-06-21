import { NextRequest, NextResponse } from 'next/server'
import { InferenceClient } from '@huggingface/inference'

export async function POST(req: NextRequest) {
  try {
    const { prompt } = await req.json()
    if (!prompt) return NextResponse.json({ error: 'Prompt required' }, { status: 400 })

    const HF_TOKEN = process.env.HF_TOKEN
    if (!HF_TOKEN) return NextResponse.json({ error: 'HF_TOKEN not configured' }, { status: 500 })

    const client = new InferenceClient(HF_TOKEN)
    const image = await client.textToImage({
      provider: 'replicate',
      model: 'black-forest-labs/FLUX.1-schnell',
      inputs: prompt,
      parameters: { num_inference_steps: 4, width: 1024, height: 1024 },
    }, { outputType: 'blob' })

    const buf = await image.arrayBuffer()
    const b64 = Buffer.from(buf).toString('base64')
    return NextResponse.json({ imageUrl: `data:image/jpeg;base64,${b64}` })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}
