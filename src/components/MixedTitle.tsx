import React from 'react';

interface MixedTitleProps {
  text: string;
  accentLetters?: string[];
  className?: string;
}

const DEFAULT_ACCENTS = ['O'];

export const MixedTitle: React.FC<MixedTitleProps> = ({
  text,
  accentLetters = DEFAULT_ACCENTS,
  className = '',
}) => {
  const accentSet = new Set(accentLetters.map((c) => c.toUpperCase()));
  const tokens = text.split(/( )/);

  return (
    <span className={`mixed-title ${className}`}>
      {tokens.map((token, tIdx) => {
        if (token === ' ') {
          return <React.Fragment key={tIdx}> </React.Fragment>;
        }
        return (
          <span key={tIdx} className="word-nowrap">
            {Array.from(token).map((ch, cIdx) => {
              const isAccent = accentSet.has(ch.toUpperCase());
              return isAccent ? (
                <em key={cIdx} className="mixed-serif-glyph">
                  {ch}
                </em>
              ) : (
                <React.Fragment key={cIdx}>{ch}</React.Fragment>
              );
            })}
          </span>
        );
      })}
    </span>
  );
};
