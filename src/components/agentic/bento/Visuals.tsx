import { createRef, useEffect, useMemo, useRef } from 'react'
import gsap from 'gsap'
import type { AgentId } from '../agenticData'
import { FINANCE, LEGAL, OPS_NODES, SUPPORT } from './bentoData'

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

export type VP = { step: number; N: number; variant: string; selected: boolean; compact: boolean; node: number; onNode: (i: number) => void }
const atF = (step: number) => (k: number) => (step >= k ? 'is-on' : '')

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
function Support({ step, variant, compact }: VP) {
  const at = atF(step)
  const s = SUPPORT[variant] ?? SUPPORT.general
  const esc = variant === 'escalation'
  return (
    <svg viewBox={compact ? '0 0 440 540' : '0 0 880 300'} className="bx bx--support" aria-hidden="true">
      {/* panel A: understand the inquiry */}
      <g className={`sp-msg ${at(1)}`} transform="translate(26 34)">
        <circle cx="16" cy="18" r="14" className="sp-av" />
        <text x="16" y="22" textAnchor="middle" className="bx-t bx-t--b">
          C
        </text>
        <foreignObject x="38" y="0" width="250" height="60">
          <div className="sp-bubble">{s.msg}</div>
        </foreignObject>
      </g>
      <path d="M90,100 C90,124 90,128 104,140" className={`sp-flow ${at(2)}`} pathLength={1} />
      <g className={`sp-intent ${at(2)}`} transform="translate(62 140)">
        <rect width="196" height="30" rx="15" className={`bx-glass ${esc ? 'bx-glass--lime' : ''}`} />
        <circle cx="16" cy="15" r="5" className="sp-intent__dot" />
        <text x="30" y="19.5" className="bx-t">
          Intent · <tspan className={esc ? 'bx-t--lime' : 'bx-t--cyan'}>{s.intent}</tspan>
        </text>
      </g>
      <path d="M160,170 C160,196 190,200 210,206" className={`sp-flow ${at(3)}`} pathLength={1} />
      <g className={`sp-kb ${at(3)}`} transform="translate(196 196)">
        <rect width="224" height="62" rx="14" className="bx-glass" />
        <path d="M18,16 h14 l6,6 v18 h-20 z" className="sp-kb__doc" />
        <text x="50" y="27" className="bx-t bx-t--b">
          {s.kb}
        </text>
        <text x="50" y="44" className="bx-t bx-t--xs">
          Knowledge base · sample
        </text>
      </g>
      {/* hand-off between panels */}
      {compact ? <path d="M196,227 C70,227 40,300 40,410" className={`sp-flow ${at(4)}`} pathLength={1} /> : <path d="M420,227 C452,227 446,160 474,160" className={`sp-flow ${at(4)}`} pathLength={1} />}

      {/* panel B: answer or escalate */}
      <g transform={compact ? 'translate(-434 250)' : undefined}>
        <circle cx="474" cy="160" r="6" className={`sp-fork ${at(4)}`} />
        <path d="M474,160 C510,160 510,86 548,86" className={`sp-branch ${!esc && step >= 4 ? 'is-on' : ''} ${esc ? 'is-quiet' : ''}`} pathLength={1} />
        <path d="M474,160 C510,160 510,226 548,226" className={`sp-branch ${esc && step >= 4 ? 'is-on' : ''} ${!esc ? 'is-quiet' : ''}`} pathLength={1} />
        <g className={`sp-lane ${!esc ? 'is-active' : 'is-quiet'} ${!esc ? at(4) : ''}`} transform="translate(548 40)">
          <rect width="300" height="92" rx="16" className="bx-glass bx-glass--hi" />
          <text x="16" y="22" className="bx-t bx-t--cyan">
            Suggested reply
          </text>
          <foreignObject x="16" y="30" width="270" height="40">
            <div className="sp-reply">{SUPPORT.general.out}</div>
          </foreignObject>
          <text x="16" y="80" className={`bx-t bx-t--xs sp-approve ${!esc && step >= 5 ? 'is-on' : ''}`}>
            {!esc && step >= 5 ? 'Approved by your agent' : 'Waiting for agent approval'}
          </text>
        </g>
        <g className={`sp-lane ${esc ? 'is-active' : 'is-quiet'} ${esc ? at(4) : ''}`} transform="translate(548 180)">
          <rect width="300" height="92" rx="16" className="bx-glass bx-glass--hi" />
          <circle cx="24" cy="22" r="9" className="sp-person" />
          <path d="M20.5 21.5a3.5 3.5 0 1 1 7 0M17.5 28c1.5-2.4 3.7-3.4 6.5-3.4s5 1 6.5 3.4" className="sp-person__g" transform="translate(0 -3)" />
          <text x="42" y="26" className="bx-t bx-t--lime">
            Escalate to a person
          </text>
          <foreignObject x="16" y="38" width="270" height="40">
            <div className="sp-reply">{SUPPORT.escalation.out}</div>
          </foreignObject>
        </g>
        <g className={`sp-done ${at(6)}`} transform={esc ? 'translate(790 194)' : 'translate(790 54)'}>
          <rect x="-34" y="-12" width="76" height="24" rx="12" />
          <path d="m-22 0.4 3 3 5.6-6" />
          <text x="-8" y="4.5" className="bx-t bx-t--xs">
            {s.end}
          </text>
        </g>
      </g>
    </svg>
  )
}

/* ---------------------------------------------------------------- 05 FinanceAI */
function CFO({ step, variant }: VP) {
  const at = atF(step)
  const f = FINANCE[variant] ?? FINANCE.revenue
  const X = (i: number) => 44 + i * 24.4
  const Y = (v: number) => 226 - v * 1.55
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
  const fcPts = [last, ...f.fc.map((v, i) => [X(12 + i), Y(v)] as const)]
  const fcLine = smooth(fcPts)
  const band = `M${last[0]},${last[1]} ${f.fc.map((v, i) => `L${X(12 + i)},${Y(v + 4 + i * 3)}`).join(' ')} ${f.fc
    .map((_, i) => `L${X(14 - i)},${Y(f.fc[2 - i] - 4 - (2 - i) * 3)}`)
    .join(' ')} Z`
  const peak = f.data.indexOf(Math.max(...f.data))
  return (
    <svg viewBox="0 0 420 300" className="bx bx--cfo" aria-hidden="true" key={variant}>
      <defs>
        <linearGradient id="cf-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c6ff00" stopOpacity="0.24" />
          <stop offset="1" stopColor="#c6ff00" stopOpacity="0" />
        </linearGradient>
      </defs>
      <text x="44" y="40" className="bx-t bx-t--d">
        {f.label}
      </text>
      <text x="44" y="58" className="bx-t bx-t--s">
        {f.delta}
      </text>
      <g transform="translate(330 30)">
        <rect width="66" height="20" rx="10" className="cf-pill" />
        <text x="33" y="14" textAnchor="middle" className="bx-t bx-t--xs">
          sample data
        </text>
      </g>
      <g className={`cf-grid ${at(1)}`}>
        {[0, 25, 50, 75].map((v) => (
          <g key={v}>
            <path d={`M44,${Y(v)} H396`} className={v ? 'bx-hair bx-hair--dash' : 'bx-hair'} />
            <text x="36" y={Y(v) + 3.5} textAnchor="end" className="bx-t bx-t--xs">
              {v}
            </text>
          </g>
        ))}
        {['Q1', 'Q2', 'Q3', 'Q4'].map((q, i) => (
          <text key={q} x={X(i * 3 + 1)} y="242" textAnchor="middle" className="bx-t bx-t--xs">
            {q}
          </text>
        ))}
        <text x={X(13)} y="242" textAnchor="middle" className="bx-t bx-t--xs cf-next">
          Next
        </text>
      </g>
      <path d={`${line} L${last[0]},226 L44,226 Z`} fill="url(#cf-area)" className={`cf-area ${at(2)}`} />
      <path d={line} pathLength={1} className={`cf-line ${at(2)}`} />
      <path d={band} className={`cf-band ${at(4)}`} />
      <path d={fcLine} pathLength={1} className={`cf-fc ${at(4)}`} />
      {pts.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i === peak ? 3.6 : 2.4} className={`cf-pt ${at(3)} ${i === peak ? 'is-peak' : ''}`} style={{ transitionDelay: `${i * 40}ms` }} />
      ))}
      <path d={`M${pts[peak][0]},${pts[peak][1] + 6} V226`} className={`cf-guide ${at(5)}`} />
      <g className={`cf-insight ${at(5)}`} transform="translate(44 256)">
        <rect width="352" height="34" rx="12" className="bx-glass bx-glass--lime" />
        <circle cx="16" cy="17" r="4" className="cf-insight__dot" />
        <text x="28" y="21.5" className="bx-t">
          {f.insight}
        </text>
      </g>
    </svg>
  )
}

/* ---------------------------------------------------------------- 06 LegalMind */
function Legal({ step, variant }: VP) {
  const at = atF(step)
  const l = LEGAL[variant] ?? LEGAL.contract
  const lines = Array.from({ length: 11 }, (_, i) => ({ i, y: 64 + i * 18 + (i > 3 ? 8 : 0) + (i > 7 ? 8 : 0), w: [150, 164, 132, 158, 166, 148, 120, 160, 152, 138, 108][i] }))
  return (
    <svg viewBox="0 0 420 300" className="bx bx--legal" aria-hidden="true">
      <g className="lg-doc" transform="translate(24 22)">
        <rect width="214" height="264" rx="14" className="bx-glass bx-glass--hi" />
        <text x="18" y="26" className="bx-t bx-t--b">
          {l.doc}
        </text>
        <text x="18" y="41" className="bx-t bx-t--xs">
          Sample document
        </text>
        {lines.map(({ i, y, w }) => {
          const hl = l.hl.includes(i)
          return (
            <g key={i}>
              <rect x="14" y={y - 7} width={w + 12} height="14" rx="4" className={`lg-hl ${hl && step >= 3 ? 'is-on' : ''}`} style={{ transitionDelay: `${l.hl.indexOf(i) * 140}ms` }} />
              <rect x="20" y={y - 2} width={w} height="4" rx="2" className={`lg-ln ${hl && step >= 3 ? 'is-hl' : ''}`} />
              {hl && (
                <g className={`lg-mark ${at(4)}`} transform={`translate(196 ${y})`}>
                  <circle r="7" />
                  <text y="3.5" textAnchor="middle" className="bx-t bx-t--xs">
                    §
                  </text>
                </g>
              )}
            </g>
          )
        })}
        <rect x="6" width="202" height="2" className={`lg-scan ${step === 2 ? 'is-run' : ''}`} y="50" />
      </g>
      <g className={`lg-panel ${at(4)}`} transform="translate(254 22)">
        <rect width="150" height="264" rx="14" className="bx-glass" />
        <text x="14" y="26" className="bx-t bx-t--s">
          Policy match
        </text>
        {l.rules.map(([r, ok], i) => (
          <g key={r} transform={`translate(14 ${50 + i * 40})`} className={`lg-rule ${step >= 5 ? (ok ? 'is-ok' : 'is-flag') : ''}`} style={{ transitionDelay: `${i * 120}ms` }}>
            <rect width="16" height="16" rx="5" />
            <path d={ok ? 'm4 8.3 3 3 5-5.6' : 'M8 4.5v5M8 12.2v.1'} />
            <foreignObject x="22" y="-2" width="104" height="34">
              <div className="lg-rule__t">{r}</div>
            </foreignObject>
          </g>
        ))}
        <g className={`lg-risk ${at(5)} is-${l.risk.toLowerCase()}`} transform="translate(14 184)">
          <text className="bx-t bx-t--xs">Review status</text>
          <rect y="8" width="122" height="26" rx="13" />
          <text x="61" y="25" textAnchor="middle" className="bx-t">
            {l.risk} risk
          </text>
          <text y="52" className="bx-t bx-t--xs">
            {l.note}
          </text>
          <text y="66" className="bx-t bx-t--xs lg-disclaim">
            Sample · not legal advice
          </text>
        </g>
      </g>
    </svg>
  )
}

/* ---------------------------------------------------------------- 07 OpsBot (wide) */
type ON = { x: number; y: number; k: number; shape?: 'diamond' | 'human' }
const OPS_FULL: ON[] = [
  { x: 64, y: 160, k: 1 },
  { x: 196, y: 160, k: 2 },
  { x: 330, y: 160, k: 3, shape: 'diamond' },
  { x: 520, y: 92, k: 4 },
  { x: 666, y: 92, k: 5, shape: 'human' },
  { x: 812, y: 92, k: 6 },
]
const OPS_COMPACT: ON[] = [
  { x: 64, y: 140, k: 1 },
  { x: 220, y: 140, k: 2 },
  { x: 370, y: 140, k: 3, shape: 'diamond' },
  { x: 64, y: 420, k: 4 },
  { x: 220, y: 420, k: 5, shape: 'human' },
  { x: 370, y: 420, k: 6 },
]
function Ops({ step, selected, compact, node, onNode }: VP) {
  const P = compact ? OPS_COMPACT : OPS_FULL
  const edge = (a: ON, b: ON) => {
    if (Math.abs(a.y - b.y) < 2) return `M${a.x + 26},${a.y} H${b.x - 26}`
    if (compact) return `M${a.x},${a.y + 28} C${a.x},${a.y + 150} ${b.x},${b.y - 150} ${b.x},${b.y - 28}`
    return `M${a.x + 26},${a.y} C${a.x + 90},${a.y} ${b.x - 90},${b.y} ${b.x - 26},${b.y}`
  }
  const mon = compact ? null : { x: 520, y: 236 }
  const focus = node >= 0
  return (
    <svg viewBox={compact ? '0 0 440 560' : '0 0 880 300'} className={`bx bx--ops ${focus ? 'has-focus' : ''}`} aria-hidden={!selected}>
      <g transform="translate(24 30)" className="op-status">
        {[
          ['Supplier portal', 'ok'],
          ['Inventory', 'low'],
          ['ERP sync', 'ok'],
        ].map(([t, s], i) => (
          <g key={t} transform={`translate(${i * 128} 0)`}>
            <rect width="118" height="24" rx="12" className="bx-glass" />
            <circle cx="15" cy="12" r="4" className={`op-led is-${s}`} />
            <text x="26" y="16" className="bx-t bx-t--xs">
              {t} · {s}
            </text>
          </g>
        ))}
      </g>
      {P.slice(0, -1).map((a, i) => {
        const b = P[i + 1]
        const on = step >= b.k
        const dim = focus && node !== i && node !== i + 1
        return <path key={i} d={edge(a, b)} pathLength={1} className={`op-edge ${on ? 'is-on' : ''} ${dim ? 'is-dim' : ''}`} />
      })}
      {mon && (
        <g className={`op-no ${step >= 3 ? 'is-quiet' : ''}`}>
          <path d={`M${P[2].x},${P[2].y + 28} C${P[2].x},${mon.y} ${mon.x - 90},${mon.y} ${mon.x - 26},${mon.y}`} className="op-edge op-edge--no" />
          <rect x={mon.x - 26} y={mon.y - 16} width="120" height="32" rx="12" className="bx-glass" />
          <text x={mon.x - 12} y={mon.y + 4.5} className="bx-t bx-t--xs">
            No · log &amp; monitor
          </text>
        </g>
      )}
      {!compact && (
        <text x="420" y="110" className={`bx-t bx-t--xs op-yes ${step >= 3 ? 'is-on' : ''}`}>
          Yes · reorder
        </text>
      )}
      {P.map((p, i) => {
        const n = OPS_NODES[i]
        const st = step > p.k ? 'is-done' : step === p.k ? 'is-now' : ''
        const dim = focus && node !== i
        return (
          <g
            key={n.id}
            className={`op-node ${st} ${node === i ? 'is-picked' : ''} ${dim ? 'is-dim' : ''} ${selected ? 'is-pickable' : ''}`}
            transform={`translate(${p.x} ${p.y})`}
            role={selected ? 'button' : undefined}
            tabIndex={selected ? 0 : -1}
            aria-label={selected ? `${n.t}: ${n.d}` : undefined}
            aria-pressed={selected ? node === i : undefined}
            onClick={(e) => {
              if (!selected) return
              e.stopPropagation()
              onNode(node === i ? -1 : i)
            }}
            onKeyDown={(e) => {
              if (!selected || (e.key !== 'Enter' && e.key !== ' ')) return
              e.preventDefault()
              e.stopPropagation()
              onNode(node === i ? -1 : i)
            }}
          >
            <circle r="34" className="op-hit" />
            {p.shape === 'diamond' ? <rect x="-19" y="-19" width="38" height="38" rx="8" transform="rotate(45)" className="op-body" /> : <rect x="-26" y="-26" width="52" height="52" rx="16" className="op-body" />}
            {p.shape === 'human' ? (
              <path d="M-5.5 -4a5.5 5.5 0 1 1 11 0 5.5 5.5 0 0 1-11 0M-10 12c2.3-4 5.6-6 10-6s7.7 2 10 6" className="op-glyph" />
            ) : p.shape === 'diamond' ? (
              <text y="4.5" textAnchor="middle" className="bx-t bx-t--b op-q">
                ?
              </text>
            ) : (
              <circle r="5" className="op-core" />
            )}
            <circle r="30" className="op-ripple" />
            <text y="48" textAnchor="middle" className="bx-t op-label">
              {n.t}
            </text>
          </g>
        )
      })}
    </svg>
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
