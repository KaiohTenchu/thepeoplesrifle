'use client';

import { Component, Suspense, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildPlaceholderRifle } from './placeholderRifle';
import { getStoryState, subscribeStory, type StoryState } from './store';
import { CYCLE_STEPS } from '@/lib/infographics';

export const PART_NAMES = [
  'lower_receiver', 'upper_receiver', 'barrel', 'gas_block', 'gas_tube', 'handguard', 'muzzle_device',
  'bolt_carrier', 'bolt', 'charging_handle', 'buffer_tube', 'buffer', 'action_spring', 'stock',
  'pistol_grip', 'trigger_group', 'magazine', 'rail_optic',
] as const;

const UPPER_GROUP = new Set(['upper_receiver', 'barrel', 'gas_block', 'gas_tube', 'handguard', 'muzzle_device', 'bolt_carrier', 'bolt', 'charging_handle', 'rail_optic']);
const CYCLE_MOVERS = ['bolt_carrier', 'bolt', 'buffer'];
const ACCENT = new THREE.Color('#b89a6a');
const BG = '#0d0f10';

/* ----------------------------- chapter poses ----------------------------- */

interface Pose {
  az: number; // camera azimuth (rad), 0 = side view from +Z
  el: number; // camera elevation (rad)
  zoom: number; // multiplier of the fit-to-frame distance
  spin: number; // slow rotation amount, 0 = still
  explode: number; // 0..1 radial explode
  split: number; // 0..1 upper/lower separation (modularity)
  focus: 'center' | 'receiver' | 'gas';
  highlight: string[];
  ghost: string[];
  cycle: boolean;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function poseFor(active: string, p: number, reduced: boolean): Pose {
  const base: Pose = { az: 0.55, el: 0.18, zoom: 1.05, spin: 0.25, explode: 0, split: 0, focus: 'center', highlight: [], ghost: [], cycle: false };
  const prog = reduced ? 0.5 : p;
  switch (active) {
    case 'origins':
      return { ...base, az: -0.45, el: 0.12, zoom: 1.0, spin: 0.3 };
    case 'adoption':
      return { ...base, az: 0.35, el: 0.28, zoom: 1.0, spin: 0.3 };
    case 'anatomy': {
      const e = reduced ? 1 : smooth(0.02, 0.25, prog) * (1 - 0.75 * smooth(0.82, 1, prog));
      return { ...base, az: 0.1, el: 0.24, zoom: 1.22, spin: 0, explode: e };
    }
    case 'cycle':
      return {
        ...base, az: 0.02, el: 0.06, zoom: 0.7, spin: 0, focus: 'receiver', cycle: true,
        highlight: ['bolt_carrier', 'bolt', 'buffer', 'action_spring'],
        ghost: ['upper_receiver', 'lower_receiver', 'buffer_tube', 'stock', 'rail_optic', 'charging_handle', 'handguard'],
      };
    case 'gas':
      return {
        ...base, az: 0.22, el: 0.14, zoom: 0.9, spin: 0, focus: 'gas',
        highlight: ['gas_block', 'gas_tube', 'bolt_carrier'],
        ghost: ['handguard', 'upper_receiver', 'rail_optic'],
      };
    case 'modularity':
      return { ...base, az: -0.3, el: 0.2, zoom: 1.12, spin: 0, split: reduced ? 1 : smooth(0.05, 0.35, prog) * (1 - smooth(0.85, 1, prog)) };
    case 'law':
      return { ...base, az: 0.8, el: 0.35, zoom: 1.1, spin: 0.3 };
    case 'safety':
      return { ...base, az: -0.7, el: 0.12, zoom: 1.0, spin: 0.2, highlight: ['trigger_group', 'muzzle_device'] };
    case 'future':
      return { ...base, az: 0.5, el: 0.2, zoom: 0.98, spin: 0.4, highlight: ['rail_optic', 'muzzle_device'] };
    default:
      return base;
  }
}

/* ------------------------------- rig logic ------------------------------- */

interface PartRuntime {
  name: string;
  node: THREE.Object3D;
  base: THREE.Vector3;
  baseScaleX: number;
  dir: THREE.Vector3; // explode direction (normalised bbox centre - model centre)
  rearX: number; // min X in parent space (for the spring)
  mats: { m: THREE.MeshStandardMaterial; emissive: THREE.Color; opacity: number; transparent: boolean }[];
  hl: number; // current highlight 0..1
  ghost: number; // current opacity multiplier
  pop: number; // current hover pop 0..1
}

function prepare(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  // Per-mesh material clones so highlighting one part never tints another.
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map((m) => m.clone()) : mesh.material.clone();
  });
  const box = new THREE.Box3().setFromObject(root);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const parts: PartRuntime[] = [];
  for (const name of PART_NAMES) {
    const node = root.getObjectByName(name);
    if (!node) continue;
    const pb = new THREE.Box3().setFromObject(node);
    const pc = pb.getCenter(new THREE.Vector3());
    const dir = pc.clone().sub(center);
    if (dir.lengthSq() < 1e-8) dir.set(0, 1, 0);
    dir.normalize();
    const mats: PartRuntime['mats'] = [];
    node.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        const sm = m as THREE.MeshStandardMaterial;
        if (sm && 'emissive' in sm && sm.emissive) {
          mats.push({ m: sm, emissive: sm.emissive.clone(), opacity: sm.opacity, transparent: sm.transparent });
        }
      }
    });
    // parent-space rear X of the node (assumes parts are not rotated, per the contract)
    const parentInv = node.parent ? new THREE.Matrix4().copy(node.parent.matrixWorld).invert() : new THREE.Matrix4();
    const rear = new THREE.Vector3(pb.min.x, pc.y, pc.z).applyMatrix4(parentInv);
    parts.push({
      name, node, base: node.position.clone(), baseScaleX: node.scale.x, dir, rearX: rear.x, mats,
      hl: 0, ghost: 1, pop: 0,
    });
  }
  return { center, size, parts };
}

const damp = (cur: number, target: number, lambda: number, dt: number) => cur + (target - cur) * (1 - Math.exp(-lambda * dt));

function Rig({ root, onReady }: { root: THREE.Object3D; onReady?: () => void }) {
  const { camera, invalidate, size: viewport } = useThree();
  const prep = useMemo(() => prepare(root), [root]);
  const pivot = useRef<THREE.Group>(null);
  const lift = useRef<THREE.Group>(null);
  const L = Math.max(prep.size.x, prep.size.y, prep.size.z) || 0.9;
  const floorY = -prep.size.y / 2 - 0.01 * L;

  const cur = useRef({ az: 0.55, el: 0.18, zoom: 1.05, explode: 0, split: 0, rot: 0, travel: 0, fx: 0, fy: 0, fz: 0, first: true });

  const focusPoints = useMemo(() => {
    const find = (n: string) => prep.parts.find((p) => p.name === n);
    const centerOf = (names: string[]) => {
      const pts = names.map(find).filter(Boolean).map((p) => new THREE.Box3().setFromObject(p!.node).getCenter(new THREE.Vector3()));
      if (!pts.length) return new THREE.Vector3(0, 0, 0);
      return pts.reduce((a, b) => a.add(b), new THREE.Vector3()).divideScalar(pts.length).sub(prep.center);
    };
    return {
      center: new THREE.Vector3(0, 0, 0),
      receiver: centerOf(['bolt_carrier', 'bolt_carrier', 'buffer']),
      gas: centerOf(['gas_block', 'bolt_carrier']),
    };
  }, [prep]);

  // Demand-mode redraws (reduced motion) whenever the story changes.
  useEffect(() => subscribeStory(() => invalidate()), [invalidate]);
  useEffect(() => {
    onReady?.();
  }, [onReady]);

  useFrame((_, rawDt) => {
    const s: StoryState = getStoryState();
    const reduced = s.reducedMotion;
    const dt = Math.min(rawDt, 0.25);
    const pose = poseFor(s.active, s.progress, reduced);
    const snap = reduced || cur.current.first;
    const c = cur.current;
    const d = (v: number, t: number, l = 3.2) => (snap ? t : damp(v, t, l, dt));

    c.az = d(c.az, pose.az);
    c.el = d(c.el, pose.el);
    c.zoom = d(c.zoom, pose.zoom);
    c.explode = d(c.explode, pose.explode, 4);
    c.split = d(c.split, pose.split, 4);

    // Slow rotation: drift while the chapter allows it, otherwise ease back to the nearest full turn.
    if (!reduced && pose.spin > 0) c.rot += dt * 0.18 * pose.spin;
    else c.rot = reduced ? 0 : damp(c.rot, Math.round(c.rot / (Math.PI * 2)) * Math.PI * 2, 2.5, dt);
    const scrollTurn = reduced ? 0 : (s.progress - 0.5) * pose.spin * 1.2;
    if (pivot.current) pivot.current.rotation.y = c.rot + scrollTurn;
    if (lift.current) lift.current.position.y = (c.explode * 0.12 + c.split * 0.06) * L;

    // Cycle of operations: carrier, bolt and buffer travel rearward (-X) in step with the wheel.
    const travelTarget = pose.cycle ? CYCLE_STEPS[s.cycleStep % CYCLE_STEPS.length].travel : 0;
    c.travel = d(c.travel, travelTarget, 7);
    const travelDist = c.travel * 0.1 * L;

    const focusSet = new Set(s.focusNodes);
    const hlSet = new Set(pose.highlight);
    const ghostSet = new Set(pose.ghost);
    for (const part of prep.parts) {
      const focused = focusSet.has(part.name);
      part.pop = d(part.pop, focused ? 1 : 0, 6);
      part.hl = d(part.hl, focused ? 1 : hlSet.has(part.name) ? 0.55 : 0, 6);
      part.ghost = d(part.ghost, ghostSet.has(part.name) && !focused ? 0.16 : 1, 5);

      // Explode mostly perpendicular to the bore so the exploded rifle stays inside the frame.
      const amt = (c.explode * 0.16 + part.pop * 0.07) * L;
      const off = new THREE.Vector3(part.dir.x * 0.35, part.dir.y, part.dir.z).multiplyScalar(amt);
      if (c.explode > 0) off.z += (part.dir.y >= 0 ? -1 : 1) * c.explode * 0.04 * L;
      if (c.split > 0) off.y += (UPPER_GROUP.has(part.name) ? 1 : -1) * c.split * 0.07 * L;
      part.node.position.copy(part.base).add(off);

      if (CYCLE_MOVERS.includes(part.name)) part.node.position.x -= travelDist;
      if (part.name === 'action_spring') {
        // compress against its rear end, which stays fixed in the buffer tube
        const len = Math.max(1e-4, (part.base.x - part.rearX) * 2);
        const sx = Math.max(0.35, (len - travelDist) / len);
        part.node.scale.x = part.baseScaleX * sx;
        part.node.position.x += (part.rearX - part.base.x) * (1 - sx);
      }

      for (const mm of part.mats) {
        mm.m.emissive.copy(mm.emissive).lerp(ACCENT, part.hl * 0.55);
        const wantTransparent = mm.transparent || part.ghost < 0.995;
        if (mm.m.transparent !== wantTransparent) {
          mm.m.transparent = wantTransparent;
          mm.m.needsUpdate = true;
        }
        mm.m.depthWrite = part.ghost >= 0.995;
        mm.m.opacity = mm.opacity * part.ghost;
      }
    }

    // Camera: fit the rifle to the viewport for any aspect, then apply the chapter pose.
    const cam = camera as THREE.PerspectiveCamera;
    const vfov = THREE.MathUtils.degToRad(cam.fov);
    const aspect = viewport.width / Math.max(1, viewport.height);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
    const fit = Math.max((L * 0.55) / Math.tan(hfov / 2), (prep.size.y * 0.8) / Math.tan(vfov / 2));
    const dist = fit * c.zoom;
    const fp = focusPoints[pose.focus].clone();
    if (pivot.current) fp.applyAxisAngle(new THREE.Vector3(0, 1, 0), pivot.current.rotation.y);
    fp.y += lift.current ? lift.current.position.y : 0;
    c.fx = d(c.fx, fp.x);
    c.fy = d(c.fy, fp.y);
    c.fz = d(c.fz, fp.z);
    cam.position.set(
      c.fx + dist * Math.cos(c.el) * Math.sin(c.az),
      c.fy + dist * Math.sin(c.el),
      c.fz + dist * Math.cos(c.el) * Math.cos(c.az),
    );
    cam.near = Math.max(0.001, dist / 100);
    cam.far = dist * 20;
    cam.lookAt(c.fx, c.fy, c.fz);
    cam.updateProjectionMatrix();
    c.first = false;
  });

  return (
    <>
      <group ref={pivot}>
        <group ref={lift}>
          <group position={[-prep.center.x, -prep.center.y, -prep.center.z]}>
            <primitive object={root} />
          </group>
        </group>
      </group>
      <ContactShadows position={[0, floorY, 0]} scale={L * 1.6} blur={2.6} far={L * 0.6} opacity={0.65} resolution={512} color="#000000" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, floorY - 0.001, 0]} receiveShadow={false}>
        <planeGeometry args={[L * 40, L * 40]} />
        <meshStandardMaterial color="#16191b" roughness={0.95} metalness={0} />
      </mesh>
      <fog attach="fog" args={[BG, L * 1.6, L * 6]} />
    </>
  );
}

/* ------------------------------ model sources ----------------------------- */

function GlbModel({ url, onReady }: { url: string; onReady?: () => void }) {
  const gltf = useLoader(GLTFLoader, url);
  // Clone so the cached scene stays pristine across remounts (StrictMode / navigation).
  const root = useMemo(() => gltf.scene.clone(true), [gltf]);
  return <Rig root={root} onReady={onReady} />;
}

function PlaceholderModel({ onReady }: { onReady?: () => void }) {
  const root = useMemo(() => buildPlaceholderRifle(), []);
  return <Rig root={root} onReady={onReady} />;
}

class ModelBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err: unknown) {
    if (process.env.NODE_ENV !== 'production') console.warn('[ar15] GLB failed, using placeholder', err);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function Environment() {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.28;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

export default function Scene3D({ modelUrl, onReady }: { modelUrl: string | null; onReady?: () => void }) {
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const placeholder = <PlaceholderModel onReady={onReady} />;
  return (
    <Canvas
      className="stage-canvas"
      dpr={[1, 1.75]}
      frameloop={reduced ? 'demand' : 'always'}
      camera={{ fov: 30, near: 0.01, far: 50, position: [0.5, 0.2, 1.6] }}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      aria-hidden="true"
    >
      <color attach="background" args={[BG]} />
      <hemisphereLight args={['#c9d1d6', '#0d0f10', 0.35]} />
      {/* single key light, upper left */}
      <directionalLight position={[-2.5, 3.5, 2]} intensity={2.4} color="#f3efe6" />
      <directionalLight position={[2.5, 1.2, -2.5]} intensity={0.5} color="#8a9399" />
      <Environment />
      {modelUrl ? (
        <ModelBoundary fallback={placeholder}>
          <Suspense fallback={null}>
            <GlbModel url={modelUrl} onReady={onReady} />
          </Suspense>
        </ModelBoundary>
      ) : (
        placeholder
      )}
    </Canvas>
  );
}
