import { useRef, useState, type MutableRefObject, type PointerEvent } from 'react';
import type { JoystickState } from './InteractiveMap3D';

interface VirtualJoystickProps {
  visible: boolean;
  joystickRef: MutableRefObject<JoystickState>;
}

const MAX_RADIUS = 40;

export function VirtualJoystick({ visible, joystickRef }: VirtualJoystickProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  if (!visible) return null;

  function updateFromEvent(e: PointerEvent<HTMLDivElement>) {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    setKnob({ x: dx, y: dy });
    joystickRef.current.x = dx / MAX_RADIUS;
    joystickRef.current.y = dy / MAX_RADIUS;
  }

  function handlePointerDown(e: PointerEvent<HTMLDivElement>) {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerIdRef.current = e.pointerId;
    updateFromEvent(e);
  }

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateFromEvent(e);
  }

  function handlePointerEnd(e: PointerEvent<HTMLDivElement>) {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    joystickRef.current.x = 0;
    joystickRef.current.y = 0;
  }

  return (
    <div
      ref={baseRef}
      role="group"
      aria-label="Movement joystick"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      className="pointer-events-auto fixed bottom-6 left-6 z-30 flex h-28 w-28 touch-none items-center justify-center rounded-full border-2 border-[#18211D]/20 bg-[#FAF8F3]/75 shadow-lg"
    >
      <div
        className="h-12 w-12 rounded-full border border-white/60 bg-[#18211D]/80 shadow-md transition-transform duration-75"
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      />
    </div>
  );
}
