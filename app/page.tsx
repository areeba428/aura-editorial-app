'use client'

import { useState, useRef, useEffect } from 'react'

type Tab = 'tryon' | 'generate'
type Message = {
  id: string
  role: 'user' | 'agent'
  text: string
  lookTitle?: string
  recommendations?: string[]
  tryOnImage?: string
  personThumb?: string
  garmentThumb?: string
  loading?: boolean
  loadingText?: string
}

export default function Home() {
  const [tab, setTab] = useState<Tab>('tryon')
  const [messages, setMessages] = useState<Message[]>([{
    id: '0', role: 'agent',
    text: 'Welcome to the Studio. Upload your portrait and a garment, then describe what you\'d like — I\'ll compose the look and offer editorial styling guidance.',
    lookTitle: 'The Aura Experience',
    recommendations: [
      'Say "dress me in this" to trigger a full virtual try-on',
      'Ask "how should I style this?" for editorial recommendations',
      'Try "generate an outfit for a winter gala" for FLUX image creation',
    ],
  }])
  const [prompt, setPrompt] = useState('')
  const [personFile, setPersonFile] = useState<File | null>(null)
  const [garmentFile, setGarmentFile] = useState<File | null>(null)
  const [personPreview, setPersonPreview] = useState<string | null>(null)
  const [garmentPreview, setGarmentPreview] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [fluxPrompt, setFluxPrompt] = useState('')
  const [fluxResult, setFluxResult] = useState<string | null>(null)
  const [fluxLoading, setFluxLoading] = useState(false)
  const [fluxError, setFluxError] = useState('')

  const personRef = useRef<HTMLInputElement>(null)
  const garmentRef = useRef<HTMLInputElement>(null)
  const chatRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => { chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: 'smooth' }) }, [messages])

  const handleUpload = (file: File, type: 'person' | 'garment') => {
    const url = URL.createObjectURL(file)
    if (type === 'person') { setPersonFile(file); setPersonPreview(url) }
    else { setGarmentFile(file); setGarmentPreview(url) }
  }

  const handleDrop = (e: React.DragEvent, type: 'person' | 'garment') => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (file?.type.startsWith('image/')) handleUpload(file, type)
  }

  const sendMessage = async () => {
    const userPrompt = prompt.trim() || 'Try this on me'
    if (!userPrompt && !personFile && !garmentFile) return
    setPrompt('')

    const userMsg: Message = {
      id: Date.now().toString(), role: 'user', text: userPrompt,
      personThumb: personPreview || undefined,
      garmentThumb: garmentPreview || undefined,
    }
    const loadingId = (Date.now() + 1).toString()
    const loadingMsg: Message = { id: loadingId, role: 'agent', text: '', loading: true, loadingText: 'Composing your look...' }
    setMessages(prev => [...prev, userMsg, loadingMsg])
    setIsLoading(true)

    try {
      const agentRes = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: userPrompt, hasPersonImage: !!personFile, hasGarmentImage: !!garmentFile }),
      })
      const agentData = await agentRes.json()
      let tryOnImage: string | undefined
      let finalMsg = agentData.message || 'How can I assist with your look today?'
      let recs = agentData.recommendations || []
      let lookTitle = agentData.lookTitle || 'The Curated Edit'

      if (agentData.shouldTryOn && personFile && garmentFile) {
        setMessages(prev => prev.map(m => m.id === loadingId ? { ...m, loadingText: 'Generating your virtual fit...' } : m))
        const form = new FormData()
        form.append('person', personFile)
        form.append('garment', garmentFile)
        const tryRes = await fetch('/api/tryon', { method: 'POST', body: form })
        const tryData = await tryRes.json()
        if (tryData.imageUrl) {
          tryOnImage = tryData.imageUrl
          const commentRes = await fetch('/api/agent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt: userPrompt, hasPersonImage: true, hasGarmentImage: true, tryOnResult: true }),
          })
          const commentData = await commentRes.json()
          finalMsg = commentData.message || finalMsg
          recs = commentData.recommendations || recs
          lookTitle = commentData.lookTitle || lookTitle
        } else {
          finalMsg = `The try-on model is loading (${tryData.error || 'please retry in 30 seconds'}). Here are styling notes in the meantime:`
        }
      }

      setMessages(prev => prev.map(m =>
        m.id === loadingId ? { ...m, text: finalMsg, lookTitle, recommendations: recs, tryOnImage, loading: false } : m
      ))
    } catch {
      setMessages(prev => prev.map(m => m.id === loadingId ? { ...m, text: 'A moment of interruption — please try again.', loading: false } : m))
    } finally {
      setIsLoading(false)
    }
  }

  const handleFluxGenerate = async () => {
    if (!fluxPrompt.trim()) return
    setFluxLoading(true); setFluxError(''); setFluxResult(null)
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: fluxPrompt }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Generation failed')
      setFluxResult(data.imageUrl)
    } catch (e: unknown) {
      setFluxError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setFluxLoading(false)
    }
  }

  const download = (url: string, name: string) => {
    const a = document.createElement('a'); a.href = url; a.download = name; a.click()
  }

  return (
    <div style={{ minHeight: '100vh', background: '#fcf9f8', display: 'flex', flexDirection: 'column' }}>

      {/* HEADER */}
      <header style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'rgba(252,249,248,0.85)', backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(218,193,190,0.4)',
        padding: '0 clamp(20px, 4vw, 64px)',
      }}>
        <nav style={{ maxWidth: 1440, margin: '0 auto', height: 72, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontFamily: '"Playfair Display", serif', fontSize: 26, fontWeight: 700, color: '#370003', fontStyle: 'italic', letterSpacing: '-0.01em' }}>
            Aura Editorial
          </span>
          <div style={{ display: 'flex', gap: 32 }}>
            {['Try-On Studio', 'FLUX Generate', 'Discover'].map((item, i) => (
              <span key={i} className="nav-tab" style={{ display: i === 2 ? 'none' : undefined }}
                onClick={() => { if (i === 0) setTab('tryon'); if (i === 1) setTab('generate') }}>
                {item}
              </span>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#554241' }}>
              AI Stylist
            </span>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#984541' }} />
          </div>
        </nav>
      </header>

      {/* TRY-ON TAB */}
      {tab === 'tryon' && (
        <main style={{ flex: 1, display: 'flex', maxWidth: 1440, margin: '0 auto', width: '100%', height: 'calc(100vh - 72px)' }}>

          {/* LEFT SIDEBAR */}
          <aside style={{
            width: 280, minWidth: 280,
            borderRight: '1px solid rgba(218,193,190,0.3)',
            display: 'flex', flexDirection: 'column', padding: '32px 24px', gap: 24,
            overflowY: 'auto', background: '#fcf9f8',
          }}>
            <div>
              <p style={{ fontFamily: '"Playfair Display", serif', fontSize: 20, fontWeight: 600, color: '#370003', lineHeight: 1.3 }}>
                Dress Your<br />Imagination
              </p>
              <p style={{ fontSize: 12, color: '#877270', marginTop: 6, lineHeight: 1.5 }}>
                Upload two images and let our AI compose your editorial look.
              </p>
            </div>

            {/* Person upload */}
            <div>
              <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#877270', marginBottom: 8 }}>
                Your Portrait
              </p>
              <div
                className={`upload-zone ${personPreview ? 'filled' : ''}`}
                style={{ borderRadius: 16, overflow: 'hidden', minHeight: 160, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}
                onClick={() => personRef.current?.click()}
                onDrop={e => handleDrop(e, 'person')}
                onDragOver={e => e.preventDefault()}
              >
                {personPreview ? (
                  <>
                    <img src={personPreview} alt="portrait" style={{ width: '100%', height: 180, objectFit: 'cover', display: 'block' }} />
                    <div style={{ position: 'absolute', inset: 0, background: 'rgba(55,0,3,0)', transition: 'background 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'rgba(55,0,3,0.35)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'rgba(55,0,3,0)')}>
                      <span style={{ color: '#fff', fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', opacity: 0 }}
                        onMouseEnter={e => (e.currentTarget.style.opacity = '1')}
                        onMouseLeave={e => (e.currentTarget.style.opacity = '0')}>
                        Change
                      </span>
                    </div>
                  </>
                ) : (
                  <div style={{ textAlign: 'center', padding: 24 }}>
                    <div style={{ fontSize: 28, marginBottom: 8, color: '#dac1be' }}>◎</div>
                    <p style={{ fontSize: 12, color: '#877270' }}>Upload portrait</p>
                    <p style={{ fontSize: 11, color: '#dac1be', marginTop: 2 }}>or drag & drop</p>
                  </div>
                )}
              </div>
              <input ref={personRef} type="file" accept="image/*" style={{ display: 'none' }}
                onChange={e => { const f = e.target.files?.[0]; if (f) handleUpload(f, 'person') }} />
            </div>

            {/* Garment upload */}
            <div>
              <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#877270', marginBottom: 8 }}>
                Garment
              </p>
              <div
                className={`upload-zone ${garmentPreview ? 'filled' : ''}`}
                style={{ borderRadius: 16, overflow: 'hidden', minHeight: 160, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}
                onClick={() => garmentRef.current?.click()}
                onDrop={e => handleDrop(e, 'garment')}
                onDragOver={e => e.preventDefault()}
              >
                {garmentPreview ? (
                  <img src={garmentPreview} alt="garment" style={{ width: '100%', height: 180, objectFit: 'cover', display: 'block' }} />
                ) : (
                  <div style={{ textAlign: 'center', padding: 24 }}>
                    <div style={{ fontSize: 28, marginBottom: 8, color: '#dac1be' }}>✦</div>
                    <p style={{ fontSize: 12, color: '#877270' }}>Upload garment</p>
                    <p style={{ fontSize: 11, color: '#dac1be', marginTop: 2 }}>or drag & drop</p>
                  </div>
                )}
              </div>
              <input ref={garmentRef} type="file" accept="image/*" style={{ display: 'none' }}
                onChange={e => { const f = e.target.files?.[0]; if (f) handleUpload(f, 'garment') }} />
            </div>

            {/* Status */}
            <div style={{ background: '#f6f3f2', borderRadius: 12, padding: '12px 14px' }}>
              {[{ label: 'Portrait', ok: !!personFile }, { label: 'Garment', ok: !!garmentFile }].map(({ label, ok }) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, padding: '3px 0' }}>
                  <span style={{ color: '#877270' }}>{label}</span>
                  <span style={{ color: ok ? '#554241' : '#dac1be', fontWeight: 700 }}>{ok ? '✓ Ready' : '— Upload'}</span>
                </div>
              ))}
            </div>

            {/* Quick try-on button */}
            {personFile && garmentFile && (
              <button className="btn-primary fade-up" style={{ borderRadius: 8, padding: '14px 24px', width: '100%' }}
                disabled={isLoading}
                onClick={() => { setPrompt('dress me in this garment'); setTimeout(sendMessage, 50) }}>
                ✦ Generate Look
              </button>
            )}
          </aside>

          {/* CHAT PANEL */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

            {/* Chat header */}
            <div style={{ padding: '16px 28px', borderBottom: '1px solid rgba(218,193,190,0.3)', display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 40, height: 40, borderRadius: '50%',
                background: '#370003',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: '"Playfair Display", serif', fontSize: 16, color: '#fcf9f8', fontStyle: 'italic',
              }}>A</div>
              <div>
                <p style={{ fontSize: 14, fontWeight: 600, color: '#1c1b1b' }}>Aura AI Stylist</p>
                <p style={{ fontSize: 11, color: '#984541' }}>● Available</p>
              </div>
              <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
                <span style={{ background: '#e1dfdc', color: '#636360', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', padding: '4px 12px', borderRadius: 9999 }}>
                  Virtual Try-On
                </span>
                <span style={{ background: '#f0eded', color: '#ad8d54', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', padding: '4px 12px', borderRadius: 9999 }}>
                  AI Agent
                </span>
              </div>
            </div>

            {/* Messages */}
            <div ref={chatRef} style={{ flex: 1, overflowY: 'auto', padding: '28px', display: 'flex', flexDirection: 'column', gap: 20 }}>
              {messages.map(msg => (
                <div key={msg.id} className="fade-up" style={{ display: 'flex', flexDirection: 'column', alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start', gap: 8 }}>

                  {/* User thumbnails */}
                  {msg.role === 'user' && (msg.personThumb || msg.garmentThumb) && (
                    <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                      {msg.personThumb && <img src={msg.personThumb} alt="portrait" style={{ width: 52, height: 52, borderRadius: 10, objectFit: 'cover', border: '1px solid rgba(218,193,190,0.4)' }} />}
                      {msg.garmentThumb && <img src={msg.garmentThumb} alt="garment" style={{ width: 52, height: 52, borderRadius: 10, objectFit: 'cover', border: '1px solid rgba(218,193,190,0.4)' }} />}
                    </div>
                  )}

                  {/* Bubble */}
                  <div className={msg.role === 'user' ? 'bubble-user' : 'bubble-agent'} style={{ padding: '12px 16px', fontSize: 14, lineHeight: 1.6 }}>
                    {msg.loading ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <span style={{ color: '#877270', fontSize: 13 }}>{msg.loadingText || 'Composing...'}</span>
                        <div className="progress-line" style={{ borderRadius: 1 }} />
                      </div>
                    ) : msg.text}
                  </div>

                  {/* Agent: look title */}
                  {msg.role === 'agent' && msg.lookTitle && !msg.loading && (
                    <p style={{ fontFamily: '"Playfair Display", serif', fontSize: 13, fontStyle: 'italic', color: '#877270', paddingLeft: 4 }}>
                      — {msg.lookTitle}
                    </p>
                  )}

                  {/* Try-on result */}
                  {msg.tryOnImage && (
                    <div className="aura-shadow" style={{ borderRadius: 20, overflow: 'hidden', maxWidth: 360, border: '1px solid rgba(218,193,190,0.3)' }}>
                      <img src={msg.tryOnImage} alt="Generated look" style={{ width: '100%', display: 'block' }} />
                      <div style={{ padding: '12px 16px', background: '#fcf9f8', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 11, color: '#984541', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>✦ Look Generated</span>
                        <button className="btn-secondary" style={{ borderRadius: 6, padding: '6px 14px', fontSize: 11 }}
                          onClick={() => download(msg.tryOnImage!, 'aura-look.jpg')}>
                          Save Look
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Recommendations */}
                  {msg.recommendations && msg.recommendations.length > 0 && !msg.loading && (
                    <div style={{ maxWidth: '88%', display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
                      <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#877270', marginBottom: 2 }}>
                        Editorial Notes
                      </p>
                      {msg.recommendations.map((tip, i) => (
                        <div key={i} style={{
                          background: '#f6f3f2', borderLeft: '2px solid #984541',
                          borderRadius: '0 10px 10px 0',
                          padding: '8px 12px', fontSize: 13, color: '#554241', lineHeight: 1.5,
                        }}>
                          {tip}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Input */}
            <div style={{ padding: '16px 28px', borderTop: '1px solid rgba(218,193,190,0.3)', background: '#fcf9f8' }}>
              <div style={{
                display: 'flex', gap: 12, alignItems: 'flex-end',
                background: '#f6f3f2',
                border: '1px solid rgba(218,193,190,0.4)',
                borderRadius: 16, padding: '10px 14px',
              }}>
                <textarea
                  ref={textareaRef}
                  value={prompt}
                  onChange={e => setPrompt(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() } }}
                  placeholder="Dress me in this, or ask for styling advice..."
                  rows={1}
                  style={{
                    flex: 1, background: 'transparent', border: 'none', outline: 'none',
                    fontFamily: '"Hanken Grotesk", sans-serif', fontSize: 14, color: '#1c1b1b',
                    lineHeight: 1.5, resize: 'none', maxHeight: 100, overflowY: 'auto',
                  }}
                />
                <button className="btn-primary" onClick={sendMessage} disabled={isLoading}
                  style={{ borderRadius: 10, padding: '8px 20px', fontSize: 12, flexShrink: 0 }}>
                  {isLoading
                    ? <svg className="spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>
                    : 'Send'}
                </button>
              </div>
              <p style={{ fontSize: 11, color: '#dac1be', textAlign: 'center', marginTop: 6 }}>
                Enter to send · Shift + Enter for new line
              </p>
            </div>
          </div>
        </main>
      )}

      {/* FLUX GENERATE TAB */}
      {tab === 'generate' && (
        <main style={{ flex: 1, maxWidth: 900, margin: '0 auto', width: '100%', padding: 'clamp(32px, 5vw, 80px) clamp(20px, 4vw, 64px)' }}>
          <div style={{ marginBottom: 48 }}>
            <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase', color: '#984541', marginBottom: 12 }}>
              FLUX.1 — Schnell
            </p>
            <h1 style={{ fontFamily: '"Playfair Display", serif', fontSize: 'clamp(32px, 5vw, 48px)', fontWeight: 700, color: '#370003', lineHeight: 1.1, letterSpacing: '-0.02em' }}>
              Generate Editorial<br />Fashion Imagery
            </h1>
            <p style={{ fontSize: 14, color: '#877270', marginTop: 12, maxWidth: 480, lineHeight: 1.6 }}>
              Describe a fashion scene and FLUX.1 will render a high-resolution editorial image in seconds.
            </p>
          </div>

          <div style={{ background: '#f6f3f2', borderRadius: 20, padding: 32, marginBottom: 24, border: '1px solid rgba(218,193,190,0.3)' }}>
            <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#877270', marginBottom: 12 }}>
              Your Prompt
            </p>
            <textarea
              value={fluxPrompt}
              onChange={e => setFluxPrompt(e.target.value)}
              placeholder="A model in a structured burgundy overcoat against a cream architectural backdrop, soft studio lighting, editorial fashion photography..."
              rows={4}
              className="aura-input"
              style={{ background: 'transparent', borderBottom: '1px solid #dac1be', resize: 'none', lineHeight: 1.6 }}
              onKeyDown={e => { if (e.key === 'Enter' && e.metaKey) handleFluxGenerate() }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 }}>
              <span style={{ fontSize: 11, color: '#dac1be' }}>⌘ + Enter to generate</span>
              <button className="btn-primary" onClick={handleFluxGenerate} disabled={fluxLoading || !fluxPrompt.trim()}
                style={{ borderRadius: 8, padding: '12px 28px' }}>
                {fluxLoading ? 'Rendering...' : '✦ Generate'}
              </button>
            </div>
          </div>

          {fluxError && (
            <div style={{ background: '#ffdad6', border: '1px solid #ba1a1a', borderRadius: 12, padding: '12px 16px', color: '#93000a', fontSize: 13, marginBottom: 16 }}>
              {fluxError}
            </div>
          )}

          {fluxLoading && (
            <div style={{ textAlign: 'center', padding: '48px 0' }}>
              <p style={{ fontFamily: '"Playfair Display", serif', fontSize: 18, color: '#370003', fontStyle: 'italic', marginBottom: 16 }}>
                Rendering your editorial vision...
              </p>
              <div className="progress-line" style={{ maxWidth: 240, margin: '0 auto', borderRadius: 1 }} />
            </div>
          )}

          {fluxResult && !fluxLoading && (
            <div className="fade-up aura-shadow" style={{ borderRadius: 24, overflow: 'hidden', border: '1px solid rgba(218,193,190,0.3)' }}>
              <img src={fluxResult} alt="Generated fashion" style={{ width: '100%', display: 'block' }} />
              <div style={{ padding: '16px 24px', background: '#fcf9f8', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#984541' }}>✦ Look Generated — FLUX.1</p>
                  <p style={{ fontSize: 12, color: '#877270', marginTop: 2 }}>{fluxPrompt.slice(0, 60)}...</p>
                </div>
                <button className="btn-secondary" style={{ borderRadius: 8, padding: '8px 20px' }}
                  onClick={() => download(fluxResult, 'aura-flux.jpg')}>
                  Save Image
                </button>
              </div>
            </div>
          )}

          {/* Prompt examples */}
          {!fluxResult && !fluxLoading && (
            <div style={{ marginTop: 40 }}>
              <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#877270', marginBottom: 16 }}>
                Editorial Prompts
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
                {[
                  'A model in a structured burgundy overcoat against a cream architectural backdrop, editorial fashion photography',
                  'Minimalist fashion still life, silk garment draped over a marble surface, soft natural light, luxury editorial',
                  'A fashion portrait in warm golden hour light, avant-garde layered outfit, film photography aesthetic',
                ].map((ex, i) => (
                  <div key={i} onClick={() => setFluxPrompt(ex)} style={{
                    background: '#f6f3f2', borderRadius: 14,
                    border: '1px solid rgba(218,193,190,0.3)',
                    padding: '14px 16px', fontSize: 12, color: '#554241',
                    cursor: 'pointer', lineHeight: 1.5, transition: 'border-color 0.2s',
                  }}
                    onMouseEnter={e => (e.currentTarget.style.borderColor = '#984541')}
                    onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(218,193,190,0.3)')}>
                    {ex}
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      )}

      {/* FOOTER */}
      <footer style={{ borderTop: '1px solid rgba(218,193,190,0.3)', padding: '24px clamp(20px, 4vw, 64px)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontFamily: '"Playfair Display", serif', fontSize: 16, fontWeight: 600, color: '#370003', fontStyle: 'italic' }}>Aura Editorial</span>
        <span style={{ fontSize: 11, color: '#dac1be', letterSpacing: '0.05em' }}>Powered by FLUX.1 & Kolors × HuggingFace</span>
      </footer>
    </div>
  )
}
