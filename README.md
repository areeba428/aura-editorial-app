# Aura Editorial — AI Virtual Try-On Studio

A luxury fashion app built with Next.js using the **Aura Editorial** design system. Features AI virtual try-on, FLUX.1 image generation, and Claude AI fashion stylist.

## Features
- **Virtual Try-On** — Upload portrait + garment → AI generates the look
- **FLUX.1 Generate** — Text-to-image fashion editorial generation
- **AI Agent** — Claude stylist understands prompts and gives editorial recommendations
- **Aura Editorial Design** — Burgundy/cream palette, Playfair Display + Hanken Grotesk, glassmorphism

## Setup

```bash
npm install
cp .env.local.example .env.local
# Add your API keys to .env.local
npm run dev
```

## API Keys needed
```
ANTHROPIC_API_KEY=sk-ant-...   # console.anthropic.com (AI stylist)
HF_TOKEN=hf_...                # huggingface.co/settings/tokens (FLUX generate)
FAL_KEY=...                    # fal.ai/dashboard/keys (Kolors virtual try-on)
```

## Deploy to Vercel
1. Push to GitHub
2. Import on vercel.com
3. Add both env variables in Settings → Environment Variables
4. Deploy ✅
