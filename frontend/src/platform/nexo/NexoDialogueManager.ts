import type { NexoEventPayload } from './types';

/**
 * NexoDialogueManager — Friendly, concise, natural engineering instructor phrasing.
 * Never outputs robotic walls of text or repetitive identical prompts.
 */
function pick<T>(arr: T[], seed: number): T {
  return arr[Math.abs(seed) % arr.length];
}

export function getNexoDialogue(event: NexoEventPayload, seq: number): string {
  if (event.customLine) return event.customLine;

  switch (event.type) {
    case 'MISSION_INTRO':
      return pick(
        [
          "Ready? Let's build this step by step.",
          'Welcome to the lab! Follow my lead and we’ll test it live.',
          "Let's engineer something real together.",
        ],
        seq
      );
    case 'INVENTORY_OPENED':
      return 'Everything you need is sorted right here in the inventory.';
    case 'COMPONENT_SELECTED':
      return event.componentName
        ? `Nice choice! Drag or place the ${event.componentName} on the workbench.`
        : 'Great pick! Now let’s bring it onto the bench.';
    case 'WRONG_COMPONENT_SELECTED':
      if (event.componentName && event.expectedComponentName) {
        return `That's a ${event.componentName}. We need a ${event.expectedComponentName} for this step — right here.`;
      }
      return "Close! That's not the part we need for this step. Let me point you to the right one.";
    case 'COMPONENT_PLACED':
      return pick(
        [
          "Perfect! That's exactly where it belongs.",
          'Clean placement. Ready for the next step!',
          'Nice work — that part is locked in on the bench.',
        ],
        seq
      );
    case 'WIRE_TOOL_SELECTED':
      return 'Wire tool ready. Click a starting terminal pin to begin.';
    case 'WIRE_START_SELECTED':
      return event.terminalLabel
        ? `Pin ${event.terminalLabel} selected! Now click the destination terminal.`
        : 'Starting pin latched. Pick where this jumper should connect.';
    case 'WIRE_CONNECTED':
      return pick(
        [
          'Solid connection! That jumper is locked in.',
          'Nice routing — let’s keep building the loop.',
          'Clean wire! On to the next connection.',
        ],
        seq
      );
    case 'WRONG_CONNECTION':
      return event.errorMessage ?? "Something doesn't look right with that connection. Let's inspect it together.";
    case 'CODE_EDITOR_OPENED':
      return 'Here’s the embedded sketch. Check pinMode() and digitalWrite(), then run it.';
    case 'CODE_EXECUTED':
      return 'Code compiled and running! Watch the LED on the workbench.';
    case 'CODE_FAILED':
      return event.errorMessage
        ? `Compile hiccup: ${event.errorMessage}`
        : 'There’s a syntax error in the sketch. Check the highlighted line.';
    case 'SIMULATION_STARTED':
      return pick(
        [
          'Power is live! Let’s check how the circuit responds.',
          'Simulation running — watch current and LED glow update.',
        ],
        seq
      );
    case 'SIMULATION_FAILED':
      return event.errorMessage ?? "Hold on — I spotted an electrical issue. Let's check this node.";
    case 'MULTIMETER_USED':
      return 'Smart move probing the circuit! Check the voltage reading in the dock.';
    case 'FAULT_REPAIRED':
      return 'Fault repaired! Continuity is restored.';
    case 'MISSION_COMPLETED':
      return pick(
        [
          'Excellent work! Your circuit is verified and working smoothly.',
          'Mission complete! That was clean engineering from start to finish.',
        ],
        seq
      );
    case 'HELP_REQUESTED':
      return event.stepTitle
        ? `Here’s a quick nudge for "${event.stepTitle}". Follow the highlighted target.`
        : 'Click any component in the inventory to place it, then click two pins to wire them together.';
    case 'RETURN_IDLE':
    default:
      return '';
  }
}
