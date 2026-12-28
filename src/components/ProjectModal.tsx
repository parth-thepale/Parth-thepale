import React, { useEffect, useRef, useState } from 'react';
import { ProjectItem } from '../data/portfolio';
import { MixedTitle } from './MixedTitle';
import { StaggerLink } from './StaggerLink';

interface ProjectModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

const MODAL_EXIT_MS = 240;

export const ProjectModal: React.FC<ProjectModalProps> = ({ project, onClose }) => {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const [renderedProject, setRenderedProject] = useState<ProjectItem | null>(project);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (project) {
      setRenderedProject(project);
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setIsOpen(true);
        return;
      }
      const raf = requestAnimationFrame(() => setIsOpen(true));
      return () => cancelAnimationFrame(raf);
    }

    setIsOpen(false);
    const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : MODAL_EXIT_MS;
    const timer = window.setTimeout(() => setRenderedProject(null), delay);
    return () => window.clearTimeout(timer);
  }, [project]);

  const activeProject = project ?? renderedProject;
  const isMounted = Boolean(activeProject);

  useEffect(() => {
    if (!isMounted) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isMounted]);

  useEffect(() => {
    if (!project) return;
    const timer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 30);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [project, onClose]);

  if (!activeProject) return null;

  return (
    <div
      className={`project-modal-backdrop ${isOpen ? 'is-open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={onClose}
    >
      <div className="project-modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="project-modal-header">
          <div>
            <p className="project-modal-meta">
              {activeProject.index} / {activeProject.category} / {activeProject.year}
            </p>
            <h3 id="project-modal-title" className="project-modal-title">
              <MixedTitle text={activeProject.title} accentLetters={['O']} />
            </h3>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="project-modal-close"
            onClick={onClose}
            aria-label="Close project details"
          >
            CLOSE
          </button>
        </div>

        <div
          className="project-modal-media"
          style={{ backgroundColor: activeProject.frameColor }}
        >
          <img
            src={activeProject.image}
            alt={`${activeProject.title} interface preview`}
            width={1200}
            height={760}
          />
        </div>

        <p className="project-modal-summary">{activeProject.summary}</p>

        <div className="project-modal-columns">
          <div>
            <h4 className="project-modal-subheading">KEY IMPLEMENTATION</h4>
            <ul className="project-modal-highlights">
              {activeProject.highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="project-modal-subheading">STACK</h4>
            <ul className="project-modal-stack">
              {activeProject.stack.map((tech) => (
                <li key={tech}>{tech}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="project-modal-actions">
          {activeProject.liveUrl && (
            <a
              href={activeProject.liveUrl}
              target="_blank"
              rel="noreferrer"
              className="button-097"
            >
              <span className="button-097__text">VISIT LIVE SITE</span>
              <span className="button-097__dot" aria-hidden="true" />
              <span className="button-097__hover" aria-hidden="true">
                OPEN APP
              </span>
            </a>
          )}
          <StaggerLink
            href={activeProject.repoUrl}
            target="_blank"
            rel="noreferrer"
            text="VIEW SOURCE ON GITHUB"
            accentLetters={['O']}
            className="project-modal-repo-link"
          />
        </div>
      </div>
    </div>
  );
};
