import React, { useRef } from 'react';

interface PanTiltPadProps {
  pan: number; // -1..1
  tilt: number; // -1..1
  onChange: (pan: number, tilt: number) => void;
  onCenter: () => void;
}

export const PanTiltPad: React.FC<PanTiltPadProps> = ({
  pan,
  tilt,
  onChange,
  onCenter,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const updateFromEvent = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = 1 - ((clientY - rect.top) / rect.height) * 2;
    onChange(
      Math.max(-1, Math.min(1, Number(nx.toFixed(3)))),
      Math.max(-1, Math.min(1, Number(ny.toFixed(3))))
    );
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromEvent(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateFromEvent(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if not captured
    }
  };

  const leftPct = (pan * 0.5 + 0.5) * 100;
  const topPct = (1 - (tilt * 0.5 + 0.5)) * 100;

  return (
    <div className="flex flex-col gap-1 shrink-0">
      <div className="flex items-center justify-between text-[11px] text-slate-400">
        <span>Pan / Tilt</span>
        <button
          type="button"
          onClick={onCenter}
          className="text-slate-300 hover:text-amber-400 transition-colors cursor-pointer"
        >
          Center
        </button>
      </div>
      <div
        ref={padRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onDoubleClick={onCenter}
        role="slider"
        aria-label="Pan and tilt XY trackpad"
        aria-valuemin={-1}
        aria-valuemax={1}
        aria-valuenow={pan}
        tabIndex={0}
        className="relative w-28 h-[76px] rounded bg-[#05070c] border border-white/15 cursor-crosshair select-none touch-none overflow-hidden"
      >
        {/* Crosshair grid lines */}
        <div className="absolute inset-x-0 top-1/2 h-px bg-white/10 pointer-events-none" />
        <div className="absolute inset-y-0 left-1/2 w-px bg-white/10 pointer-events-none" />
        <div className="absolute inset-x-0 top-1/4 h-px bg-white/5 pointer-events-none" />
        <div className="absolute inset-x-0 top-3/4 h-px bg-white/5 pointer-events-none" />
        <div className="absolute inset-y-0 left-1/4 w-px bg-white/5 pointer-events-none" />
        <div className="absolute inset-y-0 left-3/4 w-px bg-white/5 pointer-events-none" />

        {/* Live crosshair reticle */}
        <div
          style={{ left: `${leftPct}%`, top: `${topPct}%` }}
          className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 border-amber-400 bg-amber-400/25 pointer-events-none"
        />
      </div>
      <div className="flex justify-between font-mono-num text-[10px] text-slate-400">
        <span>X {Math.round(pan * 100)}</span>
        <span>Y {Math.round(tilt * 100)}</span>
      </div>
    </div>
  );
};
