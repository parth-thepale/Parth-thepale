import React, { useEffect, useRef } from 'react';
import { ProjectItem } from '../data/portfolio';
import { MixedTitle } from './MixedTitle';
import { StaggerLink } from './StaggerLink';

interface ProjectModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({ project, onClose }) => {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!project) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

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
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      className="project-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={onClose}
    >
      <div className="project-modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="project-modal-header">
          <div>
            <p className="project-modal-meta">
              {project.index} / {project.category} / {project.year}
            </p>
            <h3 id="project-modal-title" className="project-modal-title">
              <MixedTitle text={project.title} accentLetters={['O']} />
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
          style={{ backgroundColor: project.frameColor }}
        >
          <img
            src={project.image}
            alt={`${project.title} interface preview`}
            width={1200}
            height={760}
          />
        </div>

        <p className="project-modal-summary">{project.summary}</p>

        <div className="project-modal-columns">
          <div>
            <h4 className="project-modal-subheading">KEY IMPLEMENTATION</h4>
            <ul className="project-modal-highlights">
              {project.highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="project-modal-subheading">STACK</h4>
            <ul className="project-modal-stack">
              {project.stack.map((tech) => (
                <li key={tech}>{tech}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="project-modal-actions">
          {project.liveUrl && (
            <a
              href={project.liveUrl}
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
            href={project.repoUrl}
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
