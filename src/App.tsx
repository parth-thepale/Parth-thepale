import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PROFILE, PROJECTS, ProjectItem } from './data/portfolio';
import { MixedTitle } from './components/MixedTitle';
import { EmberTrail } from './components/EmberTrail';
import { MenuOverlay } from './components/MenuOverlay';
import { WorkCylinder3D } from './components/WorkCylinder3D';
import { ProjectModal } from './components/ProjectModal';
import { Monogram3D } from './components/Monogram3D';

const STATEMENT_LINES = [
  { words: ['I', 'BUILD', 'APPS', 'THAT'], accentType: 'none' },
  { words: ['STAND', 'OUT,', 'ONLINE'], accentType: 'dual' },
  { words: ['AND', 'BEYOND'], accentType: 'cyan' },
];

export function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [istTime, setIstTime] = useState('');
  const [scrollProgress, setScrollProgress] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [motionEnabled, setMotionEnabled] = useState(() => {
    if (typeof window !== 'undefined') {
      return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return true;
  });

  const menuBtnRef = useRef<HTMLButtonElement | null>(null);
  const statementRef = useRef<HTMLElement | null>(null);

  // Live IST clock for Gurgaon / Delhi timezone row
  useEffect(() => {
    const updateClock = () => {
      try {
        const formatted = new Intl.DateTimeFormat('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).format(new Date());
        setIstTime(formatted);
      } catch {
        setIstTime('IST');
      }
    };
    updateClock();
    const id = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Scroll-driven word reveal inside the manifesto block
  useEffect(() => {
    const onScroll = () => {
      const el = statementRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const raw = (vh * 0.88 - rect.top) / (rect.height + vh * 0.3);
      setScrollProgress(Math.max(0, Math.min(1, raw)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleCopy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      window.setTimeout(() => setCopiedField(null), 2000);
    } catch {
      setCopiedField(label);
      window.setTimeout(() => setCopiedField(null), 2000);
    }
  };

  const scrollToSection = (id: string) => {
    setMenuOpen(false);
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: motionEnabled ? 'smooth' : 'auto' });
    }
  };

  const handleHeroPointer = (e: React.PointerEvent<HTMLElement>) => {
    if (!motionEnabled || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setTilt({ x: nx * 10, y: ny * 8 });
  };

  const flatStatementWords = useMemo(() => {
    let idx = 0;
    return STATEMENT_LINES.map((line) =>
      line.words.map((word) => {
        const current = idx++;
        const tone =
          line.accentType === 'dual' && (word === 'STAND' || word === 'OUT,')
            ? 'crimson'
            : line.accentType !== 'none' && (word === 'ONLINE' || word === 'BEYOND')
              ? 'cyan'
              : 'base';
        return { word, idx: current, tone };
      })
    );
  }, []);

  const totalStatementWords = 9;

  return (
    <div className={`site-shell ${motionEnabled ? 'motion-on' : 'motion-paused'}`}>
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>

      <EmberTrail motionEnabled={motionEnabled} />

      {/* Persistent Floating Bottom Chrome */}
      <button
        type="button"
        className="floating-brand-btn"
        aria-label="Scroll back to top"
        onClick={() => scrollToSection('top')}
      >
        <svg viewBox="0 0 32 32" width="22" height="22" aria-hidden="true">
          <path
            d="M8 5H20C24 5 26 7.5 26 11V13C26 16.5 24 19 20 19H14V27H8V5ZM14 10.2V14H19C20.2 14 21 13.2 21 12V11.8C21 10.7 20.2 10.2 19 10.2H14Z"
            fill="currentColor"
          />
        </svg>
      </button>

      <button
        ref={menuBtnRef}
        type="button"
        className="floating-menu-btn"
        aria-expanded={menuOpen}
        aria-controls="site-nav-overlay"
        onClick={() => setMenuOpen((prev) => !prev)}
      >
        <span className="menu-dots-grid" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </span>
        <span>{menuOpen ? 'CLOSE' : 'MENU'}</span>
      </button>

      <MenuOverlay
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onNavigate={scrollToSection}
        triggerRef={menuBtnRef}
      />

      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />

      <div className="sr-only" aria-live="polite">
        {copiedField ? `${copiedField} copied to clipboard` : ''}
      </div>

      {/* Header Top Bar */}
      <header id="top" className="topbar">
        <button
          type="button"
          className="topbar-copy-btn"
          onClick={() => handleCopy('Portfolio URL', 'https://parth-thepale.vercel.app')}
          title="Copy portfolio URL"
        >
          {copiedField === 'Portfolio URL' ? 'COPIED URL' : PROFILE.domainLabel}
        </button>

        <div className="topbar-right">
          <button
            type="button"
            className="motion-toggle-btn"
            aria-pressed={!motionEnabled}
            onClick={() => setMotionEnabled((prev) => !prev)}
          >
            {motionEnabled ? 'PAUSE MOTION' : 'PLAY MOTION'}
          </button>
          <span className="topbar-year">{PROFILE.portfolioLabel}</span>
        </div>
      </header>

      <main id="main-content">
        {/* HERO SECTION */}
        <section
          className="hero-section"
          onPointerMove={handleHeroPointer}
          onPointerLeave={() => setTilt({ x: 0, y: 0 })}
        >
          <div className="hero-stage">
            {/* Over-expressive photo-sampled dual rim aura behind portrait */}
            <div className="hero-portrait-aura" aria-hidden="true" />
            <div
              className="hero-portrait-frame"
              style={{
                transform: motionEnabled
                  ? `translate3d(${tilt.x}px, ${tilt.y}px, 0)`
                  : 'none',
              }}
            >
              <img
                src="/parth-portrait.jpg"
                alt="Parth Thepale wearing eyeglasses and bright blue-cyan headphones in directional afternoon sunlight"
                width={900}
                height={1200}
                fetchPriority="high"
                className="hero-portrait-img"
              />
              <div className="hero-portrait-glaze" aria-hidden="true" />
            </div>

            {/* Mid-hero hairline + HI THERE + spinning starburst + punchline */}
            <div className="hero-callout-bar">
              <span className="micro-label">HI THERE</span>
              <div className="hero-callout-right">
                <svg
                  className="starburst-mark"
                  viewBox="0 0 40 40"
                  width="32"
                  height="32"
                  aria-hidden="true"
                >
                  <path
                    d="M20 1L22.5 16.5L36 8L24.5 19L39 20L24.5 21L36 32L22.5 23.5L20 39L17.5 23.5L4 32L15.5 21L1 20L15.5 19L4 8L17.5 16.5Z"
                    fill="currentColor"
                  />
                </svg>
                <p className="hero-tagline">{PROFILE.heroTagline}</p>
              </div>
            </div>

            {/* Monumental Hero Wordmark */}
            <h1 className="hero-wordmark">
              <span className="hero-wordmark-primary">
                <MixedTitle text="PARTHTHEPALE" accentLetters={['A']} />
              </span>
              <span className="hero-wordmark-accent">
                .<MixedTitle text="DEV" accentLetters={[]} />
              </span>
            </h1>
          </div>
        </section>

        {/* INFO / ABOUT LEDGER SECTION */}
        <section id="info" className="info-section">
          <div className="info-grid">
            <div className="info-label-col">
              <h2 className="micro-section-label">ABOUT</h2>
            </div>

            <div className="info-portrait-col">
              <div className="info-portrait-card">
                <img
                  src="/parth-portrait.jpg"
                  alt="Portrait of Parth Thepale"
                  width={900}
                  height={1200}
                  className="info-portrait-img"
                />
                <div className="hero-portrait-glaze" aria-hidden="true" />
              </div>
            </div>

            <div className="info-ledger-col">
              <dl className="ledger-list">
                <div className="ledger-row">
                  <dt>FOCUS</dt>
                  <dd>FULL-STACK WEB, DEVELOPER TOOLS &amp; AI WORKFLOWS</dd>
                </div>
                <div className="ledger-row">
                  <dt>EDUCATION</dt>
                  <dd>{PROFILE.education}</dd>
                </div>
                <div className="ledger-row">
                  <dt>TIMEZONE</dt>
                  <dd>
                    {PROFILE.timezoneLabel} {istTime}
                  </dd>
                </div>
                <div className="ledger-row">
                  <dt>AVAILABILITY</dt>
                  <dd>
                    <MixedTitle text={PROFILE.availability} accentLetters={['O']} />
                  </dd>
                </div>
                <div className="ledger-row">
                  <dt>GITHUB</dt>
                  <dd>{PROFILE.publicReposNote}</dd>
                </div>
              </dl>

              <div className="info-cta-wrap">
                <button
                  type="button"
                  className="cta-flip-button"
                  onClick={() => scrollToSection('work')}
                >
                  <span className="cta-face cta-face-front">
                    VIEW WORK <span className="cta-dot" aria-hidden="true" />
                  </span>
                  <span className="cta-face cta-face-back" aria-hidden="true">
                    CLICK HERE
                  </span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* KINETIC STATEMENT & BIO SECTION */}
        <section id="about" ref={statementRef} className="statement-section">
          <h2 className="statement-headline" aria-label="I build apps that stand out, online and beyond">
            {flatStatementWords.map((line, lIdx) => (
              <span key={lIdx} className="statement-line">
                {line.map((item) => {
                  const threshold = item.idx / totalStatementWords;
                  const lit = !motionEnabled || scrollProgress >= threshold * 0.85;
                  return (
                    <span
                      key={item.idx}
                      className={`statement-word ${lit ? 'is-lit' : ''} ${
                        item.tone === 'cyan'
                          ? 'is-accent'
                          : item.tone === 'crimson'
                            ? 'is-crimson'
                            : ''
                      }`}
                    >
                      {item.tone === 'cyan' ? (
                        <MixedTitle text={item.word} accentLetters={['O']} />
                      ) : (
                        item.word
                      )}{' '}
                    </span>
                  );
                })}
              </span>
            ))}
          </h2>

          <div className="because-grid">
            <div className="because-label-col">
              <h3 className="micro-section-label">BECAUSE</h3>
            </div>
            <div className="because-copy-col">
              <p>{PROFILE.bioLeft}</p>
            </div>
            <div className="because-copy-col">
              <p>{PROFILE.bioRight}</p>
            </div>
          </div>

          <div className="stack-ledger" aria-label="Technical stack">
            {PROFILE.stackGroups.map((group) => (
              <div key={group.label} className="stack-ledger-group">
                <h3 className="stack-ledger-title">{group.label}</h3>
                <p className="stack-ledger-items">{group.items.join('  /  ')}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 3D CURVED WORK SHOWCASE SECTION */}
        <section id="work" className="work-section">
          <div className="work-header">
            <p className="micro-section-label">
              WHAT Y<MixedTitle text="O" accentLetters={['O']} />U&apos;RE HERE F
              <MixedTitle text="O" accentLetters={['O']} />R (I GUESS)
            </p>
            <h2 className="work-giant-heading">
              <MixedTitle text="WORK" accentLetters={['O']} />
            </h2>
          </div>

          <WorkCylinder3D
            projects={PROJECTS}
            motionEnabled={motionEnabled}
            onSelectProject={setSelectedProject}
          />
        </section>
      </main>

      {/* CONTACT 3D MONOGRAM STAGE FOOTER */}
      <footer id="contact" className="contact-footer">
        <div className="contact-top-bar">
          <span className="micro-label">{PROFILE.domainLabel}</span>
          <span className="micro-label">{PROFILE.portfolioLabel}</span>
        </div>

        <div className="contact-stage">
          <div className="contact-left">
            <div className="contact-block">
              <span className="contact-kicker">PHONE</span>
              <div className="contact-action-row">
                <a href={PROFILE.phoneHref} className="contact-link">
                  {PROFILE.phone}
                </a>
                <button
                  type="button"
                  className="mini-copy-btn"
                  onClick={() => handleCopy('Phone number', PROFILE.phone)}
                  aria-label="Copy phone number"
                >
                  {copiedField === 'Phone number' ? 'COPIED' : 'COPY'}
                </button>
              </div>
            </div>

            <div className="contact-block">
              <span className="contact-kicker">MAIL</span>
              <div className="contact-action-row">
                <a href={PROFILE.emailHref} className="contact-link">
                  {PROFILE.email.toUpperCase()}
                </a>
                <button
                  type="button"
                  className="mini-copy-btn"
                  onClick={() => handleCopy('Email address', PROFILE.email)}
                  aria-label="Copy email address"
                >
                  {copiedField === 'Email address' ? 'COPIED' : 'COPY'}
                </button>
              </div>
            </div>
          </div>

          <div className="contact-center-sculpture">
            <div className="contact-studio-glow" aria-hidden="true" />
            <Monogram3D motionEnabled={motionEnabled} />
          </div>

          <div className="contact-right">
            <div className="contact-block">
              <span className="contact-kicker">LINKEDIN</span>
              <a
                href={PROFILE.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className="contact-link"
              >
                {PROFILE.linkedinHandle}
              </a>
            </div>

            <div className="contact-block">
              <span className="contact-kicker">GITHUB</span>
              <a
                href={PROFILE.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="contact-link"
              >
                {PROFILE.githubHandle}
              </a>
            </div>
          </div>
        </div>

        <div className="contact-marquee" aria-hidden="true">
          <div className="contact-marquee-track">
            <span>
              <MixedTitle text="PARTHTHEPALE" accentLetters={['A']} />
              <em className="marquee-accent">.VERCEL.APP</em>
              <em className="marquee-sep"> / </em>
            </span>
            <span>
              <MixedTitle text="PARTHTHEPALE" accentLetters={['A']} />
              <em className="marquee-accent">.VERCEL.APP</em>
              <em className="marquee-sep"> / </em>
            </span>
            <span>
              <MixedTitle text="PARTHTHEPALE" accentLetters={['A']} />
              <em className="marquee-accent">.VERCEL.APP</em>
              <em className="marquee-sep"> / </em>
            </span>
            <span>
              <MixedTitle text="PARTHTHEPALE" accentLetters={['A']} />
              <em className="marquee-accent">.VERCEL.APP</em>
              <em className="marquee-sep"> / </em>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
