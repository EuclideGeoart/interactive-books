export interface Palette {
  ink: string;
  muted: string;
  grid: string;
  axis: string;
  primary: string;
  x: string;
  y: string;
  derived: string;
  caution: string;
  surface: string;
}

export interface Frame {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  time: number;
  palette: Palette;
  parameters: Readonly<Record<string, number>>;
}

export interface DerivationTerm {
  /** Keep the ID when this term moves, is substituted, or is cancelled. */
  id: string;
  tex: string;
  role?: 'primary' | 'x' | 'y' | 'derived' | 'caution';
  cancel?: boolean;
}

export interface Checkpoint {
  at: number;
  label: string;
  note: string;
  tex?: string;
  terms?: readonly DerivationTerm[];
}

export interface SceneParameter {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  initial: number;
}

export interface Scene {
  duration: number;
  checkpoints: readonly Checkpoint[];
  parameters?: readonly SceneParameter[];
  draw(frame: Frame): void;
}
