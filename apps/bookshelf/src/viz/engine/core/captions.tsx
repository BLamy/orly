import { useMemo } from 'react';
import { renderTex } from './tex';
import type { CaptionItem } from './timeline';

function CaptionTex({ tex }: { tex: string }) {
  const html = useMemo(() => renderTex(tex), [tex]);
  return <span style={{ marginLeft: 12 }} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** What a caption says, formula included. */
export function CaptionText({ c }: { c: CaptionItem }) {
  return (
    <>
      {c.text}
      {c.tex && <CaptionTex tex={c.tex} />}
    </>
  );
}

/**
 * Lower-third captions rendered as HTML over the stage (crisper than SVG
 * text, and KaTeX needs HTML anyway). Opacity/translate come straight from
 * the sampled fade envelope, so captions scrub with everything else.
 */
export function Captions({ items }: { items: CaptionItem[] }) {
  return (
    <div
      style={{
        position: 'absolute',
        left: '8%',
        right: '8%',
        bottom: '9%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 8,
        pointerEvents: 'none',
      }}
    >
      {items.map((c) => (
        <div
          key={c.id}
          style={{
            opacity: c.u,
            transform: `translateY(${(1 - c.u) * 10}px)`,
            fontSize: 'clamp(14px, 1.9vw, 24px)',
            lineHeight: 1.45,
            textAlign: 'center',
            color: '#e6edf6',
            textShadow: '0 2px 12px rgba(4, 8, 18, 0.9), 0 0 2px rgba(4, 8, 18, 0.9)',
            maxWidth: '52em',
          }}
        >
          <CaptionText c={c} />
        </div>
      ))}
    </div>
  );
}
