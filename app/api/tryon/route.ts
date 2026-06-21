import { NextRequest, NextResponse } from 'next/server'
import { Client } from '@gradio/client'

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const personFile = formData.get('person') as File
    const garmentFile = formData.get('garment') as File

    if (!personFile || !garmentFile)
      return NextResponse.json({ error: 'Both images required' }, { status: 400 })

    // Connect to the free Kolors Virtual Try-On HuggingFace Space
    const client = await Client.connect('Kwai-Kolors/Kolors-Virtual-Try-On', {
      token: process.env.HF_TOKEN?.trim() as `hf_${string}`,
    })

    // The free public Space is frequently overloaded and rejects requests with
    // "Too many users, please try again later". Retry a few times before failing.
    // fn_index 2 = try-on, positional inputs: [person, garment, seed, randomize]
    const MAX_ATTEMPTS = 4
    let result: any
    let lastErr: unknown
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      try {
        result = await client.predict(2, [personFile, garmentFile, 42, true])
        break
      } catch (e: any) {
        lastErr = e
        const m = (e?.message || String(e)).toLowerCase()
        const transient = m.includes('too many users') || m.includes('queue') || m.includes('try again')
        console.warn(`Try-on attempt ${attempt}/${MAX_ATTEMPTS} failed:`, e?.message || e)
        if (!transient || attempt === MAX_ATTEMPTS) throw e
        await new Promise(r => setTimeout(r, attempt * 4000))
      }
    }
    if (!result) throw lastErr ?? new Error('Try-on failed')

    // Outputs are [Result image, Seed used, Response message].
    const data = result.data as any[]
    const output = data[0]
    const seedUsed = data[1]
    const responseMsg = data[2]
    console.log('Try-on model response:', { seedUsed, responseMsg })

    // The Space returns the unchanged person image + a message when it cannot
    // perform the swap (e.g. no human detected, GPU quota). Surface that.
    if (typeof responseMsg === 'string' && /try again|error|fail|quota|detect|invalid/i.test(responseMsg)) {
      return NextResponse.json({ error: responseMsg }, { status: 502 })
    }

    // If it's a URL string, fetch and base64 it
    let imageUrl: string
    if (typeof output === 'string') {
      const imgRes = await fetch(output)
      const buf = await imgRes.arrayBuffer()
      imageUrl = `data:image/jpeg;base64,${Buffer.from(buf).toString('base64')}`
    } else if (output?.url) {
      const imgRes = await fetch(output.url)
      const buf = await imgRes.arrayBuffer()
      imageUrl = `data:image/jpeg;base64,${Buffer.from(buf).toString('base64')}`
    } else {
      throw new Error('Unexpected output format from model')
    }

    return NextResponse.json({ imageUrl, responseMsg, seedUsed })
  } catch (err: any) {
    console.error('Try-on error:', err)
    const raw = (err?.message || (typeof err === 'string' ? err : '') || 'Something went wrong').replace(/^'|'$/g, '')
    const overloaded = /too many users|queue|try again/i.test(raw)
    const msg = overloaded
      ? 'The free try-on server is overloaded right now. Please wait a moment and try again.'
      : raw
    return NextResponse.json({ error: msg }, { status: overloaded ? 503 : 500 })
  }
}