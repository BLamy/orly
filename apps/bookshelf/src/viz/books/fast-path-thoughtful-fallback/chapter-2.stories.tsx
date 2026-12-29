import type { Meta, StoryObj } from '@storybook/react-vite';
import { Player } from '../../core';
import { Render, vizScene } from './chapter-2';

function Chapter() {
  return (
    <div style={{ padding: '4vh 4vw' }}>
      <Player timeline={vizScene().tl} loop>{(s) => <Render s={s} />}</Player>
    </div>
  );
}

const meta: Meta<typeof Chapter> = { title: "Books/A Fast Path with a Thoughtful Fallback/Chapter 2", component: Chapter };
export default meta;
export const Scene: StoryObj<typeof Chapter> = {};
