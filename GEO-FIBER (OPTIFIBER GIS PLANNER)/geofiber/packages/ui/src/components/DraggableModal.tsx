// ════════════════════════════════════════════════════════════════════════════
//  GEO-FIBER ui — Reusable Draggable Modal
//  Absolute-positioned, draggable dialog overlay.
//  Used as the base for RulerModal, PlacemarkModal, IconSelectorModal.
//  Glassmorphism styling — does not conflict with collapsible sidebars.
// ════════════════════════════════════════════════════════════════════════════
import { useRef, useState, useCallback } from 'react';
import type { ReactNode } from 'react';

export interface ModalPosition {
  x: number;
  y: number;
}

export interface DraggableModalProps {
  /** Unique key for this modal instance. */
  id: string;
  /** Modal title shown in the drag header. */
  title: string;
  /** Icon element shown next to the title. */
  icon?: ReactNode;
  /** Initial position (pixels from top-left of viewport). */
  initialPos?: ModalPosition;
  /** Whether the modal is currently visible. */
  open: boolean;
  /** Close handler (also triggered by scrim/backdrop click). */
  onClose: () => void;
  /** Optional footer actions. */
  footer?: ReactNode;
  /** Content body. */
  children: ReactNode;
  /** Additional CSS class for width/height overrides. */
  className?: string;
  /** Modal size variant. */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Prevent closing via scrim click (drag operations). */
  preventClose?: boolean;
}

const MODAL_POSITIONS: Record<string, ModalPosition> = {
  ruler: { x: 280, y: 120 },
  placemark: { x: 560, y: 160 },
  iconSelector: { x: 480, y: 180 },
};

export function DraggableModal({
  id,
  title,
  icon,
  initialPos,
  open,
  onClose,
  footer,
  children,
  className = '',
  size = 'md',
  preventClose = false,
}: DraggableModalProps) {
  const stored = initialPos ?? MODAL_POSITIONS[id] ?? { x: 100, y: 100 };
  const [pos, setPos] = useState<ModalPosition>(stored);
  const [dragging, setDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const headerRef = useRef<HTMLDivElement>(null);

  const sizeClass = {
    sm: 'dm-sm',
    md: 'dm-md',
    lg: 'dm-lg',
    xl: 'dm-xl',
  }[size];

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (e.button !== 0) return; // only left-click
      const rect = headerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const offsetX = e.clientX - rect.left;
      const offsetY = e.clientY - rect.top;
      setDragOffset({ x: offsetX, y: offsetY });
      setDragging(true);
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    },
    [],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!dragging) return;
      const newX = e.clientX - dragOffset.x;
      const newY = e.clientY - dragOffset.y;

      // Clamp to viewport
      const maxX = window.innerWidth - 200;
      const maxY = window.innerHeight - 120;
      const clampedX = Math.max(16, Math.min(newX, maxX));
      const clampedY = Math.max(16, Math.min(newY, maxY));

      setPos({ x: clampedX, y: clampedY });
      MODAL_POSITIONS[id] = { x: clampedX, y: clampedY };
    },
    [dragging, dragOffset, id],
  );

  const onPointerUp = useCallback(
    (e: React.PointerEvent) => {
      setDragging(false);
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    },
    [],
  );

  if (!open) return null;

  return (
    <>
      {/* Scrim */}
      {!preventClose && (
        <div
          className="dm-scrim"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Modal */}
      <div
        className={`draggable-modal ${sizeClass} ${className}`}
        style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
        onClick={preventClose ? undefined : (e) => e.stopPropagation()}
      >
        {/* Drag Header */}
        <div
          ref={headerRef}
          className="dm-header"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          aria-label={`Drag ${title} modal`}
        >
          <div className="dm-header-left">
            {icon && <span className="dm-icon" aria-hidden="true">{icon}</span>}
            <span className="dm-title">{title}</span>
          </div>
          <div className="dm-header-right">
            {footer ? <span className="dm-footer-slot">{footer}</span> : null}
            <button
              className="dm-close"
              onClick={onClose}
              aria-label={`Close ${title} modal`}
              title="Close"
              type="button"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="dm-body">{children}</div>
      </div>
    </>
  );
}
