import type { Scene } from './types';

// Public IDs are the module basenames. Vite emits each import as a lazy chunk.
const scenes = import.meta.glob<Scene>('./scenes/*.ts', { import: 'default' });

export function hasScene(id: string) {
  return Object.hasOwn(scenes, `./scenes/${id}.ts`);
}

export function loadScene(id: string): Promise<Scene> {
  const load = scenes[`./scenes/${id}.ts`];
  return load ? load() : Promise.reject(new Error(`Unknown scene: ${id}`));
}
