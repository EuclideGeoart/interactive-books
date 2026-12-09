import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Palette, Scene } from './types';

const tokens = {
  ink: '--ink', muted: '--ink-3', grid: '--grid-minor', axis: '--axis', primary: '--c-primary-text',
  x: '--c-x-text', y: '--c-y-text', derived: '--c-derived-text', caution: '--c-caution-text', surface: '--sheet',
} satisfies Record<keyof Palette, string>;

interface Props {
  title: string;
  scene: Scene;
  time: number;
  parameters: Readonly<Record<string, number>>;
  onVisibility(visible: boolean): void;
}

export function MotionCanvas({ title, scene, time, parameters, onVisibility }: Props) {
  const target = useRef<HTMLCanvasElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  const paint = useRef<() => void>();
  const [unavailable, setUnavailable] = useState(false);
  const frame = useRef({ time, parameters });

  useLayoutEffect(() => {
    const canvas = target.current!;
    const colorProbe = probe.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setUnavailable(true);
      return;
    }
    let intersecting = false;
    let visible = false;
    let width = 0;
    let height = 0;
    let palette: Palette;

    function redraw() {
      if (!visible || !width || !height || !ctx) return;
      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      try {
        scene.draw({ ctx, width, height, palette, ...frame.current });
      } finally {
        ctx.restore();
      }
    }
    paint.current = redraw;

    function resize() {
      ({ width, height } = canvas.getBoundingClientRect());
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const backingWidth = Math.max(1, Math.round(width * ratio));
      const backingHeight = Math.max(1, Math.round(height * ratio));
      if (canvas.width !== backingWidth) canvas.width = backingWidth;
      if (canvas.height !== backingHeight) canvas.height = backingHeight;
      redraw();
    }

    function readPalette() {
      palette = Object.fromEntries(Object.entries(tokens).map(([role, token]) => {
        colorProbe.style.color = `var(${token})`;
        return [role, getComputedStyle(colorProbe).color];
      })) as unknown as Palette;
      redraw();
    }

    function updateVisibility() {
      visible = intersecting && document.visibilityState === 'visible';
      onVisibility(visible);
      if (visible) resize();
    }

    const intersection = new IntersectionObserver(([entry]) => {
      intersecting = entry?.isIntersecting ?? false;
      updateVisibility();
    });
    const size = new ResizeObserver(resize);
    const theme = new MutationObserver(readPalette);
    const colorScheme = matchMedia('(prefers-color-scheme: dark)');
    readPalette();
    intersection.observe(canvas);
    size.observe(canvas);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    colorScheme.addEventListener('change', readPalette);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', updateVisibility);
    document.fonts.addEventListener('loadingdone', redraw);

    return () => {
      paint.current = undefined;
      intersection.disconnect();
      size.disconnect();
      theme.disconnect();
      colorScheme.removeEventListener('change', readPalette);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', updateVisibility);
      document.fonts.removeEventListener('loadingdone', redraw);
    };
  }, [scene, onVisibility]);

  useLayoutEffect(() => {
    frame.current = { time, parameters };
    paint.current?.();
  }, [time, parameters]);

  return (
    <div class="motion-plot">
      <canvas ref={target} class="motion-canvas" role="img" aria-label={title} />
      <span class="sr-only" aria-hidden="true" ref={probe} />
      {unavailable && <p class="motion-canvas-message" role="status">Canvas is unavailable. Use the timeline checkpoints to read the explanation.</p>}
    </div>
  );
}
