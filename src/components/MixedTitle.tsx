import React from 'react';

interface MixedTitleProps {
  text: string;
  accentLetters?: string[];
  className?: string;
}

const DEFAULT_ACCENTS = ['O', 'A'];

export const MixedTitle: React.FC<MixedTitleProps> = ({
  text,
  accentLetters = DEFAULT_ACCENTS,
  className = '',
}) => {
  const accentSet = new Set(accentLetters.map((c) => c.toUpperCase()));

  return (
    <span className={`mixed-title ${className}`}>
      {Array.from(text).map((ch, idx) => {
        const isAccent = accentSet.has(ch.toUpperCase());
        return isAccent ? (
          <em key={idx} className="mixed-serif-glyph">
            {ch}
          </em>
        ) : (
          <span key={idx}>{ch}</span>
        );
      })}
    </span>
  );
};
