import { createRef, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import type { AgentId } from '../agenticData'
import { OPS_NODES } from './bentoData'

const rm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const on = (b: boolean) => (b ? 'is-on' : '')

function G({ n, s = 16 }: { n: string; s?: number }) {
  const paths: Record<string, React.ReactNode> = {
    check: <path d="m4.5 8.5 2.5 2.5 4.8-5.5" />,
    cal: (
      <>
        <rect x="2.5" y="3.5" width="11" height="10" rx="2" />
        <path d="M5.5 2v2.5M10.5 2v2.5M2.5 7h11" />
      </>
    ),
    doc: (
      <>
        <path d="M4 2.5h5.5L12.5 5.5v8h-8.5z" />
        <path d="M9.5 2.5v3h3M6 8.5h4M6 11h3" />
      </>
    ),
    flow: (
      <>
        <circle cx="4" cy="5" r="1.5" />
        <circle cx="12" cy="5" r="1.5" />
        <circle cx="8" cy="12" r="1.5" />
        <path d="M5.3 5.8 7.2 10.6M10.7 5.8 8.8 10.6" />
      </>
    ),
    tag: <path d="M3 8.5V3h5.5l5 5-5.5 5.5-5-5ZM6 6h.01" />,
    news: (
      <>
        <rect x="2.5" y="3" width="11" height="10" rx="1.8" />
        <path d="M5 6h6M5 8.5h6M5 11h3.5" />
      </>
    ),
    search: (
      <>
        <circle cx="7" cy="7" r="4" />
        <path d="m10 10 3.2 3.2" />
      </>
    ),
    star: <path d="m8 2.4 1.7 3.5 3.8.5-2.8 2.7.7 3.8L8 11.1l-3.4 1.8.7-3.8-2.8-2.7 3.8-.5z" />,
    shield: <path d="M8 2.2 13 4.4v3.8c0 3-2 5.2-5 6.2-3-1-5-3.2-5-6.2V4.4z" />,
    user: (
      <>
        <circle cx="8" cy="5.5" r="2.5" />
        <path d="M3.2 13.5c1-2.3 2.7-3.3 4.8-3.3s3.8 1 4.8 3.3" />
      </>
    ),
    send: <path d="m14 2-6 6M14 2l-4 12-2.2-5.8L2 6z" />,
    chart: <path d="M2.5 12.5 6 8.5l3 2.5 4.5-6" />,
    alert: <path d="M8 4.6v4.2M8 11.2v.1" />,
    box: <path d="M2.8 5.2 8 2.6l5.2 2.6v5.6L8 13.4l-5.2-2.6zM2.8 5.2 8 7.8l5.2-2.6M8 7.8v5.6" />,
    bolt: <path d="M8.8 2.5 4 9h3.6l-.6 4.5L12 7H8.3z" />,
    quote: <path d="M3 9.5h10M3 6.5h10M3 12.5h6" />,
    truck: <path d="M2.5 4.5h7v6h-7zM9.5 7h2.5l1.5 1.8v1.7h-4M5 12.2a1 1 0 1 0 0-2 1 1 0 0 0 0 2M11 12.2a1 1 0 1 0 0-2 1 1 0 0 0 0 2" />,
  }
  return (
    <svg className="g" viewBox="0 0 16 16" width={s} height={s} aria-hidden="true">
      {paths[n]}
    </svg>
  )
}

function Words({ text, run, gap = 55, className = '' }: { text: string; run: boolean; gap?: number; className?: string }) {
  return (
    <span className={`stw ${on(run)} ${className}`}>
      {text.split(' ').map((w, i) => (
        <span key={`${w}-${i}`}>
          <span style={{ transitionDelay: run ? `${i * gap}ms` : '0ms' }}>{w}</span>{' '}
        </span>
      ))}
    </span>
  )
}

function Roll({ v, fmt = (x: number) => Math.round(x).toString(), d = 0.9 }: { v: number; fmt?: (x: number) => string; d?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const st = useRef({ x: v })
  useEffect(() => {
    const el = ref.current!
    if (rm()) {
      st.current.x = v
      el.textContent = fmt(v)
      return
    }
    const tw = gsap.to(st.current, {
      x: v,
      duration: d,
      ease: 'power3.out',
      overwrite: true,
      onUpdate: () => {
        el.textContent = fmt(st.current.x)
      },
    })
    return () => void tw.kill()
  }, [v, d, fmt])
  return (
    <span ref={ref} className="roll">
      {fmt(st.current.x)}
    </span>
  )
}

function Packet({ path, run, dur = 0.9, delay = 0, r = 3.5 }: { path: React.RefObject<SVGPathElement | null>; run: boolean; dur?: number; delay?: number; r?: number }) {
  const ref = useRef<SVGCircleElement>(null)
  useEffect(() => {
    const p = path.current
    const dot = ref.current
    if (!p || !dot || !run || rm()) return
    const len = p.getTotalLength()
    const c = { t: 0 }
    const tw = gsap.fromTo(
      c,
      { t: 0 },
      {
        t: 1,
        duration: dur,
        delay,
        ease: 'power2.inOut',
        onStart: () => dot.setAttribute('opacity', '1'),
        onUpdate: () => {
          const pt = p.getPointAtLength(c.t * len)
          dot.setAttribute('cx', pt.x.toFixed(1))
          dot.setAttribute('cy', pt.y.toFixed(1))
        },
        onComplete: () => {
          gsap.to(dot, { attr: { opacity: 0 }, duration: 0.25 })
        },
      },
    )
    return () => {
      tw.kill()
      dot.setAttribute('opacity', '0')
    }
  }, [run, path, dur, delay])
  return <circle ref={ref} r={r} opacity="0" className="pk" />
}

function useDraw(path: React.RefObject<SVGPathElement | null>, run: boolean, dur = 1.1, delay = 0) {
  useLayoutEffect(() => {
    const el = path.current
    if (!el) return
    if (!run) {
      gsap.set(el, { strokeDasharray: 1, strokeDashoffset: 1 })
      return
    }
    if (rm()) {
      gsap.set(el, { strokeDasharray: 1, strokeDashoffset: 0 })
      return
    }
    const tw = gsap.fromTo(el, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: dur, delay, ease: 'power2.inOut' })
    return () => {
      tw.progress(1).kill()
    }
  }, [run, path, dur, delay])
}

export type VP = { step: number; N: number; variant: string; selected: boolean; compact: boolean; node: number; onNode: (i: number) => void }

/* ---------------------------------------------------------------- 01 SDR */
const SDR_QUALS: [string, string, number][] = [
  ['Fit', 'Company size matches your target', 3],
  ['Intent', 'Visited the pricing page twice', 4],
  ['Timing', 'Budget planned for this quarter', 5],
]
const SDR_STAGES: [string, number][] = [
  ['Prospect', 1],
  ['Qualify', 2],
  ['Follow-up', 5],
  ['Book', 6],
]

function SDR({ step }: VP) {
  const score = step >= 5 ? 86 : step >= 4 ? 68 : step >= 3 ? 34 : 0
  const wire = useRef<SVGPathElement>(null)
  return (
    <div className={`v v-sdr ${step >= 6 ? 'is-booked' : ''}`}>
      <ol className="sdr-stages">
        {SDR_STAGES.map(([t, k], i) => {
          const next = SDR_STAGES[i + 1]?.[1] ?? 99
          return (
            <li key={t} className={step >= next ? 'is-done' : step >= k ? 'is-now' : ''}>
              <i />
              <span>{t}</span>
            </li>
          )
        })}
      </ol>
      <svg className="sdr-wire" viewBox="0 0 40 120" preserveAspectRatio="none" aria-hidden="true">
        <path ref={wire} d="M0,8 C24,8 16,60 40,60" />
        <Packet path={wire} run={step === 1} dur={0.7} />
      </svg>
      <div className={`sdr-lead ui-raised ${on(step >= 1)}`}>
        <div className="sdr-lead__head">
          <span className="sdr-av">JL</span>
          <span className="sdr-who">
            <b>Jordan Lee</b>
            <small>Ops manager · Acme Co.</small>
          </span>
          <span className="ui-tag">Inbound</span>
        </div>
        <div className={`sdr-lead__body ${on(step >= 2)}`}>
          <div className="sdr-gauge">
            <svg viewBox="0 0 80 80" aria-hidden="true">
              <circle cx="40" cy="40" r="33" className="sdr-gauge__trk" />
              <circle cx="40" cy="40" r="33" pathLength={100} className="sdr-gauge__val" style={{ strokeDashoffset: 100 - score }} />
            </svg>
            <span className="sdr-gauge__n">
              <Roll v={score} />
            </span>
            <span className="sdr-gauge__k">Lead score</span>
          </div>
          <ul className="sdr-q">
            {SDR_QUALS.map(([k, v, req]) => (
              <li key={k} className={step >= req ? 'is-ok' : step === req - 1 && step >= 2 ? 'is-now' : ''}>
                <span className="sdr-q__m">
                  <G n="check" s={14} />
                </span>
                <span className="sdr-q__t">
                  <b>{k}</b>
                  <small>{v}</small>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className={`sdr-book ui-float ${on(step >= 6)}`}>
        <span className="sdr-book__ic">
          <G n="cal" />
        </span>
        <span>
          <b>Discovery call</b>
          <small>Tue · 10:00</small>
        </span>
        <span className="sdr-book__ok">
          <G n="check" s={14} />
        </span>
      </div>
      <span className="v-sample">Sample lead</span>
    </div>
  )
}

/* ---------------------------------------------------------------- 02 ContentBot */
const WR_MODES: Record<string, { fmt: string; brief: string; title: string; lines: number[]; meters: [string, number][] }> = {
  blog: {
    fmt: 'Blog post',
    brief: 'Spring offer · local bakery · friendly',
    title: 'Five spring treats our regulars keep asking for',
    lines: [100, 94, 72, 0, 100, 86],
    meters: [
      ['Readability', 82],
      ['Tone match', 90],
    ],
  },
  social: {
    fmt: 'Social post',
    brief: 'Weekend opening · upbeat · short',
    title: 'Fresh bread from 7am this Saturday — come early',
    lines: [100, 64, 0, 40],
    meters: [
      ['Length', 70],
      ['Tone match', 88],
    ],
  },
  email: {
    fmt: 'Email',
    brief: 'Loyalty offer · warm · one call to action',
    title: 'A little thank-you for being a regular',
    lines: [100, 92, 80, 0, 56],
    meters: [
      ['Clarity', 84],
      ['Tone match', 86],
    ],
  },
}
const WR_STEPS = ['Brief', 'Outline', 'Draft', 'Tone', 'Ready']

function Writer({ step, variant }: VP) {
  const m = WR_MODES[variant] ?? WR_MODES.blog
  return (
    <div className={`v v-wr ${step >= 5 ? 'is-ready' : ''}`}>
      <div className="wr-win ui-raised">
        <div className="wr-bar">
          <span className="wr-fmt">
            <G n="doc" s={14} /> {m.fmt}
          </span>
          <ol className="wr-steps" aria-hidden="true">
            {WR_STEPS.map((t, i) => (
              <li key={t} className={step > i + 1 || step >= 5 ? 'is-done' : step === i + 1 ? 'is-now' : ''} title={t} />
            ))}
          </ol>
        </div>
        <div className={`wr-brief ${on(step >= 1)}`}>
          <span>Brief</span> {m.brief}
        </div>
        <div className="wr-page">
          <h4 className="wr-title">
            <Words text={m.title} run={step >= 2} gap={55} />
            <i className={`wr-caret ${step >= 2 && step < 5 ? 'is-on' : ''}`} />
          </h4>
          <div className="wr-lines">
            {m.lines.map((w, i) =>
              w === 0 ? <span key={i} className="wr-gap" /> : <span key={i} className={`wr-ln ${on(step >= 3)}`} style={{ width: `${w}%`, transitionDelay: `${i * 90}ms` }} />,
            )}
          </div>
        </div>
        <div className="wr-foot">
          {m.meters.map(([label, val]) => (
            <span key={label} className="wr-meter">
              <small>{label}</small>
              <span className="wr-meter__trk">
                <span style={{ transform: `scaleX(${step >= 4 ? val / 100 : 0})` }} />
              </span>
            </span>
          ))}
          <span className={`wr-ready ${on(step >= 5)}`}>
            <G n="check" s={14} /> Ready to publish
          </span>
        </div>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- 03 ResearchBot */
const IN_SOURCES = [
  { t: 'Industry report', g: 'doc', c: 'market', x: 0, y: 0, f: 'Category demand up across two regions' },
  { t: 'Pricing pages', g: 'tag', c: 'competitors', x: 0, y: 1, f: 'Two rivals added online booking' },
  { t: 'Local news', g: 'news', c: 'news', x: 0, y: 2, f: 'New licensing rule from next quarter' },
  { t: 'Search trends', g: 'search', c: 'market', x: 1, y: 0, f: 'Searches for the service are rising' },
  { t: 'Reviews', g: 'star', c: 'competitors', x: 1, y: 1, f: 'Wait times are the top complaint' },
  { t: 'Regulators', g: 'shield', c: 'news', x: 1, y: 2, f: 'Guidance published for operators' },
]
const IN_INSIGHTS: Record<string, string> = {
  market: 'Demand signals are rising in two service areas.',
  competitors: 'Two competitors now offer online booking.',
  news: 'New local regulations take effect next quarter.',
}

function Intel({ step, variant, selected, node, onNode }: VP) {
  const cat = variant in IN_INSIGHTS ? variant : 'market'
  const wireRefs = useMemo(() => IN_SOURCES.map(() => createRef<SVGPathElement>()), [])
  const pathD = (s: (typeof IN_SOURCES)[number]) => {
    const ty = 30 + s.y * 68
    return s.x === 0 ? `M128,${ty} C170,${ty} 160,98 178,98` : `M272,${ty} C230,${ty} 240,98 222,98`
  }
  const rel = (s: (typeof IN_SOURCES)[number]) => s.c === cat
  const count = IN_SOURCES.filter(rel).length
  return (
    <div className={`v v-in ${step === 2 ? 'is-scan' : ''} ${step >= 3 ? 'is-sorted' : ''} ${step >= 4 ? 'is-linked' : ''}`}>
      <div className="in-net">
        <svg className="in-wires" viewBox="0 0 400 196" aria-hidden="true">
          {IN_SOURCES.map((s, i) => (
            <g key={s.t}>
              <path d={pathD(s)} className={`in-w ${on(step >= 1)} ${rel(s) && step >= 4 ? 'is-hot' : ''} ${!rel(s) && step >= 3 ? 'is-quiet' : ''}`} />
              <path ref={wireRefs[i]} d={pathD(s)} className="in-w in-w--ghost" />
              {rel(s) && <Packet path={wireRefs[i]} run={step === 4} dur={0.8} delay={i * 0.12} r={3} />}
            </g>
          ))}
        </svg>
        <div className={`in-hub ${on(step >= 1)}`}>
          <span className="in-hub__ring" />
          <span className="in-hub__core">
            <G n="flow" />
          </span>
        </div>
        {IN_SOURCES.map((s, i) => (
          <button
            key={s.t}
            type="button"
            tabIndex={selected ? 0 : -1}
            aria-hidden={!selected}
            className={`in-src in-src--${s.x ? 'r' : 'l'} ${on(step >= 1)} ${rel(s) && step >= 3 ? 'is-rel' : ''} ${!rel(s) && step >= 3 ? 'is-quiet' : ''} ${node === i ? 'is-picked' : ''}`}
            style={{ top: `${((30 + s.y * 68) / 196) * 100}%`, transitionDelay: `${(s.y * 2 + s.x) * 70}ms` }}
            onClick={(e) => {
              e.stopPropagation()
              onNode(node === i ? -1 : i)
            }}
          >
            <G n={s.g} s={14} />
            <span>{s.t}</span>
            {node === i && <em className="in-pop">{s.f}</em>}
          </button>
        ))}
      </div>
      <div className={`in-card ui-raised ${on(step >= 5)}`}>
        <span className="in-card__k">
          Insight <i>· {count} sources</i>
        </span>
        <Words text={IN_INSIGHTS[cat]} run={step >= 5} gap={45} className="in-card__t" />
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- 04 SupportGenie (wide) */
const SP_MODES: Record<string, { msg: string; intent: string; kb: string; out: string; end: string }> = {
  general: {
    msg: 'How do I move my booking to Thursday?',
    intent: 'Booking change',
    kb: 'Help article · Rescheduling',
    out: 'You can move it from the link in your confirmation email — I’ve added the steps below.',
    end: 'Resolved',
  },
  escalation: {
    msg: 'I was charged twice and need this fixed today.',
    intent: 'Billing dispute · urgent',
    kb: 'Billing policy · Duplicate charges',
    out: 'Handed to the billing team with the order and payment history attached.',
    end: 'Assigned',
  },
}

function Support({ step, variant, compact }: VP) {
  const s = SP_MODES[variant] ?? SP_MODES.general
  const esc = variant === 'escalation'
  const status = step >= 6 ? (esc ? 'Assigned' : 'Resolved') : step >= 1 ? 'Open' : 'New'
  const owner = esc ? (step >= 5 ? 'Billing team' : 'AI agent') : step >= 5 ? 'Sam (approved)' : 'AI agent'
  const rows: [string, string, number][] = [
    ['Intent', step >= 2 ? s.intent : '—', 2],
    ['Priority', step >= 2 ? (esc ? 'Urgent' : 'Normal') : '—', 2],
    ['Source', step >= 3 ? s.kb.split(' · ')[1] : '—', 3],
    ['Owner', owner, 5],
  ]
  return (
    <div className={`v v-sp ${esc ? 'is-esc' : ''} ${compact ? 'is-compact' : ''}`}>
      <div className="sp-win ui-raised">
        <div className="sp-chrome">
          <span className="sp-lights">
            <i />
            <i />
            <i />
          </span>
          <span className="sp-chrome__t">Support inbox</span>
          <span className="ui-tag">Sample</span>
        </div>
        <div className="sp-body">
          <div className="sp-thread">
            <div className={`sp-msg ${on(step >= 1)}`}>
              <span className="sp-av">{esc ? 'TK' : 'MR'}</span>
              <div>
                <small>{esc ? 'Tom K.' : 'Maya R.'} · via chat · just now</small>
                <p className="sp-bubble">{s.msg}</p>
                <span className={`sp-intent ${on(step >= 2)}`}>
                  <i /> Intent detected · <b>{s.intent}</b>
                </span>
              </div>
            </div>
            <div className={`sp-kb ${on(step >= 3)}`}>
              <G n="doc" />
              <span>
                <b>{s.kb}</b>
                <small>Knowledge base · matched to this request</small>
              </span>
            </div>
            <div className={`sp-draft ${on(step >= 4)}`}>
              <small className="sp-draft__k">{esc ? 'Hand-off note' : 'Suggested reply'} · drafted by AI</small>
              <p>
                <Words text={s.out} run={step >= 4} gap={34} />
              </p>
              <div className="sp-draft__act">
                <span className={`sp-btn ${step >= 5 ? 'is-done' : ''}`}>
                  <G n={step >= 5 ? 'check' : esc ? 'user' : 'send'} s={14} />
                  <span>{esc ? (step >= 5 ? 'Routed to a person' : 'Route to billing') : step >= 5 ? 'Sent' : 'Approve & send'}</span>
                </span>
                <small>{esc ? 'A person takes it from here' : 'A person approves before it sends'}</small>
              </div>
            </div>
          </div>
          <aside className="sp-side">
            <div className="sp-side__h">
              <small>Ticket</small>
              <span className={`sp-status is-${status.toLowerCase()}`}>
                <i />
                {status}
              </span>
            </div>
            <dl>
              {rows.map(([k, val, req]) => (
                <div key={k} className={step >= req ? 'is-set' : ''}>
                  <dt>{k}</dt>
                  <dd key={String(val)}>{val}</dd>
                </div>
              ))}
            </dl>
            <ol className="sp-trail">
              {['Received', 'Understood', 'Answer found', esc ? 'Handed off' : 'Replied'].map((t, i) => (
                <li key={t} className={step >= [1, 2, 3, 5][i] ? 'is-on' : ''}>
                  {t}
                </li>
              ))}
            </ol>
          </aside>
        </div>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- 05 FinanceAI */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const CF_MODES: Record<string, { label: string; data: number[]; fc: number[]; insight: string; delta: string }> = {
  revenue: {
    label: 'Revenue',
    data: [42, 45, 44, 50, 52, 49, 56, 60, 58, 63, 67, 70],
    fc: [72, 75, 79],
    insight: 'Strongest growth in the last quarter',
    delta: '+11% vs prior quarter',
  },
  expenses: {
    label: 'Expenses',
    data: [38, 39, 41, 40, 44, 43, 45, 47, 46, 48, 47, 49],
    fc: [50, 50, 51],
    insight: 'Software spend is the fastest-growing line',
    delta: '+4% vs prior quarter',
  },
  forecast: {
    label: 'Forecast',
    data: [42, 45, 44, 50, 52, 49, 56, 60, 58, 63, 67, 70],
    fc: [74, 79, 85],
    insight: 'Projection assumes current growth continues',
    delta: 'Range shown as shaded band',
  },
}

function CFO({ step, variant, selected }: VP) {
  const f = CF_MODES[variant] ?? CF_MODES.revenue
  const bars = variant === 'expenses'
  const X = (i: number) => 8 + (344 / 14) * i
  const Y = (v: number) => 182 - ((v - 30) / 60) * 166
  const pts = f.data.map((v, i) => [X(i), Y(v)] as const)
  const smooth = (p: readonly (readonly [number, number])[]) => {
    let d = `M${p[0][0]},${p[0][1]}`
    for (let i = 0; i < p.length - 1; i++) {
      const p0 = p[i - 1] ?? p[i]
      const p1 = p[i]
      const p2 = p[i + 1]
      const p3 = p[i + 2] ?? p2
      d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)},${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)},${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`
    }
    return d
  }
  const line = smooth(pts)
  const last = pts[pts.length - 1]
  const fcLine = smooth([last, ...f.fc.map((v, i) => [X(12 + i), Y(v)] as const)])
  const band = `M${last[0]},${last[1]} ${f.fc.map((v, i) => `L${X(12 + i)},${Y(v + 3 + i * 2.5)}`).join(' ')} ${[...f.fc]
    .reverse()
    .map((v, i) => `L${X(14 - i)},${Y(v - 3 - (2 - i) * 2.5)}`)
    .join(' ')} Z`
  const peak = f.data.indexOf(Math.max(...f.data))
  const [hoverIdx, setHoverIdx] = useState(-1)
  useEffect(() => setHoverIdx(-1), [variant, selected])
  const idx = hoverIdx >= 0 ? hoverIdx : 11
  const val = step >= 2 ? f.data[idx] : 0
  const lineRef = useRef<SVGPathElement>(null)
  const fcRef = useRef<SVGPathElement>(null)
  useDraw(lineRef, step >= 2 && !bars, 1.3)
  useDraw(fcRef, step >= 4, 0.9)

  return (
    <div className={`v v-cf ${bars ? 'is-bars' : ''} ${selected ? 'is-live' : ''}`}>
      <div className="cf-head">
        <span>
          <small>
            {f.label} · {MONTHS[idx]} · sample
          </small>
          <b>
            $<Roll v={val} fmt={(x) => x.toFixed(1)} />k
          </b>
        </span>
        <span className={`cf-delta ${on(step >= 2)}`}>{f.delta}</span>
      </div>
      <svg
        key={variant}
        className="cf-chart"
        viewBox="0 0 360 196"
        onPointerMove={(e) => {
          if (!selected || step < 3) return
          const r = e.currentTarget.getBoundingClientRect()
          const x = ((e.clientX - r.left) / r.width) * 360
          setHoverIdx(Math.max(0, Math.min(11, Math.round((x - 8) / (344 / 14)))))
        }}
        onPointerLeave={() => setHoverIdx(-1)}
      >
        <defs>
          <linearGradient id="cf2-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="cf-stop" stopOpacity="0.28" />
            <stop offset="1" className="cf-stop" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[40, 60, 80].map((v) => (
          <g key={v} className={`cf-grid ${on(step >= 1)}`}>
            <path d={`M0,${Y(v)} H360`} />
            <text x={360} y={Y(v) - 4} textAnchor="end">
              {v}k
            </text>
          </g>
        ))}
        <path d={`M${X(12) - 6},6 V182`} className={`cf-now ${on(step >= 4)}`} />
        {bars ? (
          pts.map(([x, y], i) => (
            <rect key={i} x={x - 7} width="14" y={y} height={182 - y} rx="4" className={`cf-bar ${on(step >= 2)} ${i === idx && step >= 3 ? 'is-hi' : ''}`} style={{ transitionDelay: `${i * 45}ms` }} />
          ))
        ) : (
          <>
            <path d={`${line} L${last[0]},182 L${pts[0][0]},182 Z`} fill="url(#cf2-area)" className={`cf-area ${on(step >= 2)}`} />
            <path ref={lineRef} d={line} pathLength={1} className="cf-line" />
          </>
        )}
        <path d={band} className={`cf-band ${on(step >= 4)}`} />
        <path ref={fcRef} d={fcLine} pathLength={1} className="cf-fc" />
        {!bars &&
          pts.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i === peak ? 3.4 : 2.2} className={`cf-pt ${on(step >= 3)} ${i === peak ? 'is-peak' : ''}`} style={{ transitionDelay: `${i * 35}ms` }} />
          ))}
        {step >= 3 && (
          <g className="cf-scrub" transform={`translate(${pts[idx][0]} 0)`}>
            <path d="M0,6 V182" />
            {!bars && <circle cy={pts[idx][1]} r="5" />}
          </g>
        )}
        {['Q1', 'Q2', 'Q3', 'Q4'].map((q, i) => (
          <text key={q} x={X(i * 3 + 1)} y={196} textAnchor="middle" className={`cf-x ${on(step >= 1)}`}>
            {q}
          </text>
        ))}
        <text x={X(13)} y={196} textAnchor="middle" className={`cf-x cf-x--n ${on(step >= 4)}`}>
          Next
        </text>
      </svg>
      <div className={`cf-insight ${on(step >= 5)}`}>
        <G n="chart" s={14} />
        <Words text={f.insight} run={step >= 5} gap={40} />
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- 06 LegalMind */
const LEGAL_DOCS: Record<
  string,
  {
    doc: string
    clauses: { n: string; t: string; w: number[]; flag?: boolean }[]
    rules: [string, boolean][]
    risk: number
    note: string
  }
> = {
  policy: {
    doc: 'Data handling policy',
    clauses: [
      { n: '2.1', t: 'Data we collect', w: [96, 80] },
      { n: '4.2', t: 'Retention period', w: [92, 70], flag: false },
      { n: '5.3', t: 'Breach contact', w: [88, 54], flag: true },
    ],
    rules: [
      ['Retention period stated', true],
      ['Access controls defined', true],
      ['Breach contact listed', false],
    ],
    risk: 0,
    note: '1 item to confirm',
  },
  contract: {
    doc: 'Service agreement',
    clauses: [
      { n: '3.1', t: 'Payment terms', w: [94, 76], flag: false },
      { n: '7.4', t: 'Limitation of liability', w: [90, 62] },
      { n: '9.2', t: 'Automatic renewal', w: [86, 58], flag: true },
    ],
    rules: [
      ['Payment terms present', true],
      ['Liability cap present', true],
      ['Renewal notice period', false],
    ],
    risk: 1,
    note: '1 clause for legal review',
  },
  risk: {
    doc: 'Supplier contract',
    clauses: [
      { n: '6.1', t: 'Termination rights', w: [92, 78], flag: false },
      { n: '8.4', t: 'Indemnity scope', w: [90, 66], flag: true },
      { n: '11.2', t: 'Data transfer', w: [84, 60], flag: true },
    ],
    rules: [
      ['Termination rights', true],
      ['Indemnity scope', false],
      ['Data transfer terms', false],
    ],
    risk: 1,
    note: '2 clauses flagged',
  },
}

function Legal({ step, variant }: VP) {
  const l = LEGAL_DOCS[variant] ?? LEGAL_DOCS.contract
  const scanRef = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = scanRef.current
    if (!el || step !== 2 || rm()) return
    const tw = gsap.fromTo(
      el,
      { top: '0%', opacity: 1 },
      {
        top: '100%',
        duration: 1.1,
        ease: 'power1.inOut',
        onComplete: () => void gsap.to(el, { opacity: 0, duration: 0.2 }),
      },
    )
    return () => {
      tw.kill()
      gsap.set(el, { opacity: 0 })
    }
  }, [step])
  const tiers = ['Low', 'Medium', 'High']
  return (
    <div className={`v v-lg ${step >= 5 ? 'is-done' : ''}`}>
      <div key={variant} className={`lg-doc ui-raised ${on(step >= 1)}`}>
        <div className="lg-doc__h">
          <G n="doc" s={14} />
          <b>{l.doc}</b>
          <small>Sample</small>
        </div>
        <div className="lg-doc__b">
          <span ref={scanRef} className="lg-scan" />
          {l.clauses.map((c, i) => {
            const hasFlag = c.flag !== undefined
            return (
              <div
                key={c.n}
                className={`lg-cl ${hasFlag && step >= 3 ? (c.flag ? 'is-flag' : 'is-ok') : ''}`}
                style={{ transitionDelay: `${i * 160}ms` }}
              >
                <span className="lg-cl__t">
                  <em>§ {c.n}</em> {c.t}
                </span>
                {c.w.map((w, wi) => (
                  <span key={wi} className="lg-ln" style={{ width: `${w}%` }} />
                ))}
                {hasFlag && (
                  <span className={`lg-pin ${on(step >= 4)}`} style={{ transitionDelay: `${i * 140}ms` }}>
                    <G n={c.flag ? 'alert' : 'check'} s={12} />
                  </span>
                )}
              </div>
            )
          })}
          <div className="lg-fill" aria-hidden="true">
            {[94, 88, 72, 90, 64, 86, 78].map((w, i) => (
              <span key={i} className="lg-ln" style={{ width: `${w}%` }} />
            ))}
          </div>
        </div>
      </div>
      <div className="lg-side">
        <ul className="lg-rules">
          {l.rules.map(([label, ok], i) => (
            <li key={label} className={step >= 4 ? (ok ? 'is-ok' : 'is-flag') : ''} style={{ transitionDelay: `${i * 140}ms` }}>
              <span className="lg-rules__m">
                <G n={ok ? 'check' : 'alert'} s={12} />
              </span>
              {label}
            </li>
          ))}
        </ul>
        <div className={`lg-risk ${on(step >= 5)}`}>
          <small>Review status</small>
          <div className="lg-meter" data-r={step >= 5 ? l.risk : -1}>
            {tiers.map((t) => (
              <span key={t} />
            ))}
          </div>
          <b>{step >= 5 ? `${tiers[l.risk]} risk` : 'Reviewing…'}</b>
          <small>{l.note} · not legal advice</small>
        </div>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- 07 OpsBot (wide) */
const OPS_ICONS = ['bolt', 'box', 'flow', 'quote', 'user', 'truck']
const OPS_SUBS = ['Below threshold', '18 of 120 left', 'Reorder now', '3 vendors asked', 'Manager · a person', 'Delivery booked']
const OPS_TITLES = ['Stock alert', 'Check inventory', 'Reorder?', 'Request quotes', 'Approval', 'Order confirmed']

function Ops({ step, selected, compact, node, onNode }: VP) {
  const level = step >= 1 ? 15 : 34
  const focus = node >= 0
  const wireRefs = useMemo(() => Array.from({ length: 5 }, () => createRef<SVGPathElement>()), [])
  const coords: [number, number][] = compact
    ? [
        [60, 34],
        [60, 106],
        [60, 178],
        [60, 250],
        [60, 322],
        [60, 394],
      ]
    : [
        [82, 56],
        [300, 56],
        [518, 56],
        [518, 168],
        [300, 168],
        [82, 168],
      ]
  const wirePath = (i: number) => {
    const [x1, y1] = coords[i]
    const [x2, y2] = coords[i + 1]
    if (compact) return `M22,${y1 + 20} V${y2 - 20}`
    if (y1 === y2) return x1 < x2 ? `M${x1 + 80},${y1} H${x2 - 80}` : `M${x1 - 80},${y1} H${x2 + 80}`
    return `M${x1},${y1 + 28} V${y2 - 28}`
  }

  return (
    <div className={`v v-op ${compact ? 'is-compact' : ''} ${focus ? 'has-focus' : ''}`}>
      <div className={`op-inv ui-raised ${on(step >= 1)}`}>
        <div className="op-inv__h">
          <G n="box" s={14} />
          <b>Packaging film</b>
          <small>SKU 2041 · sample</small>
        </div>
        <div className="op-tank">
          <span className="op-tank__fill" style={{ '--lv': level / 100 } as React.CSSProperties} />
          <span className="op-tank__line">
            <i>Reorder at 20%</i>
          </span>
        </div>
        <div className="op-inv__f">
          <span>
            <Roll v={level} />%
          </span>
          <span className={`op-led ${step >= 1 ? 'is-low' : ''}`}>{step >= 1 ? 'Low stock' : 'Healthy'}</span>
        </div>
      </div>
      <div className="op-flow">
        <svg
          viewBox={compact ? '0 0 44 428' : '0 0 600 224'}
          className="op-wires"
          aria-hidden="true"
          preserveAspectRatio={compact ? 'none' : 'xMidYMid meet'}
        >
          {coords.slice(0, -1).map((_, i) => (
            <g key={i}>
              <path d={wirePath(i)} className={`op-e ${step >= i + 2 ? 'is-on' : ''} ${focus && node !== i && node !== i + 1 ? 'is-dim' : ''}`} />
              <path ref={wireRefs[i]} d={wirePath(i)} className="op-e op-e--ghost" />
              <Packet path={wireRefs[i]} run={step === i + 2} dur={0.7} />
            </g>
          ))}
        </svg>
        {!compact && <span className={`op-no ${step >= 3 ? 'is-quiet' : ''}`}>No · keep monitoring</span>}
        {OPS_NODES.map((n, i) => {
          const k = i + 1
          const st = step > k ? 'is-done' : step === k ? 'is-now' : ''
          const [cx, cy] = coords[i]
          return (
            <button
              key={n.id}
              type="button"
              tabIndex={selected ? 0 : -1}
              aria-hidden={!selected}
              aria-pressed={selected ? node === i : undefined}
              aria-label={selected ? `${n.t}: ${n.d}` : undefined}
              className={`op-n ${st} ${i === 2 ? 'op-n--q' : ''} ${node === i ? 'is-picked' : ''} ${focus && node !== i ? 'is-dim' : ''}`}
              style={compact ? { top: `${(cy / 428) * 100}%` } : { left: `${(cx / 600) * 100}%`, top: `${(cy / 224) * 100}%` }}
              onClick={(e) => {
                if (!selected) return
                e.stopPropagation()
                onNode(node === i ? -1 : i)
              }}
            >
              <span className="op-n__ic">
                <G n={step > k ? 'check' : OPS_ICONS[i]} s={15} />
              </span>
              <span className="op-n__t">
                <b>{OPS_TITLES[i]}</b>
                <small>{step >= k ? OPS_SUBS[i] : 'Waiting'}</small>
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export const VISUALS: Record<AgentId, (p: VP) => React.ReactElement> = {
  tivagent: SDR,
  contentbot: Writer,
  researchbot: Intel,
  supportgenie: Support,
  financeai: CFO,
  legalmind: Legal,
  opsbot: Ops,
}
