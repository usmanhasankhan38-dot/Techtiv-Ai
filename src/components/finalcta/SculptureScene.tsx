import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { onTheme, themeState } from '../../lib/theme'

/* ==========================================================================
   Final CTA — 10 floating liquid-glass discs framing the content.
   · Geometry: lathe disc with rounded rim (seamless continuous lens).
   · Material: MeshPhysicalMaterial transmission + clearcoat + iridescence,
     plus an additive Fresnel rim + internal light-sweep shader overlay.
   · Layout: elliptical ring framing the eyebrow/title/CTA bounds (ct, cw, cf)
     on desktop, or a compact ring below the CTAs on narrow viewports.
   ========================================================================== */
export type CtaState = {
  px: number
  py: number
  inside: number
  enter: number
  exit: number
  hover: number
  /** 0–1: bottom of CTAs within the section */
  cf: number
  /** 0–1: top of eyebrow within the section */
  ct: number
  /** 0–1: headline width within the section */
  cw: number
}

const TAU = Math.PI * 2

function makeDiscGeometry(segments: number) {
  const half = 0.12 / 2
  const pts: THREE.Vector2[] = [new THREE.Vector2(0, -half)]
  for (let i = 0; i <= 14; i++) {
    const a = -Math.PI / 2 + (i / 14) * Math.PI
    pts.push(new THREE.Vector2(0.94 + half * Math.cos(a), half * Math.sin(a)))
  }
  pts.push(new THREE.Vector2(0, half))
  const g = new THREE.LatheGeometry(pts, segments)
  g.rotateX(Math.PI / 2)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}

function createRimMaterial(color: string) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uK: { value: 1 },
    },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec2 vL;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vL = position.xy; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uK; varying vec3 vN; varying vec3 vV; varying vec2 vL;
      void main(){
        float f = pow(1.0 - abs(dot(vN, vV)), 2.4);
        float key = 0.45 + 0.75 * max(dot(vN, normalize(vec3(-0.55, 0.65, 0.5))), 0.0);
        float r = length(vL);
        float sweep = smoothstep(-0.9, 1.0, dot(vL, vec2(0.62, -0.78))) * (0.35 + 0.65 * r * r);
        float a = clamp((f * key * 1.25 + sweep * 0.34) * uK, 0.0, 1.0);
        gl_FragColor = vec4(uColor * a, a);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
}

type Palette = { c: string; a: string; cl: string; al: string; rim: string; riml: string }
const P_MINT: Palette = { c: '#b6f7e2', a: '#137a5c', cl: '#c8f8e8', al: '#0e6e52', rim: '#6dffd0', riml: '#0e6b52' }
const P_CYAN: Palette = { c: '#b4f1fb', a: '#0f6a86', cl: '#c6f2fb', al: '#0c6680', rim: '#3de8ff', riml: '#00708a' }
const P_TEAL: Palette = { c: '#aff0e8', a: '#11706a', cl: '#c4f3ed', al: '#0e6a63', rim: '#5ff3e2', riml: '#0a6a64' }
const P_LIME: Palette = { c: '#e6ffa8', a: '#5d850a', cl: '#eaffb8', al: '#557f0a', rim: '#c6ff00', riml: '#4f7d00' }

const PALETTES: Palette[] = [P_MINT, P_CYAN, P_TEAL, P_MINT, P_CYAN, P_LIME, P_TEAL, P_MINT, P_CYAN, P_TEAL]
const N_DISCS = PALETTES.length
const SIZES = [1, 0.86, 0.9, 1.08, 1.16, 1.12, 0.94, 0.84, 0.92, 1.04]
const phaseAngle = (i: number) => i * 0.62

function useStudioEnv() {
  const gl = useThree((s) => s.gl)
  const env = useMemo(() => {
    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#020806')
    const panel = (w: number, h: number, color: string, intensity: number, pos: [number, number, number], look: [number, number, number] = [0, 0, 0]) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }),
      )
      m.position.set(...pos)
      m.lookAt(...look)
      scene.add(m)
    }
    panel(6, 3, '#3de8ff', 3.6, [-5, 4, 4])
    panel(1.4, 7, '#c6ff00', 3, [6, 0, -2])
    panel(8, 2.4, '#14805a', 2.4, [0, -5, 2])
    panel(2.6, 0.6, '#ffffff', 6, [2, 5, 3])
    panel(4, 4, '#0b3d4a', 1.2, [-6, -1, -4])
    const pm = new THREE.PMREMGenerator(gl)
    const rt = pm.fromScene(scene, 0.035)
    pm.dispose()
    scene.traverse((o) => {
      const m = o as THREE.Mesh
      m.geometry?.dispose()
      ;(m.material as THREE.Material | undefined)?.dispose?.()
    })
    return rt
  }, [gl])
  useEffect(() => () => env.dispose(), [env])
  return env.texture
}

function Backdrop() {
  const camera = useThree((st) => st.camera) as THREE.PerspectiveCamera
  const size = useThree((st) => st.size)
  const [texDark, texLight] = useMemo(() => {
    const paint = (light: boolean) => {
      const c = document.createElement('canvas')
      c.width = 512
      c.height = 512
      const x = c.getContext('2d')!
      x.fillStyle = light ? '#f2f6f1' : '#030d06'
      x.fillRect(0, 0, 512, 512)
      const pool = (cx: number, cy: number, r: number, col: string) => {
        const g = x.createRadialGradient(cx, cy, 0, cx, cy, r)
        g.addColorStop(0, col)
        g.addColorStop(1, light ? 'rgba(242,246,241,0)' : 'rgba(3,13,6,0)')
        x.fillStyle = g
        x.fillRect(0, 0, 512, 512)
      }
      if (light) {
        pool(256, 420, 240, 'rgba(40,175,160,0.34)')
        pool(110, 340, 160, 'rgba(130,190,0,0.26)')
        pool(420, 300, 160, 'rgba(20,110,70,0.22)')
        pool(256, 470, 120, 'rgba(0,150,175,0.18)')
      } else {
        pool(256, 420, 240, 'rgba(40,175,160,0.7)')
        pool(110, 340, 160, 'rgba(160,220,0,0.36)')
        pool(420, 300, 160, 'rgba(20,110,70,0.5)')
        pool(256, 470, 120, 'rgba(61,232,255,0.25)')
      }
      const t = new THREE.CanvasTexture(c)
      t.colorSpace = THREE.SRGBColorSpace
      return t
    }
    return [paint(false), paint(true)]
  }, [])
  useEffect(
    () => () => {
      texDark.dispose()
      texLight.dispose()
    },
    [texDark, texLight],
  )
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uDark: { value: texDark },
          uLight: { value: texLight },
          uMix: { value: themeState.t },
        },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform sampler2D uDark; uniform sampler2D uLight; uniform float uMix; varying vec2 vUv;
          void main(){ gl_FragColor = mix(texture2D(uDark, vUv), texture2D(uLight, vUv), uMix);
          #include <colorspace_fragment>
        }`,
        depthWrite: false,
        toneMapped: false,
      }),
    [texDark, texLight],
  )
  useEffect(() => () => mat.dispose(), [mat])
  useFrame(() => {
    mat.uniforms.uMix.value = themeState.t
  })
  const z = -7
  const hh = 2 * (camera.position.z - z) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.25
  const ww = hh * (size.width / size.height)
  return (
    <mesh position={[0, 0, z]} renderOrder={-2} material={mat}>
      <planeGeometry args={[ww, hh]} />
    </mesh>
  )
}

function AdaptiveQuality({ onDegrade }: { onDegrade: () => void }) {
  const setDpr = useThree((s) => s.setDpr)
  const gl = useThree((s) => s.gl)
  const acc = useRef({ t: 0, n: 0, level: 0, skip: 6 })
  useEffect(() => {
    gl.transmissionResolutionScale = 0.5
  }, [gl])
  useFrame((_, dt) => {
    const a = acc.current
    if (a.skip > 0) {
      a.skip--
      return
    }
    a.t += dt
    a.n++
    if (a.t < 1.2) return
    const avg = a.t / a.n
    a.t = 0
    a.n = 0
    if (avg > 1 / 35 && a.level === 0) {
      a.level = 1
      a.skip = 3
      setDpr(1)
    } else if (avg > 1 / 22 && a.level === 1) {
      a.level = 2
      onDegrade()
    }
  })
  return null
}

type RingSlot = { x: number; y: number; z: number; ang: number; k: number }
type RingData = { cx: number; cy: number; slots: RingSlot[]; stackY: number; size: number }

function Disc({
  i,
  s,
  ring,
  geo,
  still,
}: {
  i: number
  s: React.RefObject<CtaState>
  ring: React.RefObject<RingData>
  geo: THREE.BufferGeometry
  still: boolean
}) {
  const g = useRef<THREE.Group>(null)
  const mat = useRef<THREE.MeshPhysicalMaterial>(null)
  const hov = useRef(0)
  const hovSpin = useRef(0)
  const pal = PALETTES[i]
  const rimMat = useMemo(() => createRimMaterial(pal.rim), [pal])
  useEffect(() => () => rimMat.dispose(), [rimMat])

  const cols = useMemo(
    () => ({
      c: new THREE.Color(pal.c),
      a: new THREE.Color(pal.a),
      cl: new THREE.Color(pal.cl),
      al: new THREE.Color(pal.al),
      r: new THREE.Color(pal.rim),
      rl: new THREE.Color(pal.riml),
    }),
    [pal],
  )
  const scratch = useMemo(
    () => ({
      radial: new THREE.Vector3(),
      tangent: new THREE.Vector3(),
      q1: new THREE.Quaternion(),
      q2: new THREE.Quaternion(),
      q3: new THREE.Quaternion(),
      qf: new THREE.Quaternion(),
      lastK: -1,
    }),
    [],
  )

  useFrame((st, dt) => {
    const r = ring.current!
    const slot = r.slots[i]
    if (!slot || !g.current) return
    const S = s.current!
    const d = Math.min(dt, 0.05)
    const t = still ? 1.4 : st.clock.elapsedTime
    hov.current += ((S.hover === i ? 1 : 0) - hov.current) * (1 - Math.exp(-d * 6))

    const b = 1 - Math.pow(1 - THREE.MathUtils.clamp(S.enter * 1.55 - i * 0.055, 0, 1), 3)
    const sx = r.cx + (i - (N_DISCS - 1) / 2) * r.size * 0.06
    const sy = r.stackY + (i - (N_DISCS - 1) / 2) * r.size * 0.035
    const rot = (1 - b) * 1.1
    const cosR = Math.cos(rot)
    const sinR = Math.sin(rot)
    const dx = slot.x - r.cx
    const dy = slot.y - r.cy
    const tx = r.cx + (dx * cosR - dy * sinR)
    const ty = r.cy + (dx * sinR + dy * cosR)

    let x = sx + (tx - sx) * b
    let y = sy + (ty - sy) * b
    let z = slot.z * b - (1 - b) * 1.5
    const ex = S.exit
    if (ex > 0) {
      x += (slot.x - r.cx) * ex * 0.55
      y += (slot.y - r.cy) * ex * 0.4 - ex * 1.2
      z -= ex * (1.2 + (i % 3) * 0.6)
    }
    if (!still) {
      x += Math.sin(t * 0.37 + i * 1.7) * r.size * 0.04
      y += Math.cos(t * 0.29 + i * 1.3) * r.size * 0.05
    }
    z += hov.current * 0.6

    g.current.position.set(x, y, z)
    g.current.scale.setScalar(slot.k * (0.55 + 0.45 * b) * (1 + hov.current * 0.08) * (1 - ex * 0.2))

    scratch.radial.set(Math.cos(slot.ang), Math.sin(slot.ang), 0)
    scratch.tangent.set(-Math.sin(slot.ang), Math.cos(slot.ang), 0)
    const ang = phaseAngle(i) + (still ? 0 : t * 0.95) + (1 - b) * 2.2
    scratch.q1.setFromAxisAngle(scratch.radial, ang)
    scratch.q2.setFromAxisAngle(scratch.tangent, 0.42)
    scratch.q3.multiplyQuaternions(scratch.q1, scratch.q2)
    hovSpin.current += (hov.current - hovSpin.current) * (1 - Math.exp(-d * 5))
    scratch.qf.identity()
    g.current.quaternion.copy(scratch.q3).slerp(scratch.qf, hovSpin.current * 0.85)

    const m = mat.current!
    const k = themeState.t
    if (k !== scratch.lastK) {
      scratch.lastK = k
      m.color.copy(cols.c).lerp(cols.cl, k)
      m.attenuationColor.copy(cols.a).lerp(cols.al, k)
      m.attenuationDistance = 1.1 - 0.35 * k
      rimMat.uniforms.uColor.value.copy(cols.r).lerp(cols.rl, k)
      rimMat.blending = k > 0.5 ? THREE.NormalBlending : THREE.AdditiveBlending
    }
    rimMat.uniforms.uK.value = (1.15 - 0.1 * k) * (1 + hov.current * 0.6)
    m.envMapIntensity = 2.8 - 0.6 * k + hov.current * 1.2
  })

  return (
    <group ref={g}>
      <mesh geometry={geo}>
        <meshPhysicalMaterial
          ref={mat}
          color={pal.c}
          transmission={1}
          thickness={0.22}
          ior={1.52}
          roughness={0.06}
          metalness={0}
          clearcoat={1}
          clearcoatRoughness={0.03}
          attenuationColor={pal.a}
          attenuationDistance={1.1}
          iridescence={0.35}
          iridescenceIOR={1.3}
          iridescenceThicknessRange={[180, 520]}
          specularIntensity={1}
          envMapIntensity={2.1}
        />
      </mesh>
      <mesh geometry={geo} material={rimMat} scale={1.008} renderOrder={2} />
    </group>
  )
}

function DiscField({ s, low }: { s: React.RefObject<CtaState>; low: boolean }) {
  const env = useStudioEnv()
  const scene = useThree((st) => st.scene)
  const camera = useThree((st) => st.camera)
  const vp = useThree((st) => st.viewport)
  const still = useThree((st) => st.frameloop) === 'demand'
  useEffect(() => {
    scene.environment = env
    return () => {
      scene.environment = null
    }
  }, [scene, env])

  const geo = useMemo(() => makeDiscGeometry(low ? 64 : 112), [low])
  useEffect(() => () => geo.dispose(), [geo])

  const vw = vp.width
  const vh = vp.height
  const ring = useRef<RingData>({ cx: 0, cy: 0, slots: [], stackY: 0, size: 1 })
  const layout = () => {
    const S = s.current!
    const compact = vw / vh < 0.9
    const topY = vh / 2 - S.ct * vh
    const botY = vh / 2 - S.cf * vh
    const r = ring.current
    r.slots.length = N_DISCS
    if (compact) {
      const space = Math.max(botY + vh / 2, vh * 0.24)
      const rad = Math.min(vw * 0.3, space * 0.3)
      const size = rad * 0.34
      const cy = botY - space * 0.42
      for (let i = 0; i < N_DISCS; i++) {
        const ang = Math.PI / 2 + (TAU * i) / N_DISCS
        r.slots[i] = { x: rad * Math.cos(ang), y: cy + rad * Math.sin(ang), z: Math.sin(ang * 2) * 0.35, ang, k: size * SIZES[i] }
      }
      r.cx = 0
      r.cy = cy
      r.size = size
      r.stackY = cy
    } else {
      const contentW = Math.max(S.cw, 0.4) * vw
      const size = Math.min(vh * 0.085, vw * 0.048)
      const cy = (topY + botY) / 2 + vh * 0.02
      const rx = Math.min((contentW / 2 + size * 1.7) / 0.94, vw / 2 - size * 1.15)
      const start = (160 * Math.PI) / 180
      const span = (220 * Math.PI) / 180
      for (let i = 0; i < N_DISCS; i++) {
        const ang = start + (span * i) / (N_DISCS - 1)
        const ry = Math.sin(ang) > 0 ? (topY - cy) * 0.55 : cy - botY + size * 2.2
        r.slots[i] = { x: rx * Math.cos(ang), y: cy + ry * Math.sin(ang), z: -0.4 + Math.sin(ang * 2 + 0.6) * 0.5, ang, k: size * SIZES[i] }
      }
      r.cx = 0
      r.cy = cy
      r.size = size
      r.stackY = botY - size * 2.6
    }
  }
  if (!ring.current.slots.length) layout()
  useFrame(layout, -1)

  const grp = useRef<THREE.Group>(null)
  const drift = useRef({ x: 0, y: 0 })
  useFrame((st, dt) => {
    const S = s.current!
    const d = Math.min(dt, 0.05)
    const t = still ? 0 : st.clock.elapsedTime
    drift.current.x += (S.py * 0.12 * S.inside - drift.current.x) * (1 - Math.exp(-d * 2.2))
    drift.current.y += (S.px * 0.16 * S.inside - drift.current.y) * (1 - Math.exp(-d * 2.2))
    const g = grp.current!
    g.rotation.x = drift.current.x + Math.sin(t * 0.13) * 0.03
    g.rotation.y = drift.current.y + Math.sin(t * 0.11) * 0.04
    camera.position.x += (S.px * 0.3 * S.inside - camera.position.x) * (1 - Math.exp(-d * 2))
    camera.position.y += (-S.py * 0.16 * S.inside - camera.position.y) * (1 - Math.exp(-d * 2))
    camera.lookAt(0, 0, 0)
  })

  const ray = useMemo(() => new THREE.Raycaster(), [])
  const sph = useMemo(() => new THREE.Sphere(), [])
  const ptr = useMemo(() => new THREE.Vector2(), [])
  const wp = useMemo(() => new THREE.Vector3(), [])
  useFrame(() => {
    const S = s.current!
    if (!S.inside) {
      S.hover = -1
      return
    }
    ptr.set(S.px, -S.py)
    ray.setFromCamera(ptr, camera)
    let best = -1
    let bestDist = Infinity
    grp.current!.children.forEach((child, i) => {
      child.getWorldPosition(wp)
      sph.set(wp, 1.05 * child.scale.x)
      if (ray.ray.intersectsSphere(sph)) {
        const d = wp.distanceTo(ray.ray.origin)
        if (d < bestDist) {
          bestDist = d
          best = i
        }
      }
    })
    S.hover = best
  })

  return (
    <group ref={grp}>
      {PALETTES.map((_, i) => (
        <Disc key={i} i={i} s={s} ring={ring} geo={geo} still={still} />
      ))}
    </group>
  )
}

function StudioLights() {
  const amb = useRef<THREE.AmbientLight>(null)
  const rim = useRef<THREE.DirectionalLight>(null)
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)
  const limeDark = useMemo(() => new THREE.Color('#c6ff00'), [])
  const limeLight = useMemo(() => new THREE.Color('#7fae1a'), [])
  useEffect(
    () =>
      onTheme(() => {
        const until = performance.now() + 1400
        const tick = () => {
          invalidate()
          if (performance.now() < until) requestAnimationFrame(tick)
        }
        tick()
      }),
    [invalidate],
  )
  useFrame(() => {
    const k = themeState.t
    if (amb.current) amb.current.intensity = 0.15 + 0.45 * k
    if (rim.current) {
      rim.current.color.copy(limeDark).lerp(limeLight, k)
      rim.current.intensity = 1.4 - 0.5 * k
    }
    gl.toneMappingExposure = 1.05 - 0.1 * k
  })
  return (
    <>
      <ambientLight ref={amb} intensity={0.15} />
      <directionalLight position={[-4, 5, 6]} intensity={1.2} color="#bff6ff" />
      <directionalLight ref={rim} position={[5, -1, -3]} intensity={1.4} color="#c6ff00" />
    </>
  )
}

export default function SculptureScene({
  s,
  frameloop,
  low,
  onDegrade,
}: {
  s: React.RefObject<CtaState>
  frameloop: 'always' | 'demand' | 'never'
  low: boolean
  onDegrade: () => void
}) {
  return (
    <Canvas
      className="fc__canvas"
      frameloop={frameloop}
      dpr={low ? [1, 1.25] : [1, 1.75]}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      camera={{ position: [0, 0, 10], fov: 32, near: 0.1, far: 40 }}
      style={{ pointerEvents: 'none' }}
    >
      <StudioLights />
      {frameloop === 'always' && <AdaptiveQuality onDegrade={onDegrade} />}
      <Backdrop />
      <DiscField s={s} low={low} />
    </Canvas>
  )
}
