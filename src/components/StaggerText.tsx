import React from 'react';

interface StaggerTextProps {
  text: string;
  accentLetters?: string[];
  revealed?: boolean;
  delayMs?: number;
  stepMs?: number;
  className?: string;
}

/** Splits text into masked characters for upward editorial reveal animations. */
export const StaggerText: React.FC<StaggerTextProps> = ({
  text,
  accentLetters = ['O'],
  revealed = true,
  delayMs = 0,
  stepMs = 28,
  className = '',
}) => {
  const accentSet = new Set(accentLetters.map((c) => c.toUpperCase()));

  return (
    <span
      className={`stagger-text ${revealed ? 'is-revealed' : ''} ${className}`}
      aria-label={text}
    >
      {Array.from(text).map((ch, idx) => {
        const isSpace = ch === ' ';
        const isAccent = !isSpace && accentSet.has(ch.toUpperCase());
        const charDelay = `${delayMs + idx * stepMs}ms`;

        return (
          <span key={idx} className="stagger-char-mask" aria-hidden="true">
            <span
              className={`stagger-char-glyph ${isAccent ? 'mixed-serif-glyph' : ''}`}
              style={{ transitionDelay: charDelay }}
            >
              {isSpace ? '\u00A0' : ch}
            </span>
          </span>
        );
      })}
    </span>
  );
};
