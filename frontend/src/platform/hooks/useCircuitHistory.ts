import { useCallback, useRef, useState } from 'react';
import type { PlacedComponent, WireConnection } from '../types/platform';

export interface CircuitSnapshot {
  components: PlacedComponent[];
  wires: WireConnection[];
}

function cloneSnapshot(s: CircuitSnapshot): CircuitSnapshot {
  return {
    components: s.components.map((c) => ({ ...c, position: [...c.position] as [number, number, number] })),
    wires: s.wires.map((w) => ({ ...w })),
  };
}

/**
 * Shared undo/redo history manager for circuit wiring & component edits
 * used across Guided Practicals, Free Build, Mini Projects, and Assessments.
 */
export function useCircuitHistory(initial: CircuitSnapshot, maxDepth = 40) {
  const [past, setPast] = useState<CircuitSnapshot[]>([]);
  const [future, setFuture] = useState<CircuitSnapshot[]>([]);
  const latestRef = useRef<CircuitSnapshot>(cloneSnapshot(initial));

  const syncCurrent = useCallback((curr: CircuitSnapshot) => {
    latestRef.current = curr;
  }, []);

  const pushHistory = useCallback(
    (snapshot: CircuitSnapshot) => {
      setPast((prev) => [...prev.slice(-(maxDepth - 1)), cloneSnapshot(snapshot)]);
      setFuture([]);
    },
    [maxDepth]
  );

  const undo = useCallback((): CircuitSnapshot | null => {
    if (past.length === 0) return null;
    const prev = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [cloneSnapshot(latestRef.current), ...f.slice(0, maxDepth - 1)]);
    return cloneSnapshot(prev);
  }, [past, maxDepth]);

  const redo = useCallback((): CircuitSnapshot | null => {
    if (future.length === 0) return null;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p.slice(-(maxDepth - 1)), cloneSnapshot(latestRef.current)]);
    return cloneSnapshot(next);
  }, [future, maxDepth]);

  const clearHistory = useCallback(() => {
    setPast([]);
    setFuture([]);
  }, []);

  return {
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    syncCurrent,
    pushHistory,
    undo,
    redo,
    clearHistory,
  };
}
