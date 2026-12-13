import type { ReactNode } from 'react';

/**
 * Turns lesson text into formatted paragraphs.
 * Supported: blank line = new paragraph, "- " bullet lists, "1. " numbered
 * lists, **bold** and *italic*.
 */
export function RichText({ text, className = '' }: { text: string; className?: string }) {
  const blocks = text.trim().split(/\n\s*\n/);
  return (
    <div className={`prose-lesson ${className}`}>
      {blocks.map((block, i) => {
        const lines = block.split('\n').map((l) => l.trim());
        if (lines.every((l) => l.startsWith('- '))) {
          return (
            <ul key={i}>
              {lines.map((l, j) => (
                <li key={j}>{inline(l.slice(2))}</li>
              ))}
            </ul>
          );
        }
        if (lines.every((l) => /^\d+\.\s/.test(l))) {
          return (
            <ol key={i}>
              {lines.map((l, j) => (
                <li key={j}>{inline(l.replace(/^\d+\.\s/, ''))}</li>
              ))}
            </ol>
          );
        }
        return <p key={i}>{inline(lines.join(' '))}</p>;
      })}
    </div>
  );
}

function inline(source: string): ReactNode[] {
  return source.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((piece, i) => {
    if (piece.startsWith('**') && piece.endsWith('**')) return <strong key={i}>{piece.slice(2, -2)}</strong>;
    if (piece.startsWith('*') && piece.endsWith('*') && piece.length > 2) return <em key={i}>{piece.slice(1, -1)}</em>;
    return piece;
  });
}
