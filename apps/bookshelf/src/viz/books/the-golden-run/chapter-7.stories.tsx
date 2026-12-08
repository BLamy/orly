import type { Meta, StoryObj } from '@storybook/react-vite';
import { Player } from '../../core';
import { Render, vizScene } from './chapter-7';

function Chapter7() { const scene = vizScene(); return <div style={{ padding: '4vh 4vw' }}><Player timeline={scene.tl} loop>{(s) => <Render s={s} />}</Player></div>; }
const meta: Meta<typeof Chapter7> = { title: 'Books/The Golden Run/Chapter 7', component: Chapter7 };
export default meta;
export const Scene: StoryObj<typeof Chapter7> = {};
