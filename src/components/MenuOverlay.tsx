import React, { useEffect, useRef } from 'react';
import { MixedTitle } from './MixedTitle';

interface MenuOverlayProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (sectionId: string) => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}

const NAV_LINKS = [
  { id: 'info', label: 'INFO', accents: ['O'] },
  { id: 'about', label: 'ABOUT', accents: ['O'] },
  { id: 'work', label: 'WORK', accents: ['O'] },
  { id: 'contact', label: 'CONTACT', accents: ['O'] },
];

export const MenuOverlay: React.FC<MenuOverlayProps> = ({
  open,
  onClose,
  onNavigate,
  triggerRef,
}) => {
  const firstLinkRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const timer = window.setTimeout(() => {
      firstLinkRef.current?.focus();
    }, 30);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        triggerRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose, triggerRef]);

  if (!open) return null;

  return (
    <div
      id="site-nav-overlay"
      className="menu-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Primary navigation"
    >
      <div className="menu-overlay-backdrop" onClick={onClose} aria-hidden="true" />
      <nav className="menu-overlay-nav" aria-label="Section links">
        <ul className="menu-overlay-list">
          {NAV_LINKS.map((item, idx) => (
            <li key={item.id}>
              <a
                ref={idx === 0 ? firstLinkRef : undefined}
                href={`#${item.id}`}
                className="menu-overlay-link"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.id);
                }}
              >
                <span className="menu-link-inner" data-text={item.label}>
                  <MixedTitle text={item.label} accentLetters={item.accents} />
                </span>
              </a>
            </li>
          ))}
        </ul>
        <p className="menu-overlay-hint">
          PRESS ESC TO CLOSE OR SELECT A SECTION
        </p>
      </nav>
    </div>
  );
};
