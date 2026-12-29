import type { NexoPreferredSide, NexoWorldProjector, ScreenPoint } from './types';

/**
 * NexoAnchorManager — Reusable DOM & 3D Interaction Anchor Registry.
 *
 * Components register actual DOM elements (inventory, search bar, component cards,
 * run button, code editor, serial monitor, etc.) rather than hardcoded screen coords.
 * Computes safe, non-overlapping hover positions respecting viewport margins.
 */
export type NexoSafeCorner = 'top-right' | 'bottom-right' | 'bottom-left' | 'top-left';

export const NEXO_SAFE_CORNERS: NexoSafeCorner[] = [
  'bottom-right',
  'top-right',
  'bottom-left',
  'top-left',
];

export class NexoAnchorManager {
  private anchors = new Map<string, HTMLElement>();
  private worldProjector: NexoWorldProjector | null = null;

  registerAnchor(id: string, element: HTMLElement | null): void {
    if (!element) {
      this.anchors.delete(id);
      return;
    }
    this.anchors.set(id, element);
  }

  unregisterAnchor(id: string): void {
    this.anchors.delete(id);
  }

  registerWorldProjector(projector: NexoWorldProjector | null): void {
    this.worldProjector = projector;
  }

  getAnchorRect(id: string): DOMRect | null {
    const el = this.anchors.get(id);
    if (!el || !el.isConnected) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return null;
    return rect;
  }

  getAnchorCenter(id: string): ScreenPoint | null {
    const rect = this.getAnchorRect(id);
    if (!rect) return null;
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }

  scrollAnchorIntoView(id: string): boolean {
    const el = this.anchors.get(id);
    if (!el || !el.isConnected) return false;
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    return true;
  }

  projectWorldTarget(
    instanceId?: string | null,
    typeId?: string | null,
    terminalId?: string | null
  ): ScreenPoint | null {
    if (!this.worldProjector) return null;
    return this.worldProjector(instanceId, typeId, terminalId);
  }

  /**
   * Computes a safe peripheral anchor coordinate strictly outside the central
   * 3D workbench viewport, left inventory drawer, and right contextual panel.
   */
  getSafeCornerPosition(
    corner: NexoSafeCorner,
    viewportW: number,
    viewportH: number,
    panelOffsets?: { left?: number; right?: number; bottom?: number }
  ): ScreenPoint {
    const leftPad = panelOffsets?.left ?? 0;
    const rightPad = panelOffsets?.right ?? 0;
    const bottomPad = panelOffsets?.bottom ?? 0;

    const leftEdge = Math.min(viewportW - 120, Math.max(64, leftPad + 64));
    const rightEdge = Math.max(120, Math.min(viewportW - 64, viewportW - rightPad - 64));
    const topEdge = Math.max(128, Math.min(156, viewportH * 0.2));
    const bottomEdge = Math.max(210, Math.min(viewportH - 96, viewportH - bottomPad - 92));

    switch (corner) {
      case 'top-left':
        return { x: leftEdge, y: topEdge };
      case 'top-right':
        return { x: rightEdge, y: topEdge };
      case 'bottom-left':
        return { x: leftEdge, y: bottomEdge };
      case 'bottom-right':
      default:
        return { x: rightEdge, y: bottomEdge };
    }
  }

  /**
   * Returns true if a screen coordinate falls inside the central 3D model exclusion box.
   */
  private isInsideCenterExclusion(pt: ScreenPoint, viewportW: number, viewportH: number): boolean {
    return (
      pt.x > viewportW * 0.29 &&
      pt.x < viewportW * 0.72 &&
      pt.y > viewportH * 0.16 &&
      pt.y < viewportH * 0.80
    );
  }

  /**
   * Computes a safe floating hover coordinate beside the target rect so NEXO
   * NEVER obscures the central 3D model, inventory list, code editor, or controls.
   * lookAt stays locked to the exact target so NEXO physically turns & points at it.
   */
  resolveHoverPosition(
    anchorId: string | null,
    explicitTarget: ScreenPoint | null | undefined,
    side: NexoPreferredSide = 'auto',
    viewportW: number,
    viewportH: number,
    preferredCorner?: NexoSafeCorner
  ): { hover: ScreenPoint; lookAt: ScreenPoint } {
    const marginX = 72;
    const marginTop = 114;
    const marginBottom = 118;

    const clamp = (x: number, y: number): ScreenPoint => ({
      x: Math.max(marginX, Math.min(viewportW - marginX, x)),
      y: Math.max(marginTop, Math.min(viewportH - marginBottom, y)),
    });

    const pickSafeCorner = (target: ScreenPoint): ScreenPoint => {
      if (preferredCorner) {
        return this.getSafeCornerPosition(preferredCorner, viewportW, viewportH);
      }
      // Prefer peripheral side opposite the target's horizontal center, keeping clear of center model
      const targetOnRight = target.x >= viewportW * 0.5;
      const targetOnTop = target.y < viewportH * 0.5;
      const corner: NexoSafeCorner = targetOnRight
        ? targetOnTop
          ? 'top-left'
          : 'bottom-left'
        : targetOnTop
          ? 'top-right'
          : 'bottom-right';
      return this.getSafeCornerPosition(corner, viewportW, viewportH);
    };

    if (explicitTarget) {
      return {
        hover: pickSafeCorner(explicitTarget),
        lookAt: explicitTarget,
      };
    }

    if (anchorId) {
      const rect = this.getAnchorRect(anchorId);
      if (rect) {
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const lookAt = { x: cx, y: cy };

        if (preferredCorner) {
          return {
            hover: this.getSafeCornerPosition(preferredCorner, viewportW, viewportH),
            lookAt,
          };
        }

        let chosenSide: Exclude<NexoPreferredSide, 'auto'> = side === 'auto' ? 'right' : side;
        if (side === 'auto') {
          if (rect.left < viewportW * 0.25) chosenSide = 'right';
          else if (rect.right > viewportW * 0.72) chosenSide = 'left';
          else if (rect.top > viewportH * 0.65) chosenSide = 'top';
          else chosenSide = 'right';
        }

        let hx = cx;
        let hy = cy;
        if (chosenSide === 'right') {
          hx = rect.right + 76;
          hy = cy;
        } else if (chosenSide === 'left') {
          hx = rect.left - 76;
          hy = cy;
        } else if (chosenSide === 'top') {
          hx = cx;
          hy = rect.top - 84;
        } else if (chosenSide === 'bottom') {
          hx = cx;
          hy = rect.bottom + 82;
        }

        const candidate = clamp(hx, hy);
        // Never park inside the central 3D model viewport — snap cleanly to nearest safe corner
        if (this.isInsideCenterExclusion(candidate, viewportW, viewportH)) {
          return { hover: pickSafeCorner(lookAt), lookAt };
        }
        return { hover: candidate, lookAt };
      }
    }

    const fallbackCorner = preferredCorner ?? 'bottom-right';
    return {
      hover: this.getSafeCornerPosition(fallbackCorner, viewportW, viewportH),
      lookAt: { x: viewportW * 0.5, y: viewportH * 0.46 },
    };
  }

  /** Computes idle corner for Free Build mode (quiet, non-obstructive) */
  getIdleCorner(
    viewportW: number,
    viewportH: number,
    corner: NexoSafeCorner = 'bottom-right'
  ): { hover: ScreenPoint; lookAt: ScreenPoint } {
    return {
      hover: this.getSafeCornerPosition(corner, viewportW, viewportH),
      lookAt: { x: viewportW * 0.48, y: viewportH * 0.48 },
    };
  }
}
