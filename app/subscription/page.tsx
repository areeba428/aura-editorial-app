'use client'

import Link from 'next/link'

export default function SubscriptionPage() {
  return (
    <main
      style={{
        minHeight: '100vh',
        background: '#0f1728',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <section
        style={{
          width: 'min(560px, 100%)',
          borderRadius: 16,
          background: '#fff',
          border: '1px solid rgba(75,96,130,0.25)',
          padding: 24,
          textAlign: 'center',
        }}
      >
        <h1 style={{ fontFamily: '"Playfair Display", serif', fontSize: 38, color: '#370003' }}>
          Upgrade to Continue
        </h1>
        <p style={{ marginTop: 10, color: '#6f5857', fontSize: 15, lineHeight: 1.6 }}>
          You have used your 2 free signed-in try-ons.
          Subscribe to continue creating unlimited virtual looks.
        </p>

        <button
          style={{
            marginTop: 18,
            background: 'linear-gradient(90deg,#7f2dff,#b63cff)',
            color: '#fff',
            border: 'none',
            borderRadius: 999,
            padding: '12px 18px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          View Subscription Plans
        </button>

        <div style={{ marginTop: 14 }}>
          <Link href="/" style={{ color: '#6f5857', fontSize: 13 }}>
            Back to Home
          </Link>
        </div>
      </section>
    </main>
  )
}
