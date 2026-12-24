import katex from 'katex';
// KaTeX prints every formula twice, once for screen readers, and relies on its
// stylesheet to hide that copy. Loading both here means nothing that draws a
// formula can forget the other half.
import 'katex/dist/katex.min.css';

export function renderTex(tex: string, displayMode = false): string {
  return katex.renderToString(tex, { throwOnError: false, displayMode });
}
