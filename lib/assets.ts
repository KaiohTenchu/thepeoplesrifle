import fs from 'node:fs';
import path from 'node:path';

const PUBLIC = path.join(process.cwd(), 'public');

function exists(rel: string): boolean {
  try {
    return fs.statSync(path.join(PUBLIC, rel)).isFile();
  } catch {
    return false;
  }
}

/** Written by the Blender builder. The 3D stage falls back to a placeholder rifle when absent. */
export const MODEL_PATH = '/models/ar15.glb';
export const HERO_RENDER = '/renders/hero.png';
export const EXPLODED_RENDER = '/renders/exploded.png';
export const BCG_RENDER = '/renders/bcg.png';

export function hasModel(): boolean {
  return exists('models/ar15.glb');
}
export function hasRender(rel: string): boolean {
  return exists(rel.replace(/^\//, ''));
}
