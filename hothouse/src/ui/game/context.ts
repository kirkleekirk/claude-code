import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import type { GameBridge } from '@/game/bridge';
import type { RevChannel, Sim } from '@/sim';
import { useUi } from '../core/context';

/**
 * How the game apps and overlays reach the running game. `registerGameApps` provides the bridge it
 * was given; anything else falls back to `UiDeps.bridge`.
 */
export const BridgeContext = createContext<GameBridge | null>(null);

export function useBridge(): GameBridge | null {
  const own = useContext(BridgeContext);
  const { deps } = useUi();
  return own ?? deps.bridge ?? null;
}

/**
 * The running sim (null in menus). Reading each channel's revision signal subscribes the component,
 * so it re-renders when that slice of the empire changes and at no other time.
 */
export function useSim(...channels: RevChannel[]): Sim | null {
  const sim = useBridge()?.sim.value ?? null;
  if (sim) for (const c of channels) void sim.rev[c].value;
  return sim;
}

/**
 * Subscribe a child component that was handed `sim` as a prop. Preact's signals integration skips
 * re-rendering a signal-reading child whose props did not change, so a child that shows sim state
 * must read the channels it depends on itself or it keeps showing the old state.
 */
export function useRev(sim: Sim, ...channels: RevChannel[]): void {
  for (const c of channels) void sim.rev[c].value;
}
