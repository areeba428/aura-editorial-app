import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const personFile = formData.get('person') as File
    const garmentFile = formData.get('garment') as File

    if (!personFile || !garmentFile) return NextResponse.json({ error: 'Both images required' }, { status: 400 })

    const HF_TOKEN = process.env.HF_TOKEN
    if (!HF_TOKEN) return NextResponse.json({ error: 'HF_TOKEN not configured' }, { status: 500 })

    const personB64 = Buffer.from(await personFile.arrayBuffer()).toString('base64')
    const garmentB64 = Buffer.from(await garmentFile.arrayBuffer()).toString('base64')

    const res = await fetch(
      'https://api-inference.huggingface.co/models/Kwai-Kolors/Kolors-Virtual-Try-On',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${HF_TOKEN}`,
          'Content-Type': 'application/json',
          'x-wait-for-model': 'true',
        },
        body: JSON.stringify({
          inputs: {
            human_image: `data:${personFile.type || 'image/jpeg'};base64,${personB64}`,
            cloth_image: `data:${garmentFile.type || 'image/jpeg'};base64,${garmentB64}`,
          },
        }),
      }
    )

    if (!res.ok) {
      const err = await res.text()
      if (res.status === 503) return NextResponse.json({ error: 'Model loading — please retry in 30 seconds' }, { status: 503 })
      return NextResponse.json({ error: `API error: ${err}` }, { status: res.status })
    }

    const buf = await res.arrayBuffer()
    const b64 = Buffer.from(buf).toString('base64')
    return NextResponse.json({ imageUrl: `data:image/jpeg;base64,${b64}` })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}
