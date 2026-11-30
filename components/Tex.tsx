'use client';
import katex from 'katex';
import { useMemo } from 'react';

function render(src: string, display = false) {
  try { return katex.renderToString(src, { throwOnError: false, displayMode: display, strict: 'ignore' }); }
  catch { return src; }
}

// Мәтін ішіндегі $...$ бөліктерін формула ретінде көрсетеді
export function Tex({ text, className, block }: { text: string | null | undefined; className?: string; block?: boolean }) {
  const html = useMemo(() => {
    if (!text) return '';
    return text.split(/(\$[^$]+\$)/g).map((part) => {
      if (part.startsWith('$') && part.endsWith('$') && part.length > 2) return render(part.slice(1, -1));
      return part.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }).join('');
  }, [text]);
  const Tag: any = block ? 'div' : 'span';
  return <Tag className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function MathTex({ tex, display, className }: { tex: string; display?: boolean; className?: string }) {
  const html = useMemo(() => render(tex, display), [tex, display]);
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
