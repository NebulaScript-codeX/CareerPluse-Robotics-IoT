import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BookOpen,
  ChevronLeft,
  Eye,
  HelpCircle,
  Minimize2,
  MoveUpRight,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { BeginnerConcept } from './beginnerGlossary';
import { NEXO_SAFE_CORNERS, type NexoAnchorManager, type NexoSafeCorner } from './NexoAnchorManager';
import { createNexoCharacter } from './NexoCharacter';
import { NexoGestureController } from './NexoGestureController';
import { NexoMovementController } from './NexoMovementController';
import type { NexoCommand, NexoFlightWaypoint, NexoPointerGuide } from './types';

function renderRichSpeech(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, idx) =>
    p.startsWith('**') && p.endsWith('**') ? (
      <strong key={idx} className="font-semibold text-[#141414]">
        {p.slice(2, -2)}
      </strong>
    ) : (
      <span key={idx}>{p}</span>
    )
  );
}

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

interface NexoOverlayProps {
  enabled: boolean;
  anchors: NexoAnchorManager;
  command: NexoCommand | null;
  guidanceMode: 'guided' | 'free';
  muted: boolean;
  onToggleMute: () => void;
  onRobotClick: () => void;
  onDismissSpeech?: () => void;
  /** Optional label for the current guided step progress */
  stepBadge?: string;
  /** Optional animated multi-stop flight sequence (e.g., start pin -> end pin) */
  waypoints?: NexoFlightWaypoint[] | null;
  /** Optional SVG pointer arrow or dashed terminal connection guide */
  pointerGuide?: NexoPointerGuide | null;
  /** Optional rich instructor panel rendered smoothly beside NEXO */
  panelContent?: React.ReactNode;
  /** When true, hides NEXO interactive bubble & hit-target so modals always receive clicks */
  modalOpen?: boolean;
  /** Optional guidance controls for Practical Lab & Mini Project speech bubble */
  paused?: boolean;
  canSkip?: boolean;
  canGoPrev?: boolean;
  defaultMinimized?: boolean;
  panelOffsets?: { left?: number; right?: number; bottom?: number };
  beginnerConcepts?: BeginnerConcept[];
  onRepeat?: () => void;
  onShowMe?: () => void;
  onTogglePause?: () => void;
  onPrevStep?: () => void;
  onSkipStep?: () => void;
  onRestart?: () => void;
  onSwitchFreeBuild?: () => void;
}

const ROBOT_PIXEL_SCALE = 44; // Crisp compact peripheral floating instructor

export function NexoOverlay({
  enabled,
  anchors,
  command,
  guidanceMode,
  muted,
  onToggleMute,
  onRobotClick,
  onDismissSpeech,
  stepBadge,
  waypoints,
  pointerGuide,
  panelContent,
  modalOpen = false,
  paused = false,
  canSkip = false,
  canGoPrev = false,
  defaultMinimized = false,
  panelOffsets,
  beginnerConcepts = [],
  onRepeat,
  onShowMe,
  onTogglePause,
  onPrevStep,
  onSkipStep,
  onRestart,
  onSwitchFreeBuild,
}: NexoOverlayProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const hitRef = useRef<HTMLButtonElement | null>(null);
  const leaderPathRef = useRef<SVGPathElement | null>(null);
  const leaderDotRef = useRef<SVGCircleElement | null>(null);

  const [speechText, setSpeechText] = useState<string | null>(null);
  const [speechVisible, setSpeechVisible] = useState(false);
  const [safeCorner, setSafeCorner] = useState<NexoSafeCorner>('bottom-right');
  const [minimized, setMinimized] = useState(defaultMinimized);
  const [showConcepts, setShowConcepts] = useState(false);
  const reducedMotionPref = typeof window !== 'undefined' && (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);

  const commandRef = useRef<NexoCommand | null>(command);
  const anchorsRef = useRef(anchors);
  const modeRef = useRef(guidanceMode);
  const enabledRef = useRef(enabled);
  const speechVisibleRef = useRef(speechVisible);
  const hasPanelRef = useRef(Boolean(panelContent));
  const cornerRef = useRef<NexoSafeCorner>(safeCorner);
  const minimizedRef = useRef(minimized);
  const modalOpenRef = useRef(modalOpen);
  const offsetsRef = useRef(panelOffsets);

  commandRef.current = command;
  anchorsRef.current = anchors;
  modeRef.current = guidanceMode;
  enabledRef.current = enabled;
  speechVisibleRef.current = !minimized && !modalOpen && (speechVisible || Boolean(panelContent));
  hasPanelRef.current = Boolean(panelContent);
  cornerRef.current = safeCorner;
  minimizedRef.current = minimized;
  modalOpenRef.current = modalOpen;
  offsetsRef.current = panelOffsets;

  const movementRef = useRef(new NexoMovementController());
  const gestureRef = useRef(new NexoGestureController());
  const activeGestureRef = useRef<NexoCommand['gesture']>('welcome');
  const activeMoodRef = useRef<NexoCommand['mood']>('neutral');
  const lastCmdIdRef = useRef<number>(-1);

  const cycleSafeCorner = () => {
    const idx = NEXO_SAFE_CORNERS.indexOf(safeCorner);
    const next = NEXO_SAFE_CORNERS[(idx + 1) % NEXO_SAFE_CORNERS.length];
    setSafeCorner(next);
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const pos = anchors.getSafeCornerPosition(next, vw, vh, offsetsRef.current);
    movementRef.current.flyTo(pos, movementRef.current.lookTarget, reducedMotion);
  };

  // Smoothly glide NEXO away whenever open side drawers or bottom dock resize the workspace
  useEffect(() => {
    if (!enabled) return;
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const pos = anchors.getSafeCornerPosition(cornerRef.current, vw, vh, panelOffsets);
    movementRef.current.flyTo(pos, movementRef.current.lookTarget, reducedMotion);
  }, [enabled, anchors, panelOffsets?.left, panelOffsets?.right, panelOffsets?.bottom]);

  // Sync incoming commands into flight controller + speech bubble (ALWAYS peripheral safe zone)
  useEffect(() => {
    if (!enabled) return;
    if (!command || command.id === lastCmdIdRef.current) return;
    lastCmdIdRef.current = command.id;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;

    let targetHover = anchors.getSafeCornerPosition(cornerRef.current, vw, vh, offsetsRef.current);
    let lookAt = { x: vw * 0.48, y: vh * 0.48 };

    if (command.anchorId || command.screenTarget) {
      const resolved = anchors.resolveHoverPosition(
        command.anchorId,
        command.screenTarget,
        command.side ?? 'auto',
        vw,
        vh,
        cornerRef.current
      );
      targetHover = anchors.getSafeCornerPosition(cornerRef.current, vw, vh, offsetsRef.current);
      lookAt = resolved.lookAt;
    } else if (guidanceMode === 'free') {
      const idle = anchors.getIdleCorner(vw, vh, cornerRef.current);
      targetHover = anchors.getSafeCornerPosition(cornerRef.current, vw, vh, offsetsRef.current);
      lookAt = idle.lookAt;
    }

    activeGestureRef.current = command.gesture;
    activeMoodRef.current = command.mood;
    movementRef.current.flyTo(targetHover, lookAt, reducedMotion);

    if (command.speech && command.speech.trim()) {
      setSpeechText(command.speech);
      setSpeechVisible(true);
    } else {
      setSpeechVisible(false);
    }

    if (command.autoDismissMs && command.speech && !hasPanelRef.current) {
      const timer = window.setTimeout(() => {
        setSpeechVisible(false);
        onDismissSpeech?.();
      }, command.autoDismissMs);
      return () => window.clearTimeout(timer);
    }
  }, [command, enabled, anchors, guidanceMode, onDismissSpeech]);

  // Execute smooth multi-stop waypoint lookAt sequence while staying in the safe peripheral zone
  useEffect(() => {
    if (!enabled || !waypoints || waypoints.length === 0) return;
    let cancelled = false;
    const timers: number[] = [];
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let delay = 0;

    for (const wp of waypoints) {
      const t = window.setTimeout(() => {
        if (cancelled) return;
        const vw = window.innerWidth || 1280;
        const vh = window.innerHeight || 720;
        const resolved = anchors.resolveHoverPosition(
          wp.anchorId,
          wp.screenTarget,
          wp.side ?? 'auto',
          vw,
          vh,
          cornerRef.current
        );
        activeGestureRef.current = wp.gesture;
        activeMoodRef.current = wp.mood;
        movementRef.current.flyTo(resolved.hover, resolved.lookAt, reducedMotion);
      }, delay);
      timers.push(t);
      delay += wp.dwellMs;
    }

    return () => {
      cancelled = true;
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [enabled, waypoints, anchors]);

  // Mount isolated transparent full-viewport WebGL canvas whenever enabled
  useEffect(() => {
    if (!enabled) return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));

    let vw = window.innerWidth || 1280;
    let vh = window.innerHeight || 720;
    renderer.setSize(vw, vh);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xf0f6ff, 0xd8dce4, 0.95);
    const key = new THREE.DirectionalLight(0xfff7ea, 1.85);
    key.position.set(160, 220, 280);
    const cyanRim = new THREE.DirectionalLight(0x45d6ff, 0.85);
    cyanRim.position.set(-220, 90, -140);
    scene.add(hemi, key, cyanRim);

    const camera = new THREE.OrthographicCamera(-vw / 2, vw / 2, vh / 2, -vh / 2, -500, 500);
    camera.position.z = 220;

    const rig = createNexoCharacter();
    rig.root.scale.setScalar(ROBOT_PIXEL_SCALE);
    scene.add(rig.root);

    // Initialize in non-obstructive peripheral corner
    const startPos = anchorsRef.current.getSafeCornerPosition(cornerRef.current, vw, vh, offsetsRef.current);
    movementRef.current.snapTo(startPos, { x: vw * 0.48, y: vh * 0.48 });

    const onResize = () => {
      vw = window.innerWidth || 1280;
      vh = window.innerHeight || 720;
      renderer.setSize(vw, vh);
      camera.left = -vw / 2;
      camera.right = vw / 2;
      camera.top = vh / 2;
      camera.bottom = -vh / 2;
      camera.updateProjectionMatrix();
      const safe = anchorsRef.current.getSafeCornerPosition(cornerRef.current, vw, vh, offsetsRef.current);
      movementRef.current.flyTo(safe, movementRef.current.lookTarget, true);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

      rig.root.visible = enabledRef.current && !modalOpenRef.current;

      if (enabledRef.current && !modalOpenRef.current) {
        const mv = movementRef.current;
        mv.update(dt, elapsed, reducedMotion);

        rig.root.position.set(mv.currentPos.x - vw / 2, vh / 2 - mv.currentPos.y, 0);

        gestureRef.current.update(
          rig,
          dt,
          elapsed,
          activeGestureRef.current,
          activeMoodRef.current,
          mv.currentPos,
          mv.lookTarget,
          mv.bankAngle,
          mv.pitchAngle,
          reducedMotion
        );

        const hitEl = hitRef.current;
        if (hitEl) {
          const hx = Math.max(8, Math.min(vw - 84, mv.currentPos.x - 38));
          const hy = Math.max(56, Math.min(vh - 100, mv.currentPos.y - 46));
          hitEl.style.transform = `translate3d(${hx.toFixed(1)}px, ${hy.toFixed(1)}px, 0)`;
        }

        // Update dynamic curved SVG leader line from NEXO safe zone to lookAt target when active
        const lp = leaderPathRef.current;
        const ld = leaderDotRef.current;
        if (lp && ld) {
          const dx = mv.lookTarget.x - mv.currentPos.x;
          const dy = mv.lookTarget.y - mv.currentPos.y;
          const dist = Math.hypot(dx, dy);
          if (speechVisibleRef.current && dist > 110 && dist < vw * 0.95) {
            const mx = (mv.currentPos.x + mv.lookTarget.x) * 0.5;
            const my = (mv.currentPos.y + mv.lookTarget.y) * 0.5 - Math.min(56, dist * 0.14);
            lp.setAttribute('d', `M ${mv.currentPos.x.toFixed(1)} ${mv.currentPos.y.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${mv.lookTarget.x.toFixed(1)} ${mv.lookTarget.y.toFixed(1)}`);
            lp.style.opacity = '0.42';
            ld.setAttribute('cx', mv.lookTarget.x.toFixed(1));
            ld.setAttribute('cy', mv.lookTarget.y.toFixed(1));
            ld.style.opacity = '0.7';
          } else {
            lp.style.opacity = '0';
            ld.style.opacity = '0';
          }
        }

        // Pin speech bubble / instructor panel cleanly along the outer edge of the safe corner
        const bubbleEl = bubbleRef.current;
        if (bubbleEl && speechVisibleRef.current) {
          const bw = bubbleEl.offsetWidth || 280;
          const bh = bubbleEl.offsetHeight || 110;
          const isLeft = cornerRef.current === 'top-left' || cornerRef.current === 'bottom-left';
          const isTop = cornerRef.current === 'top-left' || cornerRef.current === 'top-right';
          const bottomMargin = Math.max(52, (offsetsRef.current?.bottom ?? 44) + 12);
          const topMargin = 104;
          let bx = isLeft ? mv.currentPos.x + 54 : mv.currentPos.x - bw - 54;
          let by = isTop ? mv.currentPos.y - 30 : mv.currentPos.y - bh + 28;
          // Final clamp keeping strictly clear of screen edges, top nav + toolbar, and bottom dock
          bx = Math.max(12, Math.min(vw - bw - 12, bx));
          by = Math.max(topMargin, Math.min(vh - bh - bottomMargin, by));
          bubbleEl.style.transform = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0)`;
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      rig.dispose();
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [enabled]);

  if (!enabled) return null;

  const guideColor =
    pointerGuide?.tone === 'error'
      ? '#B42318'
      : pointerGuide?.tone === 'success'
        ? '#1D6E48'
        : '#1EC8FF';

  return (
    <div className="pointer-events-none fixed inset-0 z-[25] overflow-hidden">
      {/* Subtle SVG Curved Leader Line (from Safe Corner to Active Target) + Terminal Arc */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full">
        <defs>
          <marker id="nexo-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill={guideColor} />
          </marker>
        </defs>
        <path
          ref={leaderPathRef}
          fill="none"
          stroke={guideColor}
          strokeWidth="1.5"
          strokeDasharray="4 4"
          style={{ opacity: 0, transition: 'opacity 0.2s ease' }}
        />
        <circle
          ref={leaderDotRef}
          r="5"
          fill={guideColor}
          style={{ opacity: 0, transition: 'opacity 0.2s ease' }}
        />
        {pointerGuide && pointerGuide.from && pointerGuide.to && (
          <>
            <path
              d={`M ${pointerGuide.from.x} ${pointerGuide.from.y} Q ${(pointerGuide.from.x + pointerGuide.to.x) / 2} ${Math.min(pointerGuide.from.y, pointerGuide.to.y) - 68} ${pointerGuide.to.x} ${pointerGuide.to.y}`}
              fill="none"
              stroke={guideColor}
              strokeWidth="2.5"
              strokeDasharray="7 5"
              markerEnd="url(#nexo-arrow)"
            >
              {!reducedMotionPref && (
                <animate attributeName="stroke-dashoffset" from="24" to="0" dur="1.1s" repeatCount="indefinite" />
              )}
            </path>
            <circle cx={pointerGuide.from.x} cy={pointerGuide.from.y} r="9" fill={guideColor} fillOpacity="0.22" stroke={guideColor} strokeWidth="2" />
            <circle cx={pointerGuide.to.x} cy={pointerGuide.to.y} r="9" fill={guideColor} fillOpacity="0.22" stroke={guideColor} strokeWidth="2" />
            {!reducedMotionPref && (
              <>
                <circle cx={pointerGuide.from.x} cy={pointerGuide.from.y} r="9" fill="none" stroke={guideColor} strokeWidth="1.5" opacity="0.7">
                  <animate attributeName="r" from="9" to="22" dur="1.4s" repeatCount="indefinite" />
                  <animate attributeName="opacity" from="0.8" to="0" dur="1.4s" repeatCount="indefinite" />
                </circle>
                <circle cx={pointerGuide.to.x} cy={pointerGuide.to.y} r="9" fill="none" stroke={guideColor} strokeWidth="1.5" opacity="0.7">
                  <animate attributeName="r" from="9" to="22" dur="1.4s" begin="0.35s" repeatCount="indefinite" />
                  <animate attributeName="opacity" from="0.8" to="0" dur="1.4s" begin="0.35s" repeatCount="indefinite" />
                </circle>
              </>
            )}
          </>
        )}
        {pointerGuide && pointerGuide.target && !pointerGuide.from && (
          <g>
            <circle cx={pointerGuide.target.x} cy={pointerGuide.target.y} r="14" fill={guideColor} fillOpacity="0.16" stroke={guideColor} strokeWidth="2" strokeDasharray="4 3" />
            {!reducedMotionPref && (
              <circle cx={pointerGuide.target.x} cy={pointerGuide.target.y} r="14" fill="none" stroke={guideColor} strokeWidth="2">
                <animate attributeName="r" from="14" to="30" dur="1.35s" repeatCount="indefinite" />
                <animate attributeName="opacity" from="0.8" to="0" dur="1.35s" repeatCount="indefinite" />
              </circle>
            )}
            <circle cx={pointerGuide.target.x} cy={pointerGuide.target.y} r="4.5" fill={guideColor} />
          </g>
        )}
      </svg>

      {/* Transparent 3D WebGL Floating NEXO Layer */}
      <div ref={mountRef} className="pointer-events-none absolute inset-0 h-full w-full" />

      {/* Direct Click Target Following NEXO — clicking expands guidance when minimized */}
      {!modalOpen && (
        <button
          ref={hitRef}
          type="button"
          onClick={() => {
            if (minimized) {
              setMinimized(false);
              if (!speechVisible && speechText) setSpeechVisible(true);
              else onRobotClick();
            } else {
              onRobotClick();
            }
          }}
          aria-label={minimized ? 'Expand NEXO guidance' : 'Ask NEXO instructor for guidance'}
          title={minimized ? 'Click NEXO to expand guidance' : guidanceMode === 'free' ? 'Click to ask NEXO for help' : 'Click to replay NEXO guidance'}
          style={{ transform: 'translate3d(-9999px, -9999px, 0)' }}
          className="pointer-events-auto absolute left-0 top-0 h-[92px] w-[76px] cursor-pointer rounded-full bg-transparent focus-visible:outline-2 focus-visible:outline-[#1EC8FF]"
        />
      )}

      {/* Rich Instructor Panel OR Crisp Speech Bubble — anchored cleanly outside center viewport */}
      {!minimized && !modalOpen && (panelContent || (speechVisible && speechText)) && (
        <div
          ref={bubbleRef}
          style={{ transform: 'translate3d(-9999px, -9999px, 0)' }}
          className="pointer-events-auto absolute left-0 top-0"
        >
          {/* Compact utility strip for corner repositioning & minimize */}
          <div className="mb-1 flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={cycleSafeCorner}
              title="Move NEXO to another corner"
              aria-label="Move NEXO to another corner"
              className="inline-flex items-center gap-1 border border-[#DCDCD6] bg-white px-1.5 py-0.5 text-[9.5px] font-medium text-[#5C5C58] shadow-xs hover:border-[#141414] hover:text-[#141414]"
            >
              <MoveUpRight className="h-2.5 w-2.5" />
              Move
            </button>
            <button
              type="button"
              onClick={() => setMinimized(true)}
              title="Minimize NEXO"
              aria-label="Minimize NEXO"
              className="inline-flex items-center gap-1 border border-[#DCDCD6] bg-white px-1.5 py-0.5 text-[9.5px] font-medium text-[#5C5C58] shadow-xs hover:border-[#141414] hover:text-[#141414]"
            >
              <Minimize2 className="h-2.5 w-2.5" />
              Hide
            </button>
          </div>
          {panelContent ? (
            panelContent
          ) : (
            <div className="w-[292px] border border-[#141414] bg-white px-3.5 py-2.5 shadow-lg transition-opacity duration-200 cp-panel-enter">
              <div className="flex items-center justify-between gap-2 pb-1">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.04em] text-[#5C5C58]">
                  <span className="text-[#141414]">NEXO</span>
                  {stepBadge && <span className="font-mono text-[#5C5C58]">· {stepBadge}</span>}
                </div>
                <div className="flex items-center gap-1">
                  {beginnerConcepts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowConcepts((v) => !v)}
                      title="Beginner guide: explain key terms"
                      aria-label="Toggle beginner definitions"
                      className={`inline-flex items-center gap-0.5 border px-1 py-0.5 text-[9px] font-medium ${
                        showConcepts
                          ? 'border-[#C7A42E] bg-[#FBF4D8] text-[#141414]'
                          : 'border-[#DCDCD6] bg-[#FAFAF8] text-[#5C5C58] hover:text-[#141414]'
                      }`}
                    >
                      <BookOpen className="h-2.5 w-2.5" />
                      Basics
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onToggleMute}
                    aria-label={muted ? 'Unmute NEXO' : 'Mute NEXO'}
                    className="p-0.5 text-[#8E8E88] hover:text-[#141414]"
                  >
                    {muted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSpeechVisible(false);
                      onDismissSpeech?.();
                    }}
                    aria-label="Hide speech bubble"
                    className="p-0.5 text-[#8E8E88] hover:text-[#141414]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              </div>
              <p className="text-[12px] leading-relaxed text-[#3F3F3B]">{speechText ? renderRichSpeech(speechText) : null}</p>
              {showConcepts && beginnerConcepts.length > 0 && (
                <div className="mt-2 space-y-1.5 border border-[#E6DEC0] bg-[#FCF9EC] px-2.5 py-1.5 text-[10.5px] leading-snug text-[#3F3F3B]">
                  {beginnerConcepts.map((c) => (
                    <div key={c.id}>
                      <div className="font-semibold text-[#141414]">{c.term}</div>
                      <p>{c.shortDef}</p>
                      <p className="mt-0.5 text-[9.5px] text-[#6B5A18]">Tip: {c.tip}</p>
                    </div>
                  ))}
                </div>
              )}
              {(onRepeat || onTogglePause || onSkipStep || onShowMe || onPrevStep || onRestart) && (
                <div className="mt-2 flex flex-wrap items-center gap-1 border-t border-[#EEEEEB] pt-1.5">
                  {onShowMe && (
                    <button
                      type="button"
                      onClick={onShowMe}
                      className="inline-flex items-center gap-1 bg-[#141414] px-1.5 py-0.5 text-[10px] font-medium text-white hover:bg-[#2E2E2E]"
                    >
                      <Eye className="h-2.5 w-2.5 text-[#1EC8FF]" />
                      Show me
                    </button>
                  )}
                  {onPrevStep && canGoPrev && (
                    <button
                      type="button"
                      onClick={onPrevStep}
                      className="inline-flex items-center gap-0.5 border border-[#DCDCD6] bg-[#FAFAF8] px-1.5 py-0.5 text-[10px] font-medium text-[#3F3F3B] hover:border-[#141414] hover:text-[#141414]"
                    >
                      <ChevronLeft className="h-2.5 w-2.5" />
                      Prev
                    </button>
                  )}
                  {onRepeat && (
                    <button
                      type="button"
                      onClick={onRepeat}
                      className="inline-flex items-center gap-1 border border-[#DCDCD6] bg-[#FAFAF8] px-1.5 py-0.5 text-[10px] font-medium text-[#3F3F3B] hover:border-[#141414] hover:text-[#141414]"
                    >
                      <RotateCcw className="h-2.5 w-2.5" />
                      Repeat
                    </button>
                  )}
                  {onTogglePause && (
                    <button
                      type="button"
                      onClick={onTogglePause}
                      className="inline-flex items-center gap-1 border border-[#DCDCD6] bg-[#FAFAF8] px-1.5 py-0.5 text-[10px] font-medium text-[#3F3F3B] hover:border-[#141414] hover:text-[#141414]"
                    >
                      {paused ? <Play className="h-2.5 w-2.5" /> : <Pause className="h-2.5 w-2.5" />}
                      {paused ? 'Resume' : 'Pause'}
                    </button>
                  )}
                  {onSkipStep && canSkip && (
                    <button
                      type="button"
                      onClick={onSkipStep}
                      className="inline-flex items-center gap-1 border border-[#DCDCD6] bg-[#FAFAF8] px-1.5 py-0.5 text-[10px] font-medium text-[#3F3F3B] hover:border-[#141414] hover:text-[#141414]"
                    >
                      Skip
                      <SkipForward className="h-2.5 w-2.5" />
                    </button>
                  )}
                  {onRestart && (
                    <button
                      type="button"
                      onClick={onRestart}
                      title="Restart guided steps"
                      className="inline-flex items-center gap-0.5 border border-[#DCDCD6] bg-[#FAFAF8] px-1.5 py-0.5 text-[10px] font-medium text-[#5C5C58] hover:border-[#141414] hover:text-[#141414]"
                    >
                      <RefreshCw className="h-2.5 w-2.5" />
                    </button>
                  )}
                  {onSwitchFreeBuild && guidanceMode === 'guided' && (
                    <button
                      type="button"
                      onClick={onSwitchFreeBuild}
                      className="ml-auto inline-flex items-center gap-1 border border-[#DCDCD6] bg-[#FAFAF8] px-1.5 py-0.5 text-[10px] font-medium text-[#5C5C58] hover:border-[#141414] hover:text-[#141414]"
                    >
                      Free Build
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Subtle restore button only when Free-Build speech is dismissed and panel is closed */}
      {!modalOpen && !minimized && guidanceMode === 'free' && !speechVisible && !panelContent && (
        <button
          type="button"
          onClick={() => onRobotClick()}
          className="pointer-events-auto fixed bottom-12 right-4 flex items-center gap-1.5 border border-[#DCDCD6] bg-white px-2.5 py-1 text-[11px] font-medium text-[#141414] shadow-sm hover:border-[#141414]"
        >
          <HelpCircle className="h-3.5 w-3.5 text-[#0284C7]" />
          Ask NEXO
        </button>
      )}
    </div>
  );
}
