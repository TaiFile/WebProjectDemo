import type { PointerEvent, ReactNode } from 'react';

function follow({ currentTarget, clientX, clientY }: PointerEvent<HTMLElement>) {
  const box = currentTarget.getBoundingClientRect();
  currentTarget.style.setProperty('--x', `${clientX - box.left}px`);
  currentTarget.style.setProperty('--y', `${clientY - box.top}px`);
}

export function Lens({ src, children }: { src: string | null; children: ReactNode }) {
  if (!src) return children;
  return (
    <div className="lens" onPointerEnter={follow} onPointerMove={follow}>
      {children}
      <div className="lens-view" aria-hidden="true">
        <div className="lens-mask">
          <div className="lens-zoom">
            <img src={src} alt="" />
          </div>
        </div>
      </div>
    </div>
  );
}
