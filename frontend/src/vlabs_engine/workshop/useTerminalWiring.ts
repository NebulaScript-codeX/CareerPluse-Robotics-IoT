import { useCallback, useMemo, useState } from 'react';
import { labAudio } from '../core/audio';
import type { TerminalPin, WireConnection } from './types';
import { createWireConnection, hasValidWire } from './wiring';

export function useTerminalWiring(
  pins: TerminalPin[],
  defaultPairs: [string, string][] = [],
  startWired = true
) {
  const buildDefaultWires = useCallback((): WireConnection[] => {
    const out: WireConnection[] = [];
    for (const [a, b] of defaultPairs) {
      const { wire } = createWireConnection(pins, a, b);
      if (wire && !out.some((w) => w.id === wire.id)) out.push(wire);
    }
    return out;
  }, [pins, defaultPairs]);

  const [wires, setWires] = useState<WireConnection[]>(() =>
    startWired ? buildDefaultWires() : []
  );
  const [pendingPinId, setPendingPinId] = useState<string | null>(null);

  const connectPins = useCallback(
    (fromId: string, toId: string) => {
      if (fromId === toId) return;
      const { wire } = createWireConnection(pins, fromId, toId);
      if (!wire) return;
      if (wire.valid) labAudio.snap();
      else labAudio.alert();
      setWires((prev) => (prev.some((w) => w.id === wire.id) ? prev : [...prev, wire]));
      setPendingPinId(null);
    },
    [pins]
  );

  const handlePinClick = useCallback(
    (pinId: string) => {
      setPendingPinId((cur) => {
        if (!cur) {
          labAudio.click();
          return pinId;
        }
        if (cur === pinId) return null;
        const { wire } = createWireConnection(pins, cur, pinId);
        if (wire) {
          if (wire.valid) labAudio.snap();
          else labAudio.alert();
          setWires((prev) => (prev.some((w) => w.id === wire.id) ? prev : [...prev, wire]));
        }
        return null;
      });
    },
    [pins]
  );

  const cancelPendingPin = useCallback(() => setPendingPinId(null), []);
  const removeWire = useCallback(
    (wireId: string) => {
      labAudio.click();
      setWires((prev) => prev.filter((w) => w.id !== wireId));
    },
    []
  );
  const undoWire = useCallback(() => {
    labAudio.click();
    setWires((prev) => prev.slice(0, -1));
  }, []);
  const clearWires = useCallback(() => {
    labAudio.click();
    setWires([]);
    setPendingPinId(null);
  }, []);
  const autoWire = useCallback(() => {
    labAudio.snap();
    setWires(buildDefaultWires());
    setPendingPinId(null);
  }, [buildDefaultWires]);
  const resetWires = useCallback(() => {
    setWires(startWired ? buildDefaultWires() : []);
    setPendingPinId(null);
  }, [startWired, buildDefaultWires]);

  const recommendedWirePins = useMemo(
    () => defaultPairs.find(([a, b]) => !hasValidWire(wires, a, b)),
    [defaultPairs, wires]
  );

  const faultWires = useMemo(() => wires.filter((w) => !w.valid), [wires]);

  const isLinked = useCallback(
    (a: string, b: string) => hasValidWire(wires, a, b),
    [wires]
  );

  return {
    wires,
    pendingPinId,
    connectPins,
    handlePinClick,
    cancelPendingPin,
    removeWire,
    undoWire,
    clearWires,
    autoWire,
    resetWires,
    recommendedWirePins,
    faultWires,
    isLinked,
  };
}
