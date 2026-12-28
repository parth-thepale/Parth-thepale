import { Fragment, type CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import { PROFILE, PROJECTS, ProjectItem } from './data/portfolio';
import { MixedTitle } from './components/MixedTitle';
import { StaggerText } from './components/StaggerText';
import { StaggerLink } from './components/StaggerLink';
import { EmberTrail } from './components/EmberTrail';
import { MenuOverlay } from './components/MenuOverlay';
import { WorkCylinder3D } from './components/WorkCylinder3D';
import { ProjectModal } from './components/ProjectModal';
import { Monogram3D } from './components/Monogram3D';

const STATEMENT_LINES = [
  ['I', 'BUILD', 'APPS', 'THAT'],
  ['STAND', 'OUT,', 'ONLINE'],
  ['AND', 'BEYOND'],
];

function useRevealInView(threshold = 0.16) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, visible };
}

export function App() {
  const [motionEnabled] = useState(() => {
    if (typeof window !== 'undefined') {
      return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return true;
  });

  const [preloaderDone, setPreloaderDone] = useState(!motionEnabled);
  const [preloaderProgress, setPreloaderProgress] = useState(motionEnabled ? 0 : 100);
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [istTime, setIstTime] = useState('');
  const [navDockedTop, setNavDockedTop] = useState(false);
  const [headerScrollProgress, setHeaderScrollProgress] = useState(0);
  const [heroParallaxY, setHeroParallaxY] = useState(0);
  const [statementProgress, setStatementProgress] = useState(motionEnabled ? 0 : 1);
  const [marqueeSpeedBoost, setMarqueeSpeedBoost] = useState(0);

  const menuBtnRef = useRef<HTMLButtonElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const statementRef = useRef<HTMLElement | null>(null);
  const lastScrollRef = useRef({ y: 0, t: performance.now() });

  const infoReveal = useRevealInView(0.14);
  const becauseReveal = useRevealInView(0.18);
  const workHeadingReveal = useRevealInView(0.2);
  const footerReveal = useRevealInView(0.12);

  // Brief editorial preloader sequence matching tomdekoning.work
  useEffect(() => {
    if (!motionEnabled) {
      setPreloaderProgress(100);
      setPreloaderDone(true);
      return;
    }

    const start = performance.now();
    const duration = 680;
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // Ease out cubic progress
      const eased = 1 - Math.pow(1 - t, 3);
      setPreloaderProgress(eased * 100);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        window.setTimeout(() => setPreloaderDone(true), 120);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [motionEnabled]);

  // Live IST clock for Gurgaon / India timezone row (HH:MM like AMS 13:51)
  useEffect(() => {
    const updateClock = () => {
      try {
        const formatted = new Intl.DateTimeFormat('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(new Date());
        setIstTime(formatted);
      } catch {
        setIstTime('12:00');
      }
    };
    updateClock();
    const id = window.setInterval(updateClock, 15000);
    return () => window.clearInterval(id);
  }, []);

  // Scroll choreography: navbar dock, portrait morph, hero parallax, statement wave, marquee boost
  useEffect(() => {
    let decayTimer = 0;

    const updateOnScroll = () => {
      const y = window.scrollY;
      const vh = window.innerHeight || 900;

      // Dock navbar to top after leaving initial hero fold
      setNavDockedTop(y > Math.min(260, vh * 0.28));

      // Parallax on hero display headline
      setHeroParallaxY(motionEnabled ? Math.min(90, y * 0.1) : 0);

      // Continuous portrait transition across #header (Hero -> #info)
      const headerEl = headerRef.current;
      if (headerEl) {
        const headerHeight = headerEl.offsetHeight;
        const maxMorphScroll = Math.max(1, headerHeight - vh * 1.05);
        const rawMorph = Math.max(0, Math.min(1, y / maxMorphScroll));
        setHeaderScrollProgress(rawMorph);
      }

      // Character-by-character gradient wave across #about headline
      const stEl = statementRef.current;
      if (stEl) {
        const rect = stEl.getBoundingClientRect();
        const rawWave = (vh * 0.85 - rect.top) / (rect.height + vh * 0.22);
        setStatementProgress(motionEnabled ? Math.max(0, Math.min(1, rawWave)) : 1);
      }

      // Subtle marquee scroll-velocity boost
      const now = performance.now();
      const dt = Math.max(16, now - lastScrollRef.current.t);
      const velocity = Math.abs(y - lastScrollRef.current.y) / dt;
      lastScrollRef.current = { y, t: now };
      setMarqueeSpeedBoost(Math.min(1.8, velocity * 0.6));

      window.clearTimeout(decayTimer);
      decayTimer = window.setTimeout(() => setMarqueeSpeedBoost(0), 140);
    };

    updateOnScroll();
    window.addEventListener('scroll', updateOnScroll, { passive: true });
    window.addEventListener('resize', updateOnScroll, { passive: true });
    return () => {
      window.clearTimeout(decayTimer);
      window.removeEventListener('scroll', updateOnScroll);
      window.removeEventListener('resize', updateOnScroll);
    };
  }, [motionEnabled]);

  const scrollToSection = (id: string) => {
    setMenuOpen(false);
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: motionEnabled ? 'smooth' : 'auto' });
    }
  };

  // Pre-index all characters grouped by word so mobile wraps cleanly at word boundaries only
  const statementData = useMemo(() => {
    let charIndex = 0;
    const lines = STATEMENT_LINES.map((words) =>
      words.map((word) => ({
        chars: Array.from(word).map((ch) => ({
          ch,
          idx: charIndex++,
          isAccentO: ch.toUpperCase() === 'O',
        })),
      }))
    );
    return { lines, totalChars: charIndex };
  }, []);

  // Sticky portrait interpolation values (0 = Hero tall center-left, 1 = Info side column)
  const p = headerScrollProgress;
  const portraitScale = 1 - p * 0.12;
  const portraitShiftY = p * 4;
  const portraitZoom = 1.06 - p * 0.06;

  return (
    <div
      className={`site-shell ${preloaderDone ? 'is-loaded' : 'is-preloading'} ${
        motionEnabled ? 'motion-on' : 'motion-paused'
      }`}
    >
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>

      {/* Preloader matching tomdekoning.work */}
      <div className={`preloader ${preloaderDone ? 'is-done' : ''}`} aria-hidden="true">
        <div className="preloader-track">
          <div
            className="preloader-fill"
            style={{ transform: `scaleX(${preloaderProgress / 100})` }}
          />
        </div>
      </div>

      <EmberTrail motionEnabled={motionEnabled} />

      {/* Persistent Fixed Glassmorphic Navbar (docks at bottom on Hero, glides to top on scroll/menu) */}
      <nav
        id="nav"
        className={`navbar ${navDockedTop || menuOpen ? 'is-top' : 'is-bottom'} ${
          preloaderDone ? 'is-visible' : ''
        }`}
        aria-label="Global controls"
      >
        <a
          href="#top"
          className="nav-button is-brand"
          aria-label="Scroll to top"
          onClick={(e) => {
            e.preventDefault();
            scrollToSection('top');
          }}
        >
          <svg viewBox="0 0 32 32" width="22" height="22" aria-hidden="true">
            <path
              d="M8 5H20C24 5 26 7.5 26 11V13C26 16.5 24 19 20 19H14V27H8V5ZM14 10.2V14H19C20.2 14 21 13.2 21 12V11.8C21 10.7 20.2 10.2 19 10.2H14Z"
              fill="currentColor"
            />
          </svg>
        </a>

        <button
          ref={menuBtnRef}
          type="button"
          className={`nav-button is-menu ${menuOpen ? 'is-open' : ''}`}
          aria-expanded={menuOpen}
          aria-controls="site-nav-overlay"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <span className="menu-icon" aria-hidden="true">
            <span className="menu-dot dot-1" />
            <span className="menu-dot dot-2" />
            <span className="menu-dot dot-3" />
            <span className="menu-dot dot-4" />
            <span className="menu-dot dot-center" />
          </span>
          <span className="menu-label">MENU</span>
        </button>
      </nav>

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

      <main id="main-content">
        {/* UNIFIED HEADER SECTION (HERO + CONTINUOUS STICKY PORTRAIT + INFO) */}
        <section id="header" ref={headerRef} className="header-wrapper">
          {/* Continuous Sticky Portrait Sequence Layer */}
          <div className="image-sequence__wrap" aria-hidden="true">
            <div className="image-sequence__sticky">
              <div
                className="portrait-stage-frame"
                style={{
                  '--scroll-dim': p,
                  transform: motionEnabled
                    ? `translate3d(0, ${portraitShiftY}vh, 0) scale(${portraitScale})`
                    : 'none',
                } as CSSProperties}
              >
                <div className="portrait-aura" />
                <img
                  src="/parth-portrait.jpg"
                  alt=""
                  width={900}
                  height={1200}
                  fetchPriority="high"
                  className="portrait-stage-img"
                  style={{
                    transform: motionEnabled ? `scale(${portraitZoom})` : 'none',
                  }}
                />
                <div className="portrait-stage-glaze" />
              </div>
            </div>
          </div>

          {/* HERO VIEWPORT */}
          <div id="top" className="section__header padding-global">
            <div className="header-top">
              <span className="micro-label reveal-item reveal-delay-1">
                {PROFILE.domainLabel}
              </span>
              <span className="micro-label reveal-item reveal-delay-2">
                <MixedTitle text={PROFILE.portfolioLabel} accentLetters={['O']} />
              </span>
            </div>

            <div className="header-bottom">
              <div className="header-intro__wrap">
                <span className="micro-label hide-mobile-landscape reveal-item reveal-delay-2">
                  HI THERE
                </span>

                <div className="header-text-wrapper reveal-item reveal-delay-3">
                  <svg
                    className="star-icon"
                    viewBox="0 0 40 40"
                    width="30"
                    height="30"
                    aria-hidden="true"
                  >
                    <path
                      d="M20 1L22.2 16.5L35 7.5L24.2 18.8L39 20L24.2 21.2L35 32.5L22.2 23.5L20 39L17.8 23.5L5 32.5L15.8 21.2L1 20L15.8 18.8L5 7.5L17.8 16.5Z"
                      fill="currentColor"
                    />
                  </svg>
                  <p className="hero-tagline">{PROFILE.heroTagline}</p>
                </div>
              </div>

              <div className={`line ${preloaderDone ? 'is-drawn' : ''}`} />

              <h1
                className="hero-wordmark"
                style={{
                  transform: motionEnabled
                    ? `translate3d(0, ${-heroParallaxY}px, 0)`
                    : 'none',
                }}
              >
                <span className="hero-wordmark-primary">
                  <StaggerText
                    text="PARTHTHEPALE"
                    accentLetters={['A']}
                    revealed={preloaderDone}
                    delayMs={140}
                    stepMs={22}
                  />
                </span>
                <span className="hero-wordmark-accent">
                  <StaggerText
                    text=".DEV"
                    accentLetters={[]}
                    revealed={preloaderDone}
                    delayMs={380}
                    stepMs={32}
                  />
                </span>
              </h1>
            </div>
          </div>

          {/* INFO / ABOUT SPECS SECTION */}
          <div
            id="info"
            ref={infoReveal.ref}
            className={`section__info padding-global ${
              infoReveal.visible ? 'in-view' : ''
            }`}
          >
            <div className="info-layout">
              <div className="info-label-col">
                <h2 className="micro-label reveal-up">
                  <MixedTitle text="ABOUT" accentLetters={['O']} />
                </h2>
              </div>

              {/* Column reserved for the continuous sticky portrait */}
              <div className="info-portrait-spacer" aria-hidden="true" />

              <div className="info-ledger-col">
                <dl className="ledger-list">
                  {[
                    {
                      term: 'FOCUS',
                      val: 'FULL-STACK WEB, DEVELOPER TOOLS & AI WORKFLOWS',
                      accents: [],
                    },
                    {
                      term: 'EDUCATION',
                      val: PROFILE.education,
                      accents: ['O'],
                    },
                    {
                      term: 'TIMEZONE',
                      val: `${PROFILE.timezoneLabel} ${istTime}`,
                      accents: [],
                    },
                    {
                      term: 'AVAILABILITY',
                      val: PROFILE.availability,
                      accents: ['O'],
                    },
                    {
                      term: 'GITHUB',
                      val: PROFILE.publicReposNote,
                      accents: ['O'],
                    },
                  ].map((row, idx) => (
                    <div
                      key={row.term}
                      className="stats-wrapper"
                      style={{ transitionDelay: `${idx * 70}ms` }}
                    >
                      <div
                        className={`line is-top ${infoReveal.visible ? 'is-drawn' : ''}`}
                        style={{ transitionDelay: `${idx * 70}ms` }}
                      />
                      <dt>
                        <MixedTitle text={row.term} accentLetters={['O']} />
                      </dt>
                      <dd>
                        <MixedTitle text={row.val} accentLetters={row.accents} />
                      </dd>
                    </div>
                  ))}
                </dl>

                <div className="info-cta-wrap reveal-up" style={{ transitionDelay: '360ms' }}>
                  <a
                    href="#work"
                    className="button-097"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection('work');
                    }}
                  >
                    <span className="button-097__text">
                      VIEW <MixedTitle text="WORK" accentLetters={['O']} />
                    </span>
                    <span className="button-097__dot" aria-hidden="true" />
                    <span className="button-097__hover" aria-hidden="true">
                      CLICK HERE
                    </span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: GRADIENT WAVE STATEMENT & BECAUSE BIO */}
        <section id="about" ref={statementRef} className="section__about padding-global">
          <div className="padding-xxhuge">
            <h2
              className="heading-2"
              aria-label="I build apps that stand out, online and beyond"
            >
              {statementData.lines.map((words, lIdx) => (
                <span key={lIdx} className="statement-line">
                  {words.map((wordObj, wIdx) => (
                    <Fragment key={wIdx}>
                      <span className="word-nowrap">
                        {wordObj.chars.map((item) => {
                          const waveHead =
                            statementProgress * (statementData.totalChars + 10) - 3;
                          const distFromHead = item.idx - waveHead;

                          let toneClass = 'is-dim';
                          if (distFromHead < -5) {
                            toneClass = 'is-cream';
                          } else if (distFromHead <= 0) {
                            toneClass = 'is-wave-orange';
                          }

                          return (
                            <span
                              key={item.idx}
                              className={`wave-char ${toneClass} ${
                                item.isAccentO ? 'mixed-serif-glyph' : ''
                              }`}
                            >
                              {item.ch}
                            </span>
                          );
                        })}
                      </span>
                      {wIdx < words.length - 1 ? ' ' : null}
                    </Fragment>
                  ))}
                </span>
              ))}
            </h2>

            <div
              ref={becauseReveal.ref}
              className={`because-block ${becauseReveal.visible ? 'in-view' : ''}`}
            >
              <div className={`line ${becauseReveal.visible ? 'is-drawn' : ''}`} />
              <div className="because-grid">
                <div className="because-label-col">
                  <h3 className="micro-label reveal-up">BECAUSE</h3>
                </div>
                <div className="because-copy-col reveal-up" style={{ transitionDelay: '90ms' }}>
                  <p>{PROFILE.bioLeft}</p>
                </div>
                <div className="because-copy-col reveal-up" style={{ transitionDelay: '170ms' }}>
                  <p>{PROFILE.bioRight}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: WORK HEADING */}
        <section
          ref={workHeadingReveal.ref}
          className={`section__work-heading padding-global ${
            workHeadingReveal.visible ? 'in-view' : ''
          }`}
        >
          <p className="micro-label reveal-up">
            WHAT <MixedTitle text="YOU'RE" accentLetters={['O']} /> HERE{' '}
            <MixedTitle text="FOR" accentLetters={['O']} /> (I GUESS)
          </p>
          <h2 className="heading-extreme">
            <StaggerText
              text="WORK"
              accentLetters={['O']}
              revealed={workHeadingReveal.visible}
              delayMs={90}
              stepMs={55}
            />
          </h2>
        </section>

        {/* SECTION 4: 3D CURVED GLASS CAROUSEL */}
        <section id="work" className="section__work-carousel">
          <WorkCylinder3D
            projects={PROJECTS}
            motionEnabled={motionEnabled}
            onSelectProject={setSelectedProject}
          />
        </section>
      </main>

      {/* SECTION 5: FOOTER WITH OBSIDIAN 3D MONOGRAM & MARQUEE */}
      <footer
        id="contact"
        ref={footerReveal.ref}
        className={`section-footer ${footerReveal.visible ? 'in-view' : ''}`}
      >
        <div className="footer-gradient" aria-hidden="true" />

        <div className="footer-base">
          <div className="footer-top-bar padding-global">
            <span className="micro-label reveal-up">{PROFILE.domainLabel}</span>
            <span className="micro-label reveal-up" style={{ transitionDelay: '80ms' }}>
              <MixedTitle text={PROFILE.portfolioLabel} accentLetters={['O']} />
            </span>
          </div>

          <div className="footer-sculpture-stage">
            <Monogram3D motionEnabled={motionEnabled} />
          </div>

          <div className="footer-last">
            <div className="footer-contacts padding-global">
              <div className="footer-contacts-left reveal-up">
                <div className="footer-contact-group">
                  <span className="contact-kicker">
                    <MixedTitle text="PHONE" accentLetters={['O']} />
                  </span>
                  <StaggerLink
                    href={PROFILE.phoneHref}
                    text={PROFILE.phone}
                    accentLetters={[]}
                    className="footer-contact-link"
                  />
                </div>
                <div className="footer-contact-group">
                  <span className="contact-kicker">MAIL</span>
                  <StaggerLink
                    href={PROFILE.emailHref}
                    text={PROFILE.email.toUpperCase()}
                    accentLetters={['O']}
                    className="footer-contact-link"
                  />
                </div>
              </div>

              <div
                className="footer-contacts-right reveal-up"
                style={{ transitionDelay: '100ms' }}
              >
                <div className="footer-contact-group">
                  <span className="contact-kicker">LINKEDIN</span>
                  <StaggerLink
                    href={PROFILE.linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    text={PROFILE.linkedinHandle}
                    accentLetters={[]}
                    className="footer-contact-link"
                  />
                </div>
                <div className="footer-contact-group">
                  <span className="contact-kicker">GITHUB</span>
                  <StaggerLink
                    href={PROFILE.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    text={PROFILE.githubHandle}
                    accentLetters={[]}
                    className="footer-contact-link"
                  />
                </div>
              </div>
            </div>

            <div className="padding-global footer-line-wrap">
              <div className={`line ${footerReveal.visible ? 'is-drawn' : ''}`} />
            </div>

            <div className="marquee-advanced" aria-hidden="true">
              <div
                className="marquee-track"
                style={{
                  animationDuration: `${Math.max(8, 19 - marqueeSpeedBoost * 4)}s`,
                }}
              >
                {[0, 1, 2, 3].map((copy) => (
                  <span key={copy} className="marquee-text">
                    <MixedTitle text="PARTHTHEPALE" accentLetters={['A']} />
                    <span className="text-color-orange">.DEV</span>
                    <span className="marquee-gap">&nbsp;&nbsp;</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
