import * as THREE from 'three';

/**
 * Procedural stand-in that honours the GLB contract in BRIEF.md: one top-level
 * object per part with the exact node names, muzzle at +X, Y up, origin near the
 * magazine well, ~0.9 units long. Used only when public/models/ar15.glb is
 * missing or fails to load, so the explode / highlight / cycle logic still works.
 */
type Shape =
  | { kind: 'box'; size: [number, number, number] }
  | { kind: 'cyl'; r: number; len: number; seg?: number };

interface PartSpec {
  name: string;
  at: [number, number, number];
  shape: Shape;
  mat: 'anodized' | 'parkerized' | 'polymer' | 'fde';
  rotZ?: number;
}

const SPECS: PartSpec[] = [
  { name: 'lower_receiver', at: [-0.02, 0.0, 0], shape: { kind: 'box', size: [0.2, 0.05, 0.03] }, mat: 'anodized' },
  { name: 'upper_receiver', at: [0.0, 0.047, 0], shape: { kind: 'box', size: [0.19, 0.045, 0.032] }, mat: 'anodized' },
  { name: 'rail_optic', at: [0.0, 0.077, 0], shape: { kind: 'box', size: [0.18, 0.012, 0.022] }, mat: 'anodized' },
  { name: 'charging_handle', at: [-0.105, 0.064, 0], shape: { kind: 'box', size: [0.03, 0.01, 0.042] }, mat: 'anodized' },
  { name: 'barrel', at: [0.27, 0.047, 0], shape: { kind: 'cyl', r: 0.0085, len: 0.34 }, mat: 'parkerized' },
  { name: 'handguard', at: [0.185, 0.05, 0], shape: { kind: 'cyl', r: 0.022, len: 0.17, seg: 8 }, mat: 'anodized' },
  { name: 'gas_block', at: [0.29, 0.054, 0], shape: { kind: 'box', size: [0.022, 0.03, 0.026] }, mat: 'parkerized' },
  { name: 'gas_tube', at: [0.19, 0.068, 0], shape: { kind: 'cyl', r: 0.0028, len: 0.2 }, mat: 'parkerized' },
  { name: 'muzzle_device', at: [0.465, 0.047, 0], shape: { kind: 'cyl', r: 0.011, len: 0.055, seg: 6 }, mat: 'parkerized' },
  { name: 'bolt_carrier', at: [-0.025, 0.047, 0], shape: { kind: 'box', size: [0.13, 0.02, 0.02] }, mat: 'parkerized' },
  { name: 'bolt', at: [0.058, 0.047, 0], shape: { kind: 'cyl', r: 0.0075, len: 0.04 }, mat: 'parkerized' },
  { name: 'buffer_tube', at: [-0.22, 0.042, 0], shape: { kind: 'cyl', r: 0.0155, len: 0.24 }, mat: 'anodized' },
  { name: 'buffer', at: [-0.125, 0.042, 0], shape: { kind: 'cyl', r: 0.011, len: 0.05 }, mat: 'parkerized' },
  { name: 'action_spring', at: [-0.24, 0.042, 0], shape: { kind: 'cyl', r: 0.0095, len: 0.18, seg: 10 }, mat: 'parkerized' },
  { name: 'stock', at: [-0.31, 0.02, 0], shape: { kind: 'box', size: [0.22, 0.085, 0.042] }, mat: 'fde' },
  { name: 'pistol_grip', at: [-0.075, -0.065, 0], shape: { kind: 'box', size: [0.034, 0.1, 0.03] }, mat: 'fde', rotZ: 0.38 },
  { name: 'trigger_group', at: [-0.035, -0.032, 0], shape: { kind: 'box', size: [0.03, 0.03, 0.012] }, mat: 'parkerized' },
  { name: 'magazine', at: [0.04, -0.1, 0], shape: { kind: 'box', size: [0.058, 0.16, 0.024] }, mat: 'fde', rotZ: -0.16 },
];

export function makeMaterials() {
  return {
    anodized: new THREE.MeshStandardMaterial({ name: 'anodized', color: '#1b1e20', roughness: 0.55, metalness: 0.55 }),
    parkerized: new THREE.MeshStandardMaterial({ name: 'parkerized', color: '#3a3e41', roughness: 0.62, metalness: 0.75 }),
    polymer: new THREE.MeshStandardMaterial({ name: 'polymer', color: '#141516', roughness: 0.85, metalness: 0 }),
    fde: new THREE.MeshStandardMaterial({ name: 'fde', color: '#b89a6a', roughness: 0.8, metalness: 0 }),
  };
}

export function buildPlaceholderRifle(): THREE.Group {
  const mats = makeMaterials();
  const root = new THREE.Group();
  root.name = 'placeholder_ar15';
  for (const s of SPECS) {
    const node = new THREE.Group();
    node.name = s.name;
    node.position.set(...s.at);
    let geo: THREE.BufferGeometry;
    if (s.shape.kind === 'box') {
      geo = new THREE.BoxGeometry(...s.shape.size);
    } else {
      geo = new THREE.CylinderGeometry(s.shape.r, s.shape.r, s.shape.len, s.shape.seg ?? 24);
      geo.rotateZ(Math.PI / 2); // cylinder axis along X (bore axis)
    }
    if (s.rotZ) geo.rotateZ(s.rotZ);
    const mesh = new THREE.Mesh(geo, mats[s.mat]);
    mesh.name = `${s.name}_mesh`;
    node.add(mesh);
    root.add(node);
  }
  return root;
}
