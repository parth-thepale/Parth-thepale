import React, { useEffect, useRef } from 'react';
import { StaggerLink } from './StaggerLink';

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
  { id: 'resume', label: 'RESUME', accents: [] },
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
    }, 60);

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

  return (
    <div
      id="site-nav-overlay"
      className={`menu-overlay ${open ? 'is-open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-hidden={!open}
      aria-label="Primary navigation"
    >
      <div className="menu-overlay-backdrop" onClick={onClose} aria-hidden="true" />
      <nav className="menu-overlay-nav" aria-label="Section links">
        <ul className="menu-overlay-list">
          {NAV_LINKS.map((item, idx) => (
            <li
              key={item.id}
              className="menu-overlay-item"
              style={{ transitionDelay: open ? `${90 + idx * 55}ms` : '0ms' }}
            >
              <StaggerLink
                href={`#${item.id}`}
                text={item.label}
                accentLetters={item.accents}
                stepMs={22}
                tabIndex={open ? 0 : -1}
                className="menu-overlay-link"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.id);
                }}
                ref={idx === 0 ? firstLinkRef : undefined}
              />
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
};
