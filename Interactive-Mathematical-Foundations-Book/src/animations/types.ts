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

export interface Checkpoint {
  at: number;
  label: string;
  note: string;
  tex?: string;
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
