'use client'

import { useEffect, useMemo, useRef, useState } from 'react'

type Tab = 'home' | 'tryon'

const HOW_IT_WORKS = [
  {
    title: 'Upload your portrait',
    desc: 'Use a clear, front-facing photo with visible body shape and good lighting.',
  },
  {
    title: 'Add the garment image',
    desc: 'Use a standalone product photo of the dress or outfit for best matching.',
  },
  {
    title: 'Generate your look',
    desc: 'Click once and Aura composes a wearable try-on preview with your selected style.',
  },
]

const FAQS = [
  {
    q: 'Do I need to type a prompt for try-on?',
    a: 'No. For virtual try-on you only need two images: your portrait and the garment photo.',
  },
  {
    q: 'Why can generation take time?',
    a: 'The free public try-on model can be busy. If overloaded, retry after a short wait.',
  },
  {
    q: 'What photos work best?',
    a: 'Use full or half-body portrait images and clean garment product photos with less background clutter.',
  },
]

const SAMPLE_GALLERY = [
  { src: '/samples/person-before.png', title: 'Before (Person Image)' },
  { src: '/samples/person-after.png', title: 'After (Try-On Output)' },
  { src: '/samples/garment-sample.png', title: 'Garment Reference' },
]

export default function Home() {
  const [tab, setTab] = useState<Tab>('home')
  const [personFile, setPersonFile] = useState<File | null>(null)
  const [garmentFile, setGarmentFile] = useState<File | null>(null)
  const [personPreview, setPersonPreview] = useState<string | null>(null)
  const [garmentPreview, setGarmentPreview] = useState<string | null>(null)

  const [activeStep, setActiveStep] = useState(0)
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  const [tryOnLoading, setTryOnLoading] = useState(false)
  const [tryOnError, setTryOnError] = useState('')
  const [tryOnImage, setTryOnImage] = useState<string | null>(null)
  const [tryOnNote, setTryOnNote] = useState('')

  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin')
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [authNotice, setAuthNotice] = useState('')
  const [signedIn, setSignedIn] = useState(false)
  const [accountEmail, setAccountEmail] = useState('')

  const personRef = useRef<HTMLInputElement>(null)
  const garmentRef = useRef<HTMLInputElement>(null)

  const canTryOn = useMemo(() => Boolean(personFile && garmentFile), [personFile, garmentFile])

  const syncAuthState = () => {
    const isSignedIn = localStorage.getItem('auraSignedIn') === 'true'
    const storedEmail = localStorage.getItem('auraUserEmail') || ''
    setSignedIn(isSignedIn)
    setAccountEmail(storedEmail)
  }

  useEffect(() => {
    syncAuthState()
    const onFocus = () => syncAuthState()
    const onStorage = () => syncAuthState()
    window.addEventListener('focus', onFocus)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  const handleUpload = (file: File, type: 'person' | 'garment') => {
    const url = URL.createObjectURL(file)
    if (type === 'person') {
      setPersonFile(file)
      setPersonPreview(url)
    } else {
      setGarmentFile(file)
      setGarmentPreview(url)
    }
  }

  const handleDrop = (e: React.DragEvent, type: 'person' | 'garment') => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (file?.type.startsWith('image/')) handleUpload(file, type)
  }

  const runTryOn = async () => {
    if (!personFile || !garmentFile) return
    const signedIn = localStorage.getItem('auraSignedIn') === 'true'
    const tryOnCount = Number(localStorage.getItem('auraTryOnCount') || '0')
    if (signedIn && tryOnCount >= 2) {
      window.location.href = '/subscription'
      return
    }
    setTryOnLoading(true)
    setTryOnError('')
    setTryOnImage(null)
    setTryOnNote('')

    try {
      const form = new FormData()
      form.append('person', personFile)
      form.append('garment', garmentFile)

      const res = await fetch('/api/tryon', { method: 'POST', body: form })
      const data = await res.json()

      if (!res.ok || !data.imageUrl) {
        throw new Error(data.error || 'Try-on failed')
      }

      setTryOnImage(data.imageUrl)
      if (typeof data.responseMsg === 'string' && data.responseMsg.trim()) {
        setTryOnNote(data.responseMsg)
      }
      if (signedIn) {
        localStorage.setItem('auraTryOnCount', String(tryOnCount + 1))
      }
      setTab('tryon')
    } catch (e: unknown) {
      setTryOnError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setTryOnLoading(false)
    }
  }

  const download = (url: string, name: string) => {
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
  }

  const openAuth = (mode: 'signin' | 'signup') => {
    setAuthMode(mode)
    setAuthNotice('')
    setAuthOpen(true)
  }

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!authEmail.trim() || !authPassword.trim()) {
      setAuthNotice('Please enter both email and password.')
      return
    }
    const normalizedEmail = authEmail.trim()
    localStorage.setItem('auraSignedIn', 'true')
    localStorage.setItem('auraUserEmail', normalizedEmail)
    if (!localStorage.getItem('auraTryOnCount')) {
      localStorage.setItem('auraTryOnCount', '0')
    }
    setSignedIn(true)
    setAccountEmail(normalizedEmail)
    setAuthNotice(authMode === 'signin' ? 'Signed in successfully.' : 'Account created and signed in.')
    setTimeout(() => {
      setAuthOpen(false)
      setAuthPassword('')
    }, 700)
  }

  const handleSignOut = () => {
    localStorage.removeItem('auraSignedIn')
    localStorage.removeItem('auraUserEmail')
    localStorage.removeItem('auraTryOnCount')
    setSignedIn(false)
    setAccountEmail('')
  }

  return (
    <div style={{ minHeight: '100vh', background: '#06070d', display: 'flex', flexDirection: 'column' }}>
      <header
        className="glass-panel"
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 30,
          borderBottom: '1px solid rgba(194, 78, 255, 0.22)',
          padding: '0 clamp(20px, 4vw, 64px)',
          background: 'rgba(7, 8, 14, 0.92)',
        }}
      >
        <nav style={{ maxWidth: 1320, margin: '0 auto', height: 72, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <span style={{ fontFamily: '"Playfair Display", serif', fontSize: 28, fontWeight: 700, color: '#e9edf8', fontStyle: 'italic' }}>
            Aura Editorial
          </span>

          <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
            {[
              { id: 'home', label: 'Create' },
              { id: 'tryon', label: 'Free Playground' },
            ].map((item) => (
              <span
                key={item.id}
                className={`nav-tab ${tab === item.id ? 'active' : ''}`}
                onClick={() => setTab(item.id as Tab)}
                style={{ color: '#c8d2e8' }}
              >
                {item.label}
              </span>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {signedIn ? (
              <>
                <span
                  style={{
                    borderRadius: 999,
                    padding: '8px 14px',
                    color: '#c8d2e8',
                    border: '1px solid #42506a',
                    fontSize: 12,
                    maxWidth: 220,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                  title={accountEmail || 'Signed in'}
                >
                  {accountEmail || 'Signed in'}
                </span>
                <button className="btn-secondary" onClick={handleSignOut} style={{ borderRadius: 999, padding: '8px 14px', color: '#c8d2e8', borderColor: '#42506a' }}>
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <button className="btn-secondary" onClick={() => { window.location.href = '/signin' }} style={{ borderRadius: 999, padding: '8px 14px', color: '#c8d2e8', borderColor: '#42506a' }}>
                  Sign In
                </button>
                <button className="btn-primary" onClick={() => openAuth('signup')} style={{ borderRadius: 999, padding: '8px 16px', background: 'linear-gradient(90deg,#7f2dff,#b63cff)' }}>
                  Get Started -- It's Free
                </button>
              </>
            )}
          </div>
        </nav>
      </header>

      {tab === 'home' && (
        <main style={{ flex: 1, padding: 'clamp(24px, 5vw, 56px) clamp(20px, 4vw, 64px)' }}>
          <section
            className="aura-shadow"
            style={{
              maxWidth: 1320,
              margin: '0 auto',
              borderRadius: 24,
              border: '1px solid rgba(75,96,130,0.35)',
              background: 'linear-gradient(180deg, #111b2f 0%, #121f38 100%)',
              padding: 'clamp(24px, 4vw, 48px)',
              display: 'grid',
              gridTemplateColumns: '1.2fr 1fr',
              gap: 28,
            }}
          >
            <div>
              <p style={{ fontSize: 12, letterSpacing: '0.14em', textTransform: 'uppercase', fontWeight: 700, color: '#9fc3ff' }}>
                Virtual
              </p>
              <h1 style={{ marginTop: 10, fontFamily: '"Playfair Display", serif', fontSize: 'clamp(38px, 6vw, 64px)', lineHeight: 1.05, color: '#f5f7ff' }}>
                Virtual Try On
                <br />
                Free
              </h1>
              <p style={{ marginTop: 14, maxWidth: 600, fontSize: 16, color: '#b3bfd9', lineHeight: 1.6 }}>
                Create realistic virtual outfit previews with two uploads using a model image and outfit image.
              </p>

              <div style={{ marginTop: 24, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <button className="btn-primary" style={{ borderRadius: 10, padding: '14px 24px', background: 'linear-gradient(90deg,#ff8a3d,#f04891)' }} onClick={() => setTab('tryon')}>
                  Try Virtual Try On For Free {'>>'}
                </button>
              </div>
            </div>

            <div className="glass-panel" style={{ borderRadius: 18, padding: 18, border: '1px solid rgba(194, 78, 255, 0.25)', background: 'rgba(18, 18, 26, 0.95)' }}>
              <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#c8d2e8', marginBottom: 10 }}>
                Step 1: Upload Your Model
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div
                  className={`upload-zone ${personPreview ? 'filled' : ''}`}
                  style={{ borderRadius: 14, minHeight: 140, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}
                  onClick={() => personRef.current?.click()}
                  onDrop={(e) => handleDrop(e, 'person')}
                  onDragOver={(e) => e.preventDefault()}
                >
                  {personPreview ? (
                    <img src={personPreview} alt="Portrait preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <span style={{ color: '#aab0c5', fontSize: 12 }}>Upload portrait</span>
                  )}
                </div>

                <div
                  className={`upload-zone ${garmentPreview ? 'filled' : ''}`}
                  style={{ borderRadius: 14, minHeight: 140, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}
                  onClick={() => garmentRef.current?.click()}
                  onDrop={(e) => handleDrop(e, 'garment')}
                  onDragOver={(e) => e.preventDefault()}
                >
                  {garmentPreview ? (
                    <img src={garmentPreview} alt="Garment preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <span style={{ color: '#aab0c5', fontSize: 12 }}>Upload garment</span>
                  )}
                </div>
              </div>

              <input ref={personRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUpload(f, 'person') }} />
              <input ref={garmentRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUpload(f, 'garment') }} />

              <button
                className="btn-primary"
                disabled={!canTryOn || tryOnLoading}
                onClick={runTryOn}
                style={{ marginTop: 14, borderRadius: 10, width: '100%', padding: '12px 16px' }}
              >
                {tryOnLoading ? 'Generating...' : 'Generate Look'}
              </button>
            </div>
          </section>

          <section
            className="glass-panel aura-shadow"
            style={{
              maxWidth: 1320,
              margin: '22px auto 0',
              borderRadius: 18,
              border: '1px solid rgba(194, 78, 255, 0.2)',
              background: 'rgba(14, 14, 22, 0.92)',
              padding: 18,
            }}
          >
            <p style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', fontWeight: 700, color: '#c8d2e8', marginBottom: 12 }}>
              Discover Future of Fashion with Aura Editorial Virtual Try On
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
              {SAMPLE_GALLERY.map((item, idx) => (
                <div key={`${item.src}-${idx}`} style={{ border: '1px solid rgba(194, 78, 255, 0.2)', borderRadius: 14, overflow: 'hidden', background: '#11121a' }}>
                  <img src={item.src} alt={item.title} style={{ width: '100%', height: 320, objectFit: 'cover', display: 'block' }} />
                  <p style={{ padding: '10px 12px', color: '#c8d2e8', fontSize: 12, fontWeight: 600 }}>{item.title}</p>
                </div>
              ))}
            </div>
          </section>

          <section style={{ maxWidth: 1320, margin: '28px auto 0', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
            <div className="glass-panel" style={{ borderRadius: 18, padding: 22, border: '1px solid rgba(194, 78, 255, 0.2)' }}>
              <p style={{ fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 700, color: '#b8bfd5', marginBottom: 12 }}>
                How It Works
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {HOW_IT_WORKS.map((step, idx) => (
                  <button
                    key={step.title}
                    onClick={() => setActiveStep(idx)}
                    style={{
                      textAlign: 'left',
                      borderRadius: 12,
                      border: idx === activeStep ? '1px solid rgba(220, 77, 255, 0.45)' : '1px solid rgba(138, 149, 185, 0.26)',
                      background: idx === activeStep ? 'rgba(220, 77, 255, 0.12)' : 'rgba(16, 18, 28, 0.75)',
                      padding: '12px 14px',
                      cursor: 'pointer',
                    }}
                  >
                    <p style={{ fontSize: 13, fontWeight: 700, color: '#f0f3ff' }}>{idx + 1}. {step.title}</p>
                    <p style={{ marginTop: 4, fontSize: 13, color: '#adb6cf', lineHeight: 1.5 }}>{step.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="glass-panel" style={{ borderRadius: 18, padding: 22, border: '1px solid rgba(194, 78, 255, 0.2)' }}>
              <p style={{ fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 700, color: '#b8bfd5', marginBottom: 12 }}>
                FAQ
              </p>

              {FAQS.map((item, idx) => {
                const open = openFaq === idx
                return (
                  <div key={item.q} style={{ borderBottom: '1px solid rgba(138, 149, 185, 0.25)', padding: '10px 0' }}>
                    <button
                      onClick={() => setOpenFaq(open ? null : idx)}
                      style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
                    >
                      <span style={{ fontSize: 14, color: '#f0f3ff', fontWeight: 700, textAlign: 'left' }}>{item.q}</span>
                      <span style={{ color: '#ea62ff', fontWeight: 700 }}>{open ? '-' : '+'}</span>
                    </button>
                    {open && <p style={{ marginTop: 8, fontSize: 13, color: '#adb6cf', lineHeight: 1.6 }}>{item.a}</p>}
                  </div>
                )
              })}
            </div>
          </section>
        </main>
      )}

      {tab === 'tryon' && (
        <main style={{ flex: 1, padding: 'clamp(24px, 5vw, 56px) clamp(20px, 4vw, 64px)' }}>
          <section style={{ maxWidth: 1100, margin: '0 auto', display: 'grid', gridTemplateColumns: '320px 1fr', gap: 20 }}>
            <aside className="glass-panel" style={{ borderRadius: 18, padding: 18, border: '1px solid rgba(194, 78, 255, 0.2)' }}>
              <h2 style={{ fontFamily: '"Playfair Display", serif', color: '#f4f6ff', fontSize: 28 }}>Try-On Studio</h2>
              <p style={{ marginTop: 8, color: '#adb6cf', fontSize: 13 }}>No prompt needed. Upload both images and generate.</p>

              <div style={{ marginTop: 14, display: 'grid', gap: 10 }}>
                <div
                  className={`upload-zone ${personPreview ? 'filled' : ''}`}
                  style={{ borderRadius: 14, minHeight: 160, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}
                  onClick={() => personRef.current?.click()}
                  onDrop={(e) => handleDrop(e, 'person')}
                  onDragOver={(e) => e.preventDefault()}
                >
                  {personPreview ? (
                    <img src={personPreview} alt="Portrait preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <span style={{ color: '#aab0c5', fontSize: 12 }}>Upload portrait</span>
                  )}
                </div>

                <div
                  className={`upload-zone ${garmentPreview ? 'filled' : ''}`}
                  style={{ borderRadius: 14, minHeight: 160, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}
                  onClick={() => garmentRef.current?.click()}
                  onDrop={(e) => handleDrop(e, 'garment')}
                  onDragOver={(e) => e.preventDefault()}
                >
                  {garmentPreview ? (
                    <img src={garmentPreview} alt="Garment preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <span style={{ color: '#aab0c5', fontSize: 12 }}>Upload garment</span>
                  )}
                </div>
              </div>

              <button className="btn-primary" disabled={!canTryOn || tryOnLoading} onClick={runTryOn} style={{ marginTop: 12, width: '100%', borderRadius: 10, padding: '12px 18px' }}>
                {tryOnLoading ? 'Generating...' : 'Generate Look'}
              </button>

              {tryOnError && (
                <p style={{ marginTop: 10, fontSize: 12, color: '#9b1c1c' }}>{tryOnError}</p>
              )}
            </aside>

            <section className="glass-panel" style={{ borderRadius: 18, padding: 18, border: '1px solid rgba(218,193,190,0.35)' }}>
              <p style={{ fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 700, color: '#b8bfd5' }}>
                Generated Result
              </p>

              <div
                style={{
                  marginTop: 10,
                  minHeight: 420,
                  borderRadius: 14,
                  border: '1px solid rgba(138, 149, 185, 0.25)',
                  background: '#0f1018',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              >
                {tryOnImage ? (
                  <img src={tryOnImage} alt="Try-on result" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                ) : (
                  <p style={{ color: '#aab0c5', fontSize: 14 }}>
                    Upload both images and click Generate Look.
                  </p>
                )}
              </div>

              {tryOnNote && <p style={{ marginTop: 10, fontSize: 12, color: '#adb6cf' }}>{tryOnNote}</p>}

              {tryOnImage && (
                <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end' }}>
                  <button className="btn-secondary" style={{ borderRadius: 8, padding: '8px 16px' }} onClick={() => download(tryOnImage, 'aura-tryon.jpg')}>
                    Save Image
                  </button>
                </div>
              )}
            </section>
          </section>
        </main>
      )}

      {authOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(2, 8, 20, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: 16,
          }}
          onClick={() => setAuthOpen(false)}
        >
          <form
            onSubmit={handleAuthSubmit}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel aura-shadow"
            style={{
              width: 'min(420px, 100%)',
              borderRadius: 16,
              padding: 20,
              background: '#11121a',
              border: '1px solid rgba(194, 78, 255, 0.25)',
              display: 'grid',
              gap: 10,
            }}
          >
            <h3 style={{ fontFamily: '"Playfair Display", serif', color: '#f4f6ff', fontSize: 30 }}>
              {authMode === 'signin' ? 'Sign In' : 'Sign Up'}
            </h3>
            <p style={{ fontSize: 13, color: '#adb6cf' }}>
              {authMode === 'signin' ? 'Access your styling workspace.' : 'Create your free styling account.'}
            </p>
            <input
              className="aura-input"
              type="email"
              placeholder="Email"
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
            />
            <input
              className="aura-input"
              type="password"
              placeholder="Password"
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
            />
            {authNotice && <p style={{ fontSize: 12, color: '#f09cff' }}>{authNotice}</p>}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 6 }}>
              <button type="button" className="btn-secondary" onClick={() => setAuthOpen(false)} style={{ borderRadius: 8, padding: '8px 16px' }}>
                Cancel
              </button>
              <button type="submit" className="btn-primary" style={{ borderRadius: 8, padding: '8px 16px' }}>
                {authMode === 'signin' ? 'Sign In' : 'Create Account'}
              </button>
            </div>
          </form>
        </div>
      )}

      <footer style={{ borderTop: '1px solid rgba(194, 78, 255, 0.2)', padding: '20px clamp(20px, 4vw, 64px)', textAlign: 'center', color: '#98a1bc', fontSize: 12 }}>
        Aura Editorial - Interactive AI Fashion Landing
      </footer>
    </div>
  )
}