import { memo } from 'react';
import type { ReactNode } from 'react';
import type { SceneState } from './timeline';

/**
 * Draws a scene, and draws it again only when its picture changes. Players
 * render on every tick of the clock; most of the time nothing on stage moves,
 * and those renders stop here.
 */
export const Picture = memo(function Picture({
  state,
  draw,
}: {
  state: SceneState;
  /** keep this stable between renders */
  draw: (s: SceneState) => ReactNode;
}) {
  return <>{draw(state)}</>;
});
