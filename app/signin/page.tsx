'use client'

import Link from 'next/link'
import { useState } from 'react'

export default function SignInPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [notice, setNotice] = useState('')

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password.trim()) {
      setNotice('Please enter email and password.')
      return
    }
    localStorage.setItem('auraSignedIn', 'true')
    localStorage.setItem('auraUserEmail', email.trim())
    if (!localStorage.getItem('auraTryOnCount')) {
      localStorage.setItem('auraTryOnCount', '0')
    }
    setNotice('Signed in successfully.')
    setTimeout(() => {
      window.location.href = '/'
    }, 400)
  }

  return (
    <main style={{ minHeight: '100vh', background: '#0f1728', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <form
        onSubmit={onSubmit}
        style={{
          width: 'min(420px, 100%)',
          background: '#fff',
          borderRadius: 16,
          border: '1px solid rgba(75,96,130,0.25)',
          padding: 20,
          display: 'grid',
          gap: 12,
        }}
      >
        <h1 style={{ fontFamily: '"Playfair Display", serif', fontSize: 32, color: '#370003' }}>Sign In</h1>
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          type="email"
          placeholder="Email"
          style={{ padding: '10px 12px', border: '1px solid #dac1be', borderRadius: 8 }}
        />
        <input
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          type="password"
          placeholder="Password"
          style={{ padding: '10px 12px', border: '1px solid #dac1be', borderRadius: 8 }}
        />
        {notice && <p style={{ fontSize: 12, color: '#984541' }}>{notice}</p>}
        <button type="submit" style={{ background: 'linear-gradient(90deg,#7f2dff,#b63cff)', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 14px', fontWeight: 700 }}>
          Sign In
        </button>
        <Link href="/" style={{ fontSize: 12, color: '#6f5857' }}>
          Back to home
        </Link>
      </form>
    </main>
  )
}
