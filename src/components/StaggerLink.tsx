import React from 'react';

interface StaggerLinkProps extends React.ComponentPropsWithoutRef<'a'> {
  text: string;
  accentLetters?: string[];
  stepMs?: number;
}

/** Dual-layer character-split hover link replicating tomdekoning.work orange vertical wipe. */
export const StaggerLink = React.forwardRef<HTMLAnchorElement, StaggerLinkProps>(
  ({ text, accentLetters = ['O'], stepMs = 20, className = '', children: _c, ...anchorProps }, ref) => {
    const accentSet = new Set(accentLetters.map((c) => c.toUpperCase()));
    const chars = Array.from(text);

    const renderLayer = (isHoverLayer: boolean) => (
      <span
        className={`stagger-link__layer ${
          isHoverLayer ? 'stagger-link__layer--hover' : 'stagger-link__layer--base'
        }`}
        aria-hidden={isHoverLayer || undefined}
      >
        {chars.map((ch, idx) => {
          const isSpace = ch === ' ';
          const isAccent = !isSpace && accentSet.has(ch.toUpperCase());
          return (
            <span
              key={idx}
              className={`stagger-link__char ${isAccent ? 'mixed-serif-glyph' : ''}`}
              style={{ transitionDelay: `${idx * stepMs}ms` }}
            >
              {isSpace ? '\u00A0' : ch}
            </span>
          );
        })}
      </span>
    );

    return (
      <a ref={ref} className={`stagger-link ${className}`} aria-label={text} {...anchorProps}>
        <span className="stagger-link__inner">
          {renderLayer(false)}
          {renderLayer(true)}
        </span>
      </a>
    );
  }
);

StaggerLink.displayName = 'StaggerLink';
