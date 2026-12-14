import { useCallback, useEffect, useRef, useState } from 'react';
import { AVATAR_URL, CameraMode, HUTS, HutDefinition, HutId } from '../data/huts';

interface HudOverlayProps {
  visitedHuts: Set<HutId>;
  cameraMode: CameraMode;
  nearbyHut: HutDefinition | null;
  activeHut: HutDefinition | null;
  welcomeVisible: boolean;
  playerStateRef: React.MutableRefObject<{ x: number; z: number; yaw: number }>;
  minimapDrawTriggerRef: React.MutableRefObject<(() => void) | null>;
  dpadKeysRef: React.MutableRefObject<Record<string, boolean>>;
  onDismissWelcome: () => void;
  onToggleCamera: () => void;
  onSelectHut: (hut: HutDefinition) => void;
  onEnterNearbyHut: () => void;
}

export function HudOverlay({
  visitedHuts,
  cameraMode,
  nearbyHut,
  activeHut,
  welcomeVisible,
  playerStateRef,
  minimapDrawTriggerRef,
  dpadKeysRef,
  onDismissWelcome,
  onToggleCamera,
  onSelectHut,
  onEnterNearbyHut,
}: HudOverlayProps) {
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const visitedRef = useRef(visitedHuts);
  visitedRef.current = visitedHuts;
  const [avatarError, setAvatarError] = useState(false);

  const drawMinimap = useCallback(() => {
    const canvas = minimapCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = '#F2EDE6';
    ctx.fillRect(0, 0, w, h);

    const scale = 1.45;
    const cx = w / 2;
    const cy = h / 2;

    ctx.strokeStyle = '#DECBAE';
    ctx.lineWidth = 2;
    HUTS.forEach((hut) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + hut.pos.x * scale, cy + hut.pos.z * scale);
      ctx.stroke();
    });

    HUTS.forEach((hut) => {
      const hx = cx + hut.pos.x * scale;
      const hy = cy + hut.pos.z * scale;
      ctx.fillStyle = visitedRef.current.has(hut.id) ? '#47663F' : '#9F3C16';
      ctx.beginPath();
      ctx.arc(hx, hy, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    const { x, z, yaw } = playerStateRef.current;
    const px = cx + x * scale;
    const py = cy + z * scale;

    ctx.strokeStyle = '#162B52';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + Math.sin(yaw) * 7, py + Math.cos(yaw) * 7);
    ctx.stroke();

    ctx.fillStyle = '#162B52';
    ctx.beginPath();
    ctx.arc(px, py, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }, [playerStateRef]);

  useEffect(() => {
    minimapDrawTriggerRef.current = drawMinimap;
    drawMinimap();
    return () => {
      minimapDrawTriggerRef.current = null;
    };
  }, [drawMinimap, minimapDrawTriggerRef]);

  useEffect(() => {
    drawMinimap();
  }, [visitedHuts, drawMinimap]);

  const setDpadKey = (code: string, pressed: boolean) => {
    dpadKeysRef.current[code] = pressed;
  };

  return (
    <>
      {/* Top HUD Bar */}
      <header className="pointer-events-none absolute top-0 left-0 right-0 z-20 flex flex-wrap items-start justify-between gap-gutter-md p-gutter-md md:p-gutter-lg">
        {/* Character Identity Card */}
        <div className="pointer-events-auto flex items-center gap-gutter-sm rounded-md bg-light-surface-container-lowest/95 border border-light-outline-variant p-gutter-sm pr-gutter-md shadow-sm">
          {!avatarError ? (
            <img
              src={AVATAR_URL}
              alt="R Sharath character portrait"
              referrerPolicy="no-referrer"
              onError={() => setAvatarError(true)}
              className="w-12 h-12 rounded-full object-cover border border-light-outline-variant shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center font-headline text-title-md border border-light-outline-variant shrink-0">
              RS
            </div>
          )}
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-gutter-sm">
              <h1 className="font-headline text-title-md text-light-on-surface leading-tight whitespace-nowrap">
                R Sharath
              </h1>
              <span
                role="status"
                className="inline-flex items-center justify-center px-gutter-sm py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm tabular-nums whitespace-nowrap shrink-0"
              >
                {visitedHuts.size}/{HUTS.length} Huts
              </span>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant whitespace-nowrap">
              B.Com BPM · UI/UX &amp; Graphic Design
            </p>
          </div>
        </div>

        {/* Camera Toggle & Minimap */}
        <div className="pointer-events-auto flex items-center gap-gutter-sm">
          <div className="hidden lg:flex items-center gap-gutter-sm rounded-full bg-light-surface-container-lowest/95 border border-light-outline-variant px-gutter-md py-gutter-sm shadow-sm">
            <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
              keyboard
            </span>
            <span className="font-label text-label-sm text-light-on-surface-variant whitespace-nowrap">
              WASD Move · Drag Look · E Enter
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleCamera}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-full bg-light-secondary text-light-on-secondary font-label text-label-lg hover:bg-light-on-secondary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary transition-colors duration-150 cursor-pointer shadow-sm whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              {cameraMode === 'FPP' ? 'person' : 'visibility'}
            </span>
            <span>{cameraMode === 'FPP' ? 'Switch to TPP' : 'Switch to FPP'}</span>
          </button>

          {/* Compact Village Minimap */}
          <div
            className="hidden sm:flex flex-col items-center justify-center w-20 h-20 rounded-md bg-light-surface-container-lowest/95 border border-light-outline-variant p-1.5 shadow-sm"
            aria-label="Village minimap"
          >
            <canvas ref={minimapCanvasRef} width={68} height={68} className="w-full h-full rounded-sm" />
          </div>
        </div>
      </header>

      {/* Center-Top Welcome Toast (dismissible) */}
      {welcomeVisible && (
        <div className="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 z-10 flex justify-center px-gutter-md w-full max-w-xl">
          <div className="pointer-events-auto flex items-center gap-gutter-md rounded-full bg-light-surface-container-lowest/95 border border-light-outline-variant px-gutter-md py-gutter-sm shadow-sm">
            <span className="material-symbols-outlined text-title-lg text-light-primary shrink-0" aria-hidden="true">
              explore
            </span>
            <p className="font-body text-body-sm text-light-on-surface text-pretty">
              Walk Sharath around the village or pick a hut below to explore his CV.
            </p>
            <button
              type="button"
              onClick={onDismissWelcome}
              aria-label="Dismiss welcome hint"
              className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container-high cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Proximity Enter Hut Prompt */}
      {nearbyHut && !activeHut && (
        <div className="pointer-events-none absolute bottom-28 left-1/2 -translate-x-1/2 z-20">
          <button
            type="button"
            onClick={onEnterNearbyHut}
            className="pointer-events-auto inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-150 cursor-pointer shadow-md whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              door_open
            </span>
            <span>Enter {nearbyHut.name} (E)</span>
          </button>
        </div>
      )}

      {/* Mobile / Pointer D-Pad (Bottom-Left) */}
      <div
        className="pointer-events-auto absolute bottom-24 left-gutter-md md:left-gutter-lg z-20 grid grid-cols-3 gap-1 w-28 h-28 md:hidden"
        aria-label="Movement controls"
      >
        <div />
        <button
          type="button"
          aria-label="Move forward"
          onPointerDown={() => setDpadKey('KeyW', true)}
          onPointerUp={() => setDpadKey('KeyW', false)}
          onPointerLeave={() => setDpadKey('KeyW', false)}
          onPointerCancel={() => setDpadKey('KeyW', false)}
          className="rounded bg-light-surface-container-lowest/90 border border-light-outline-variant flex items-center justify-center text-light-on-surface active:bg-light-surface-variant cursor-pointer"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            arrow_upward
          </span>
        </button>
        <div />
        <button
          type="button"
          aria-label="Turn left"
          onPointerDown={() => setDpadKey('KeyA', true)}
          onPointerUp={() => setDpadKey('KeyA', false)}
          onPointerLeave={() => setDpadKey('KeyA', false)}
          onPointerCancel={() => setDpadKey('KeyA', false)}
          className="rounded bg-light-surface-container-lowest/90 border border-light-outline-variant flex items-center justify-center text-light-on-surface active:bg-light-surface-variant cursor-pointer"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            arrow_back
          </span>
        </button>
        <button
          type="button"
          aria-label="Move backward"
          onPointerDown={() => setDpadKey('KeyS', true)}
          onPointerUp={() => setDpadKey('KeyS', false)}
          onPointerLeave={() => setDpadKey('KeyS', false)}
          onPointerCancel={() => setDpadKey('KeyS', false)}
          className="rounded bg-light-surface-container-lowest/90 border border-light-outline-variant flex items-center justify-center text-light-on-surface active:bg-light-surface-variant cursor-pointer"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            arrow_downward
          </span>
        </button>
        <button
          type="button"
          aria-label="Turn right"
          onPointerDown={() => setDpadKey('KeyD', true)}
          onPointerUp={() => setDpadKey('KeyD', false)}
          onPointerLeave={() => setDpadKey('KeyD', false)}
          onPointerCancel={() => setDpadKey('KeyD', false)}
          className="rounded bg-light-surface-container-lowest/90 border border-light-outline-variant flex items-center justify-center text-light-on-surface active:bg-light-surface-variant cursor-pointer"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            arrow_forward
          </span>
        </button>
      </div>

      {/* Bottom Hut Quick-Travel Dock */}
      <nav
        aria-label="Village Huts"
        className="pointer-events-none absolute bottom-0 left-0 right-0 z-20 flex justify-center p-gutter-md"
      >
        <div className="pointer-events-auto flex items-center gap-gutter-sm overflow-x-auto max-w-full rounded-full bg-light-surface-container-lowest/95 border border-light-outline-variant p-1.5 shadow-sm">
          {HUTS.map((hut) => {
            const isVisited = visitedHuts.has(hut.id);
            const isCurrent = activeHut?.id === hut.id;
            return (
              <button
                key={hut.id}
                type="button"
                onClick={() => onSelectHut(hut)}
                className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                  isCurrent
                    ? 'bg-light-primary text-light-on-primary'
                    : isVisited
                    ? 'bg-light-secondary-container text-light-on-secondary-container'
                    : 'bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-variant'
                }`}
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  {isVisited ? 'check_circle' : hut.icon}
                </span>
                <span>
                  {hut.number} {hut.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
