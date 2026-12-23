import { useEffect, useRef, type CSSProperties } from 'react'

const HEAD = { x: 200, y: 200 }

/** A ring of petals that start folded upwards (a bud) and fan out to their angle. */
function Petals({ count, offset, path, fill, delay }: {
  count: number; offset: number; path: string; fill: string; delay: number
}) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        let angle = (i * 360) / count + offset
        if (angle > 180) angle -= 360 // open both ways, like a real bloom
        const style = {
          '--a': `${angle}deg`,
          animationDelay: `${delay + (Math.abs(angle) / 180) * 0.5}s`,
        } as CSSProperties
        return (
          <g className="petal" style={style} key={i}>
            <path d={path} fill={fill} stroke="#d98a00" strokeWidth="1.5" />
            <path d="M0 -80 Q3 -112 0 -138" fill="none" stroke="#e89a00" strokeWidth="2" opacity=".6" />
          </g>
        )
      })}
    </>
  )
}

export default function Sunflower({ awake }: { awake: boolean }) {
  const anchor = useRef<SVGCircleElement>(null)
  const head = useRef<SVGGElement>(null)
  const pupils = useRef<(SVGGElement | null)[]>([])

  // Follow the mouse, a finger drag, or the last tap.
  // Writes straight to the DOM so React doesn't re-render 60 times a second.
  useEffect(() => {
    let target: { x: number; y: number } | null = null
    const look = { x: 0, y: 0 }
    let frame = 0

    const onPointer = (e: PointerEvent) => { target = { x: e.clientX, y: e.clientY } }
    window.addEventListener('pointermove', onPointer)
    window.addEventListener('pointerdown', onPointer)

    const tick = (time: number) => {
      // Before she touches anything, glance around gently
      let goalX = Math.sin(time / 1700) * 0.35
      let goalY = Math.sin(time / 2600) * 0.2
      if (target && anchor.current) {
        const box = anchor.current.getBoundingClientRect()
        const dx = target.x - (box.left + box.width / 2)
        const dy = target.y - (box.top + box.height / 2)
        const dist = Math.hypot(dx, dy) || 1
        const strength = Math.min(dist / 180, 1)
        goalX = (dx / dist) * strength
        goalY = (dy / dist) * strength
      }
      look.x += (goalX - look.x) * 0.12
      look.y += (goalY - look.y) * 0.12

      head.current?.setAttribute(
        'transform',
        `translate(${look.x * 16} ${look.y * 12}) rotate(${look.x * 8} ${HEAD.x} ${HEAD.y + 90})`,
      )
      for (const p of pupils.current) {
        p?.setAttribute('transform', `translate(${look.x * 9} ${look.y * 10})`)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('pointerdown', onPointer)
    }
  }, [])

  return (
    <svg className={`flower ${awake ? 'awake' : ''}`} viewBox="0 0 400 560"
      preserveAspectRatio="xMidYMax meet" role="img" aria-label="A smiling sunflower">
      <g className="sway">
        <path className="stem" pathLength="1" d="M200 680 C 182 500, 222 380, 200 250"
          fill="none" stroke="#3f8f3a" strokeWidth="16" strokeLinecap="round" />
        <g transform="translate(198 455)">
          <path className="leaf" d="M0 0 C -30 -55, -100 -55, -140 -20 C -100 25, -35 30, 0 0Z" fill="#4ea843" />
        </g>
        <g transform="translate(206 400)">
          <path className="leaf leaf-r" d="M0 0 C 30 -55, 95 -60, 135 -30 C 100 20, 35 30, 0 0Z" fill="#5bb84c" />
        </g>

        <circle ref={anchor} cx={HEAD.x} cy={HEAD.y} r="1" fill="none" />

        <g ref={head}>
          <g transform={`translate(${HEAD.x} ${HEAD.y})`}>
            <Petals count={16} offset={11.25} delay={1.5} fill="#ffb300"
              path="M0 -40 C -38 -80, -34 -140, 0 -182 C 34 -140, 38 -80, 0 -40Z" />
            <Petals count={16} offset={0} delay={1.9} fill="#ffd21f"
              path="M0 -40 C -32 -75, -28 -125, 0 -158 C 28 -125, 32 -75, 0 -40Z" />

            <g className="face">
              <circle r="88" fill="#7a4a1e" />
              <circle r="88" fill="none" stroke="#5c3512" strokeWidth="10" strokeDasharray="2 9" />
              <circle r="74" fill="#96602b" />
              {[-30, 30].map((x, i) => (
                <g key={x} transform={`translate(${x} -14)`}>
                  <g className="eye">
                    <ellipse rx="19" ry="23" fill="#fff" />
                    <g ref={(el) => { pupils.current[i] = el }}>
                      <circle r="11" fill="#26150a" />
                      <circle cx="4" cy="-4" r="3.5" fill="#fff" />
                    </g>
                  </g>
                </g>
              ))}
              <ellipse cx="-49" cy="22" rx="13" ry="8" fill="#ff7b6b" opacity=".65" />
              <ellipse cx="49" cy="22" rx="13" ry="8" fill="#ff7b6b" opacity=".65" />
              <path d="M-28 25 Q0 56 28 25" fill="none" stroke="#2c1606" strokeWidth="6" strokeLinecap="round" />
            </g>
          </g>
        </g>
      </g>
    </svg>
  )
}
