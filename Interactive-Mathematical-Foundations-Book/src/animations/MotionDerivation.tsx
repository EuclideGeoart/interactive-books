import { useLayoutEffect, useRef } from 'preact/hooks';
import { watchScrollable } from '../platform/overflow';
import { Formula } from '../ui/Formula';
import type { DerivationTerm } from './types';

interface Position {
  x: number;
  y: number;
  tex: string;
  cancelled: boolean;
}

export function MotionDerivation({ terms, reduced }: { terms: readonly DerivationTerm[]; reduced: boolean }) {
  const row = useRef<HTMLDivElement>(null);
  const previous = useRef(new Map<string, Position>());

  useLayoutEffect(() => {
    const equation = row.current!;
    const origin = equation.getBoundingClientRect();
    const elements = Array.from(equation.children) as HTMLElement[];
    const next = new Map(terms.map((term, i) => {
      const rect = elements[i]!.getBoundingClientRect();
      return [term.id, { x: rect.x - origin.x, y: rect.y - origin.y, tex: term.tex, cancelled: !!term.cancel }];
    }));
    const options = { duration: 220, easing: 'ease-out' };
    const animations: Animation[] = [];
    const stopWatching = watchScrollable(equation, 'Derivation, scrollable');

    if (!reduced && previous.current.size) {
      for (const [i, term] of terms.entries()) {
        const element = elements[i]!;
        const before = previous.current.get(term.id);
        const after = next.get(term.id)!;
        const dx = before ? before.x - after.x : 0;
        const dy = before ? before.y - after.y : 5;
        const changed = !before || before.tex !== term.tex;
        if (dx || dy || changed) {
          animations.push(element.animate([
            { transform: `translate(${dx}px, ${dy}px)`, opacity: changed ? 0.45 : 1 },
            { transform: 'none', opacity: 1 },
          ], options));
        }
        if (term.cancel && !before?.cancelled) {
          const strike = element.querySelector('.motion-derivation-strike')!;
          animations.push(strike.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], options));
        }
      }
    }
    previous.current = next;
    return () => {
      stopWatching();
      animations.forEach(animation => animation.cancel());
    };
  }, [terms, reduced]);

  return (
    <div ref={row} class="motion-derivation">
      {terms.map(term => (
        <span key={term.id} data-term={term.id} class={`motion-derivation-term${term.role ? ` role-${term.role}` : ''}`}>
          {term.cancel && <span class="sr-only">Cancelled term </span>}
          <Formula tex={term.tex} />
          {term.cancel && <span class="motion-derivation-strike" aria-hidden="true" />}
        </span>
      ))}
    </div>
  );
}
