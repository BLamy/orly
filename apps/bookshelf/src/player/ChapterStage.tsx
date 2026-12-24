import { Picture, Stage, type Playback } from '../viz/core';
import type { ChapterScene } from './useChapter';
import './chapter-stage.css';

/** A chapter's picture, filling its parent, with a sign of life for when the
 *  narration is slow to arrive. */
export function ChapterStage({
  scene,
  pb,
  label,
}: {
  scene: ChapterScene;
  pb: Playback;
  /** what's playing, for people who can't see it */
  label: string;
}) {
  return (
    <>
      <Stage label={label} style={{ height: '100%' }}>
        <Picture state={pb.state} draw={scene.draw} />
      </Stage>
      {pb.status === 'buffering' && (
        <div className="chapter-waiting" role="status" aria-label="Loading the narration" />
      )}
    </>
  );
}
