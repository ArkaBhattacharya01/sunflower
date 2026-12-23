import express from 'express'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const here = path.dirname(fileURLToPath(import.meta.url))
const CONFIG_PATH = process.env.CONFIG_PATH ?? path.join(here, 'config.json')
const PORT = process.env.PORT || 3001

// Re-read on every request so edits apply without a restart.
// A typo in the JSON keeps the last good version instead of breaking her page.
let lastGood
function config() {
  try {
    lastGood = JSON.parse(readFileSync(CONFIG_PATH, 'utf8'))
  } catch (err) {
    console.error('config.json problem:', err.message)
    if (!lastGood) throw err
  }
  return lastGood
}
config() // fail loudly at startup if it is broken

const pick = (list) => list[Math.floor(Math.random() * list.length)]
const dig = (obj, dotted) => dotted.split('.').reduce((o, key) => o?.[key], obj)

function customQuote(quote, previous) {
  const all = quote.custom ?? []
  const fresh = all.filter((q) => q.text !== previous)
  return pick(fresh.length ? fresh : all) ?? { text: 'Thinking of you.', author: '' }
}

async function apiQuote({ url, textPath, authorPath, creditText, creditUrl }) {
  const res = await fetch(url, { signal: AbortSignal.timeout(4000) })
  if (!res.ok) throw new Error(`quote API returned ${res.status}`)
  const data = await res.json()
  const text = dig(data, textPath)
  const author = dig(data, authorPath) ?? ''
  // ZenQuotes reports rate limiting as a normal quote by "zenquotes.io"
  if (typeof text !== 'string' || author === 'zenquotes.io') throw new Error('no usable quote')
  return { text, author, credit: creditText ? { text: creditText, url: creditUrl } : undefined }
}

const app = express()

const FRONTEND_URL = process.env.FRONTEND_URL

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', FRONTEND_URL || '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204)
  }

  next()
})

app.get('/api/config', (_req, res) => {
  const { herName = '', fromName = '', song = '' } = config()
  res.set('Cache-Control', 'no-store').json({ herName, fromName, song })
})

app.get('/api/quote', async (req, res) => {
  const { quote } = config()
  const previous = String(req.query.previous ?? '')
  const useApi = quote.mode === 'api' || (quote.mode === 'mix' && Math.random() < 0.5)
  res.set('Cache-Control', 'no-store')
  if (useApi) {
    try {
      return res.json(await apiQuote(quote.api))
    } catch (err) {
      console.error('Falling back to custom quote:', err.message)
    }
  }
  res.json(customQuote(quote, previous))
})

app.use('/media', express.static(path.join(here, 'media')))

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Sunflower server running on port ${PORT}`)
})
