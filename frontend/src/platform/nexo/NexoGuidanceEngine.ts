import type { GuidedStep, ComponentTypeId } from '../types/platform';
import type { NexoAnchorManager } from './NexoAnchorManager';
import { getNexoDialogue } from './NexoDialogueManager';
import type { NexoCommand, NexoEventPayload, NexoGesture } from './types';

/**
 * NexoGuidanceEngine — Context-Aware Movement, Gesture & Instruction Planner.
 *
 * Translates real application state & events into coordinated floating robot commands.
 * Chooses left vs right pointing arm automatically based on where the target sits
 * relative to NEXO on screen so every pointing gesture looks physically natural.
 */
export class NexoGuidanceEngine {
  private seq = 0;
  private stepRepeatCount = new Map<string, number>();

  private getAdaptiveSpeech(step: GuidedStep): string {
    const count = (this.stepRepeatCount.get(step.id) ?? 0) + 1;
    this.stepRepeatCount.set(step.id, count);
    const variants = [
      step.nexoLine,
      step.instruction,
      step.mistakeHint ? `Quick tip: ${step.mistakeHint}` : step.nexoLine,
    ].filter((s): s is string => Boolean(s && s.trim()));
    return variants[(count - 1) % variants.length] ?? step.nexoLine;
  }

  private pickPointGesture(hoverX: number, targetX: number): NexoGesture {
    return targetX < hoverX ? 'point_left' : 'point_right';
  }

  /** Build a proactive, state-aware command from the current Guided Practical step */
  planForStep(
    step: GuidedStep,
    anchors: NexoAnchorManager,
    viewportW: number,
    viewportH: number,
    stepDone: boolean,
    targetInstanceId?: string | null,
    targetTypeId?: ComponentTypeId | null,
    liveHint?: {
      overrideSpeech?: string;
      overrideAnchorId?: string | null;
      overrideSide?: 'left' | 'right' | 'top' | 'bottom' | 'auto';
      mood?: NexoCommand['mood'];
      gesture?: NexoGesture;
    }
  ): NexoCommand {
    this.seq++;

    if (liveHint?.overrideSpeech) {
      const anchorId = liveHint.overrideAnchorId ?? (step.highlightInventoryId ? `component-${step.highlightInventoryId}` : 'workbench');
      const hasCard = anchorId ? Boolean(anchors.getAnchorRect(anchorId)) : false;
      const resolvedAnchor = hasCard ? anchorId : anchorId === 'run-button' || anchorId === 'verify-button' ? anchorId : 'inventory';
      const side = liveHint.overrideSide ?? (resolvedAnchor === 'run-button' ? 'top' : resolvedAnchor === 'verify-button' ? 'bottom' : 'right');
      const resolved = anchors.resolveHoverPosition(resolvedAnchor, null, side, viewportW, viewportH);
      return {
        id: this.seq,
        anchorId: resolvedAnchor,
        side,
        gesture: liveHint.gesture ?? this.pickPointGesture(resolved.hover.x, resolved.lookAt.x),
        mood: liveHint.mood ?? 'focused',
        speech: liveHint.overrideSpeech,
        highlightAnchorId: resolvedAnchor === 'workbench' ? null : resolvedAnchor,
      };
    }

    if (stepDone) {
      const worldPt = anchors.projectWorldTarget(targetInstanceId, targetTypeId);
      return {
        id: this.seq,
        anchorId: worldPt ? null : 'workbench',
        screenTarget: worldPt,
        // Strictly distinguish step completion ('confirm') from final lab completion ('celebrate').
        gesture: 'confirm',
        mood: 'focused',
        speech: step.successLine || 'Step completed successfully. Check the remaining pending objectives.',
        autoDismissMs: 3600,
        highlightAnchorId: null,
      };
    }

    // 1. If step highlights an inventory component -> fly straight beside that inventory card!
    if (step.highlightInventoryId && (step.checkType === 'component_placed' || step.checkType === 'inventory_selected')) {
      const cardAnchor = `component-${step.highlightInventoryId}`;
      const hasCard = Boolean(anchors.getAnchorRect(cardAnchor));
      const anchorId = hasCard ? cardAnchor : 'inventory';
      const resolved = anchors.resolveHoverPosition(anchorId, null, 'right', viewportW, viewportH);
      return {
        id: this.seq,
        anchorId,
        side: 'right',
        gesture: this.pickPointGesture(resolved.hover.x, resolved.lookAt.x),
        mood: 'focused',
        speech: this.getAdaptiveSpeech(step),
        highlightAnchorId: cardAnchor,
      };
    }

    // 2. If step needs code to run -> fly toward Code Editor / Code tab!
    if (step.checkType === 'code_ran' || step.checkType === 'pwm_active' || step.checkType === 'adc_read') {
      const editorRect = anchors.getAnchorRect('code-editor');
      const anchorId = editorRect ? 'code-editor' : 'code-tab';
      const resolved = anchors.resolveHoverPosition(anchorId, null, 'left', viewportW, viewportH);
      return {
        id: this.seq,
        anchorId,
        side: 'left',
        gesture: this.pickPointGesture(resolved.hover.x, resolved.lookAt.x),
        mood: 'focused',
        speech: this.getAdaptiveSpeech(step),
        highlightAnchorId: anchorId,
      };
    }

    // 3. If step needs running simulation -> fly directly to the Run button!
    if (step.checkType === 'simulation_running') {
      const resolved = anchors.resolveHoverPosition('run-button', null, 'top', viewportW, viewportH);
      return {
        id: this.seq,
        anchorId: 'run-button',
        side: 'top',
        gesture: this.pickPointGesture(resolved.hover.x, resolved.lookAt.x),
        mood: 'focused',
        speech: this.getAdaptiveSpeech(step),
        highlightAnchorId: 'run-button',
      };
    }

    // 4. If step requires wiring or probing -> fly beside target 3D component/terminal on the bench!
    if (step.checkType === 'wire_count' || step.checkType === 'wire_between_types' || step.checkType === 'multimeter_used' || step.checkType === 'fault_repaired') {
      const worldPt = anchors.projectWorldTarget(targetInstanceId, targetTypeId);
      const anchorId = worldPt ? null : step.checkType === 'wire_count' ? 'wire-tool' : 'workbench';
      const resolved = anchors.resolveHoverPosition(anchorId, worldPt, 'auto', viewportW, viewportH);
      return {
        id: this.seq,
        anchorId,
        screenTarget: worldPt,
        gesture: this.pickPointGesture(resolved.hover.x, resolved.lookAt.x),
        mood: 'focused',
        speech: this.getAdaptiveSpeech(step),
        highlightAnchorId: step.checkType === 'wire_count' ? 'wire-tool' : null,
      };
    }

    // 5. Fallback: fly near the targeted 3D component or workbench center
    const worldPt = anchors.projectWorldTarget(targetInstanceId, targetTypeId);
    const resolved = anchors.resolveHoverPosition(worldPt ? null : 'workbench', worldPt, 'auto', viewportW, viewportH);
    return {
      id: this.seq,
      anchorId: worldPt ? null : 'workbench',
      screenTarget: worldPt,
      gesture: worldPt ? this.pickPointGesture(resolved.hover.x, resolved.lookAt.x) : 'welcome',
      mood: 'neutral',
      speech: this.getAdaptiveSpeech(step),
    };
  }

  /** React to a discrete real-time student event */
  planForEvent(
    event: NexoEventPayload,
    anchors: NexoAnchorManager,
    viewportW: number,
    viewportH: number
  ): NexoCommand {
    this.seq++;
    const speech = getNexoDialogue(event, this.seq);

    switch (event.type) {
      case 'MISSION_INTRO': {
        return {
          id: this.seq,
          anchorId: 'workbench',
          side: 'auto',
          gesture: 'welcome',
          mood: 'happy',
          speech,
          autoDismissMs: 5000,
        };
      }
      case 'WRONG_COMPONENT_SELECTED': {
        const expectedAnchor = event.targetAnchorId ?? 'inventory';
        const resolved = anchors.resolveHoverPosition(expectedAnchor, null, 'right', viewportW, viewportH);
        return {
          id: this.seq,
          anchorId: expectedAnchor,
          side: 'right',
          gesture: this.pickPointGesture(resolved.hover.x, resolved.lookAt.x),
          mood: 'warning',
          speech,
          autoDismissMs: 5200,
          highlightAnchorId: expectedAnchor,
        };
      }
      case 'COMPONENT_PLACED':
      case 'FAULT_REPAIRED': {
        const worldPt = anchors.projectWorldTarget(null, event.componentTypeId ?? null);
        return {
          id: this.seq,
          anchorId: worldPt ? null : 'workbench',
          screenTarget: worldPt,
          gesture: 'confirm',
          mood: 'happy',
          speech,
          autoDismissMs: 3600,
        };
      }
      case 'WIRE_START_SELECTED': {
        return {
          id: this.seq,
          anchorId: 'workbench',
          gesture: 'look_at',
          mood: 'focused',
          speech,
          autoDismissMs: 3800,
        };
      }
      case 'WIRE_CONNECTED': {
        return {
          id: this.seq,
          anchorId: 'workbench',
          gesture: 'confirm',
          mood: 'happy',
          speech,
          autoDismissMs: 3000,
        };
      }
      case 'WRONG_CONNECTION':
      case 'SIMULATION_FAILED': {
        return {
          id: this.seq,
          anchorId: event.targetAnchorId ?? 'workbench',
          side: 'auto',
          gesture: 'warn',
          mood: 'warning',
          speech,
          autoDismissMs: 5600,
        };
      }
      case 'CODE_EDITOR_OPENED': {
        const anchorId = anchors.getAnchorRect('code-editor') ? 'code-editor' : 'code-tab';
        const resolved = anchors.resolveHoverPosition(anchorId, null, 'left', viewportW, viewportH);
        return {
          id: this.seq,
          anchorId,
          side: 'left',
          gesture: this.pickPointGesture(resolved.hover.x, resolved.lookAt.x),
          mood: 'focused',
          speech,
          autoDismissMs: 4500,
        };
      }
      case 'CODE_FAILED': {
        const anchorId = anchors.getAnchorRect('code-editor') ? 'code-editor' : 'code-tab';
        const resolved = anchors.resolveHoverPosition(anchorId, null, 'left', viewportW, viewportH);
        return {
          id: this.seq,
          anchorId,
          side: 'left',
          gesture: 'warn',
          mood: 'warning',
          speech,
          autoDismissMs: 5400,
        };
      }
      case 'CODE_EXECUTED':
      case 'SIMULATION_STARTED': {
        const worldPt = anchors.projectWorldTarget(null, 'led_red') ?? anchors.projectWorldTarget(null, 'led_green');
        return {
          id: this.seq,
          anchorId: worldPt ? null : 'workbench',
          screenTarget: worldPt,
          gesture: 'look_at',
          mood: 'happy',
          speech,
          autoDismissMs: 3800,
        };
      }
      case 'MISSION_COMPLETED': {
        return {
          id: this.seq,
          anchorId: 'workbench',
          side: 'auto',
          gesture: 'celebrate',
          mood: 'happy',
          speech,
          autoDismissMs: 6500,
        };
      }
      case 'HELP_REQUESTED': {
        const anchorId = event.targetAnchorId ?? 'inventory';
        const resolved = anchors.resolveHoverPosition(anchorId, null, 'auto', viewportW, viewportH);
        return {
          id: this.seq,
          anchorId,
          side: 'auto',
          gesture: this.pickPointGesture(resolved.hover.x, resolved.lookAt.x),
          mood: 'thinking',
          speech,
          autoDismissMs: 5600,
        };
      }
      case 'RETURN_IDLE':
      default:
        return {
          id: this.seq,
          anchorId: null,
          gesture: 'neutral',
          mood: 'neutral',
          speech: null,
        };
    }
  }
}
