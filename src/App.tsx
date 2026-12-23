import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import Sunflower from './Sunflower'
import API_URL from './config/api'

type Config = { herName: string; fromName: string; song: string }
type Quote = { text: string; author?: string; credit?: { text: string; url: string } }
type Phase = 'loading' | 'gate' | 'awake'
type Heart = { id: number; x: number; y: number }

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${url} → ${res.status}`)
  return res.json()
}

export default function App() {
  const [phase, setPhase] = useState<Phase>('loading')
  const [config, setConfig] = useState<Config>({ herName: '', fromName: '', song: '' })
  const [quote, setQuote] = useState<Quote | null>(null)
  const [muted, setMuted] = useState(false)
  const [hearts, setHearts] = useState<Heart[]>([])
  const audio = useRef<HTMLAudioElement | null>(null)
  const heartId = useRef(0)

  const newQuote = useCallback(async (previous = '') => {
    try {
      setQuote(await getJson<Quote>(
  `${API_URL}/api/quote?previous=${encodeURIComponent(previous)}`
))
    } catch {
      setQuote({ text: 'Thinking of you.' })
    }
  }, [])

  // Load config, then try to start right away. Most browsers block sound until
  // the first tap, in which case we wait in the dark so music and bloom stay in sync.
  useEffect(() => {
    let cancelled = false
    newQuote()
    getJson<Config>(`${API_URL}/api/config`)
      .then((cfg) => {
        if (cancelled) return
        setConfig(cfg)
        if (!cfg.song) return setPhase('awake')
        const player =new Audio(
  cfg.song.startsWith('http')
    ? cfg.song
    : `${API_URL}${cfg.song}`)
        player.loop = true
        player.volume = 0.7
        audio.current = player
        const giveUp = setTimeout(() => !cancelled && setPhase((p) => (p === 'loading' ? 'gate' : p)), 2500)
        player.play()
          .then(() => !cancelled && setPhase('awake'))
          .catch((err: DOMException) => {
            // Blocked by the browser: ask for a tap. Missing/broken file: carry on silently.
            if (!cancelled) setPhase(err.name === 'NotAllowedError' ? 'gate' : 'awake')
          })
          .finally(() => clearTimeout(giveUp))
      })
      .catch(() => !cancelled && setPhase('awake'))
    return () => {
      cancelled = true
      audio.current?.pause()
    }
  }, [newQuote])

  const wake = () => {
    audio.current?.play().catch(() => {}) // must run inside the tap for iPhone
    setPhase('awake')
  }

  const toggleSound = () => {
    const player = audio.current
    if (!player) return
    if (player.paused) {
      player.play().catch(() => {})
      setMuted(false)
    } else {
      player.pause()
      setMuted(true)
    }
  }

  const addHeart = (e: React.PointerEvent) => {
    if (phase !== 'awake' || (e.target as HTMLElement).closest('button, a, .card')) return
    const heart = { id: ++heartId.current, x: e.clientX, y: e.clientY }
    setHearts((all) => [...all.slice(-8), heart])
  }

  return (
    <main className={`scene ${phase === 'awake' ? 'awake' : ''}`} onPointerDown={addHeart}>
      <div className="day" />
      <div className="stars" />
      <div className="sun" />

      {config.herName && <h1>Hi, {config.herName}</h1>}

      <div className="stage">
        <Sunflower awake={phase === 'awake'} />
      </div>

      <div className="ground">
        {quote && (
          <figure className="card" aria-live="polite">
            <blockquote key={quote.text}>{quote.text}</blockquote>
            <figcaption>— {quote.author || config.fromName}</figcaption>
            <div className="row">
              <button onClick={() => newQuote(quote.text)}>Another one</button>
              {config.song && (
                <button onClick={toggleSound}>{muted ? 'Play music' : 'Pause music'}</button>
              )}
            </div>
            {quote.credit && (
              <a href={quote.credit.url} target="_blank" rel="noreferrer">{quote.credit.text}</a>
            )}
          </figure>
        )}
      </div>

      {phase === 'gate' && (
        <button className="gate" onClick={wake}>
          <span className="seed">🌱</span>
          <span>{config.herName ? `${config.herName}, tap` : 'Tap'} to wake your sunflower</span>
          <small>turn your sound on</small>
        </button>
      )}

      {hearts.map((h) => (
        <span key={h.id} className="heart" style={{ left: h.x, top: h.y } as CSSProperties}
          onAnimationEnd={() => setHearts((all) => all.filter((x) => x.id !== h.id))}>
          ♥
        </span>
      ))}
    </main>
  )
}
