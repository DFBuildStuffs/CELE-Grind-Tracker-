import React, { useMemo } from 'react';
import katex from 'katex';

interface LatexRendererProps {
  content: string;
  className?: string;
}

/**
 * Parses and renders text containing LaTeX math equations ($...$ or $$...$$)
 * safely and cleanly using KaTeX.
 */
export const LatexRenderer: React.FC<LatexRendererProps> = ({ content, className = '' }) => {
  const renderedElements = useMemo(() => {
    if (!content) return null;

    // Split text by display math $$...$$ first
    const blockSplitRegex = /(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\])/g;
    const parts = content.split(blockSplitRegex);

    return parts.map((part, index) => {
      // Check if it's a block math
      if (
        (part.startsWith('$$') && part.endsWith('$$') && part.length >= 4) ||
        (part.startsWith('\\[') && part.endsWith('\\]') && part.length >= 4)
      ) {
        const math = part.startsWith('$$') ? part.slice(2, -2) : part.slice(2, -2);
        try {
          const html = katex.renderToString(math.trim(), {
            displayMode: true,
            throwOnError: false,
          });
          return (
            <div
              key={`block-${index}`}
              className="my-3 p-3 rounded-xl bg-zinc-950/80 border border-amber-500/20 text-amber-300 overflow-x-auto text-sm font-serif shadow-inner"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        } catch {
          return (
            <pre key={`block-fallback-${index}`} className="my-2 p-2 bg-zinc-950 text-amber-400 font-mono text-xs overflow-x-auto">
              {math}
            </pre>
          );
        }
      }

      // Inside normal text, parse inline math $...$
      // Be careful not to trigger on currency like $100 unless it has math symbols or is closed $x$
      const inlineMathRegex = /(\$[^$\n]+\$|\\\([^\n]+?\\\))/g;
      const subParts = part.split(inlineMathRegex);

      return (
        <span key={`text-block-${index}`}>
          {subParts.map((sub, subIdx) => {
            if (
              (sub.startsWith('$') && sub.endsWith('$') && sub.length >= 3) ||
              (sub.startsWith('\\(') && sub.endsWith('\\)') && sub.length >= 4)
            ) {
              const inlineMath = sub.startsWith('$') ? sub.slice(1, -1) : sub.slice(2, -2);
              try {
                const html = katex.renderToString(inlineMath.trim(), {
                  displayMode: false,
                  throwOnError: false,
                });
                return (
                  <span
                    key={`inline-${subIdx}`}
                    className="inline-block px-1 py-0.5 mx-0.5 rounded bg-zinc-950/60 border border-amber-500/20 text-amber-300 font-serif text-sm align-baseline"
                    dangerouslySetInnerHTML={{ __html: html }}
                  />
                );
              } catch {
                return <code key={`inline-fallback-${subIdx}`} className="font-mono text-amber-400 text-xs">{inlineMath}</code>;
              }
            }

            // Normal text with line breaks and markdown emphasis
            return (
              <span key={`plain-${subIdx}`} className="whitespace-pre-wrap leading-relaxed">
                {sub}
              </span>
            );
          })}
        </span>
      );
    });
  }, [content]);

  return <div className={`space-y-1 ${className}`}>{renderedElements}</div>;
};
