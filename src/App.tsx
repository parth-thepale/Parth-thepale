import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { PROFILE, PROJECTS, ProjectItem, RESUME_HIGHLIGHTS } from './data/portfolio';
import { SIGNATURE_PATH_D, SIGNATURE_VIEWBOX } from './data/signatureMark';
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

function useRevealInView<T extends HTMLElement = HTMLElement>(threshold = 0.16) {
  const ref = useRef<T | null>(null);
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [istTime, setIstTime] = useState('');
  const [navDockedTop, setNavDockedTop] = useState(false);

  const menuBtnRef = useRef<HTMLButtonElement | null>(null);
  const preloaderFillRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const portraitFrameRef = useRef<HTMLDivElement | null>(null);
  const portraitImgRef = useRef<HTMLImageElement | null>(null);
  const heroWordmarkRef = useRef<HTMLHeadingElement | null>(null);
  const statementRef = useRef<HTMLElement | null>(null);
  const waveCharRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const waveToneCacheRef = useRef<string[]>([]);
  const workHeadingRef = useRef<HTMLElement | null>(null);
  const workHeadingTitleRef = useRef<HTMLHeadingElement | null>(null);
  const marqueeTrackRef = useRef<HTMLDivElement | null>(null);
  const lastScrollRef = useRef({ y: 0, t: performance.now() });
  const targetScrollRef = useRef(0);
  const currentScrollRef = useRef(0);
  const smoothScrollRafRef = useRef(0);
  const isDrivingScrollRef = useRef(false);
  const lastDrivenYRef = useRef(0);
  const prevDrivenYRef = useRef(0);
  const overlayOpenRef = useRef(false);
  overlayOpenRef.current = menuOpen || Boolean(selectedProject);

  const infoReveal = useRevealInView<HTMLDivElement>(0.14);
  const becauseReveal = useRevealInView<HTMLDivElement>(0.18);
  const workHeadingReveal = useRevealInView<HTMLElement>(0.2);
  const resumeReveal = useRevealInView<HTMLElement>(0.14);
  const footerReveal = useRevealInView<HTMLElement>(0.12);
  const driveScrollToRef = useRef<(destY: number) => void>(() => {});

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

  // Brief editorial preloader sequence matching tomdekoning.work
  useEffect(() => {
    if (!motionEnabled) {
      if (preloaderFillRef.current) {
        preloaderFillRef.current.style.transform = 'scaleX(1)';
      }
      setPreloaderDone(true);
      return;
    }

    const start = performance.now();
    const duration = 680;
    let rafId = 0;
    let doneTimer = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      if (preloaderFillRef.current) {
        preloaderFillRef.current.style.transform = `scaleX(${eased.toFixed(4)})`;
      }
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        doneTimer = window.setTimeout(() => setPreloaderDone(true), 120);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(doneTimer);
    };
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

  // Smooth damped inertial scroll + zero-rerender DOM scroll choreography
  useEffect(() => {
    let marqueeBoostCurrent = 0;
    let marqueeBoostTarget = 0;
    let marqueeDecayRaf = 0;
    let lastMarqueeTime = performance.now();

    const syncMarqueePlayback = () => {
      const track = marqueeTrackRef.current;
      if (!track || !motionEnabled) return;
      const anim = track.getAnimations?.()[0];
      if (!anim) return;
      anim.playbackRate = 1 + marqueeBoostCurrent * 0.4;
    };

    const stepMarqueeDecay = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastMarqueeTime) * 0.001));
      lastMarqueeTime = now;
      marqueeBoostTarget *= Math.exp(-9.5 * dt);
      if (marqueeBoostTarget < 0.005) marqueeBoostTarget = 0;
      const lerp = 1 - Math.exp(-10 * dt);
      marqueeBoostCurrent += (marqueeBoostTarget - marqueeBoostCurrent) * lerp;

      if (marqueeBoostCurrent < 0.005 && marqueeBoostTarget === 0) {
        marqueeBoostCurrent = 0;
        syncMarqueePlayback();
        marqueeDecayRaf = 0;
        return;
      }

      syncMarqueePlayback();
      marqueeDecayRaf = requestAnimationFrame(stepMarqueeDecay);
    };

    const updateScrollEffects = (y: number) => {
      const vh = window.innerHeight || 900;

      // Dock navbar to top after leaving initial hero fold
      const shouldDock = y > Math.min(260, vh * 0.28);
      setNavDockedTop((prev) => (prev === shouldDock ? prev : shouldDock));

      // Parallax on hero display headline
      if (heroWordmarkRef.current) {
        const heroY = motionEnabled ? Math.min(96, y * 0.11) : 0;
        heroWordmarkRef.current.style.transform = motionEnabled
          ? `translate3d(0, ${-heroY.toFixed(2)}px, 0)`
          : 'none';
      }

      // Continuous portrait transition across #header (Hero -> #info)
      const headerEl = headerRef.current;
      const frameEl = portraitFrameRef.current;
      const imgEl = portraitImgRef.current;
      if (headerEl && frameEl && imgEl) {
        const headerHeight = headerEl.offsetHeight;
        const maxMorphScroll = Math.max(1, headerHeight - vh * 1.05);
        const rawMorph = Math.max(0, Math.min(1, y / maxMorphScroll));
        frameEl.style.setProperty('--scroll-dim', rawMorph.toFixed(4));
        if (motionEnabled) {
          const portraitScale = 1 - rawMorph * 0.12;
          const portraitShiftY = rawMorph * 4;
          const portraitZoom = 1.06 - rawMorph * 0.06;
          frameEl.style.transform = `translate3d(0, ${portraitShiftY.toFixed(3)}vh, 0) scale(${portraitScale.toFixed(4)})`;
          imgEl.style.transform = `scale(${portraitZoom.toFixed(4)})`;
        } else {
          frameEl.style.transform = 'none';
          imgEl.style.transform = 'none';
        }
      }

      // Character-by-character gradient wave across #about headline
      const stEl = statementRef.current;
      if (stEl) {
        let waveProgress = 1;
        if (motionEnabled) {
          const rect = stEl.getBoundingClientRect();
          const rawWave = (vh * 0.85 - rect.top) / (rect.height + vh * 0.22);
          waveProgress = Math.max(0, Math.min(1, rawWave));
        }
        const waveHead = waveProgress * (statementData.totalChars + 10) - 3;
        const chars = waveCharRefs.current;
        const prevTones = waveToneCacheRef.current;
        for (let i = 0; i < statementData.totalChars; i++) {
          const el = chars[i];
          if (!el) continue;
          const distFromHead = i - waveHead;
          const nextTone =
            distFromHead < -5 ? 'is-cream' : distFromHead <= 0 ? 'is-wave-orange' : 'is-dim';
          if (prevTones[i] !== nextTone) {
            el.classList.remove('is-dim', 'is-wave-orange', 'is-cream');
            el.classList.add(nextTone);
            prevTones[i] = nextTone;
          }
        }
      }

      // Subtle floating depth on giant WORK heading
      const workEl = workHeadingRef.current;
      if (workHeadingTitleRef.current) {
        if (workEl && motionEnabled) {
          const rect = workEl.getBoundingClientRect();
          const centered = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
          const workY = Math.max(-36, Math.min(36, centered * 28));
          workHeadingTitleRef.current.style.transform = `translate3d(0, ${workY.toFixed(2)}px, 0)`;
        } else {
          workHeadingTitleRef.current.style.transform = 'none';
        }
      }

      // Marquee scroll-velocity playback boost without resetting animation phase
      const now = performance.now();
      const dt = Math.max(16, now - lastScrollRef.current.t);
      const velocity = Math.abs(y - lastScrollRef.current.y) / dt;
      lastScrollRef.current = { y, t: now };
      const boost = Math.min(2.2, velocity * 0.72);
      if (boost > marqueeBoostTarget) {
        marqueeBoostTarget = boost;
      }
      if (motionEnabled && marqueeBoostTarget > 0.01 && !marqueeDecayRaf) {
        lastMarqueeTime = now;
        marqueeDecayRaf = requestAnimationFrame(stepMarqueeDecay);
      }
    };

    const getMaxScroll = () =>
      Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    let lastStepTime = performance.now();
    const runSmoothScroll = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastStepTime) * 0.001));
      lastStepTime = now;

      const target = Math.max(0, Math.min(getMaxScroll(), targetScrollRef.current));
      targetScrollRef.current = target;

      // Editorial damped inertia (~135ms lag feel matching Locomotive Scroll)
      const factor = 1 - Math.exp(-7.4 * dt);
      const next = currentScrollRef.current + (target - currentScrollRef.current) * factor;
      const diff = Math.abs(target - next);

      if (diff < 0.35) {
        prevDrivenYRef.current = lastDrivenYRef.current;
        currentScrollRef.current = target;
        lastDrivenYRef.current = target;
        window.scrollTo({ top: target, behavior: 'instant' as ScrollBehavior });
        updateScrollEffects(target);
        isDrivingScrollRef.current = false;
        smoothScrollRafRef.current = 0;
        return;
      }

      prevDrivenYRef.current = lastDrivenYRef.current;
      currentScrollRef.current = next;
      lastDrivenYRef.current = next;
      window.scrollTo({ top: next, behavior: 'instant' as ScrollBehavior });
      updateScrollEffects(next);
      smoothScrollRafRef.current = requestAnimationFrame(runSmoothScroll);
    };

    const ensureSmoothLoop = () => {
      if (smoothScrollRafRef.current) return;
      isDrivingScrollRef.current = true;
      lastStepTime = performance.now();
      smoothScrollRafRef.current = requestAnimationFrame(runSmoothScroll);
    };

    driveScrollToRef.current = (destY: number) => {
      if (!isDrivingScrollRef.current) {
        currentScrollRef.current = window.scrollY;
        lastDrivenYRef.current = window.scrollY;
        prevDrivenYRef.current = window.scrollY;
      }
      targetScrollRef.current = Math.max(0, Math.min(getMaxScroll(), destY));
      ensureSmoothLoop();
    };

    const onWheel = (e: WheelEvent) => {
      if (!motionEnabled || overlayOpenRef.current) return;
      if (e.ctrlKey || e.metaKey) return;

      const targetEl = e.target instanceof Element ? e.target : null;
      if (targetEl?.closest('.project-modal-panel, .menu-overlay')) return;
      if (
        targetEl?.closest('.glass-carousel__canvas') &&
        Math.abs(e.deltaX) > Math.abs(e.deltaY)
      ) {
        return;
      }

      let deltaY = e.deltaY;
      if (e.deltaMode === 1) deltaY *= 36;
      else if (e.deltaMode === 2) deltaY *= window.innerHeight * 0.85;
      if (Math.abs(deltaY) < 0.01) return;

      e.preventDefault();
      if (!isDrivingScrollRef.current) {
        currentScrollRef.current = window.scrollY;
        targetScrollRef.current = window.scrollY;
        lastDrivenYRef.current = window.scrollY;
        prevDrivenYRef.current = window.scrollY;
      }
      targetScrollRef.current = Math.max(
        0,
        Math.min(getMaxScroll(), targetScrollRef.current + deltaY)
      );
      ensureSmoothLoop();
    };

    const onNativeScroll = () => {
      const y = window.scrollY;
      // Tolerate 1-frame async scroll event lag from programmatic window.scrollTo
      const matchesDriven =
        Math.abs(y - lastDrivenYRef.current) <= 12 ||
        Math.abs(y - prevDrivenYRef.current) <= 12;
      if (!isDrivingScrollRef.current || !matchesDriven) {
        if (smoothScrollRafRef.current) {
          cancelAnimationFrame(smoothScrollRafRef.current);
          smoothScrollRafRef.current = 0;
        }
        isDrivingScrollRef.current = false;
        currentScrollRef.current = y;
        targetScrollRef.current = y;
        updateScrollEffects(y);
      }
    };

    const onResize = () => {
      targetScrollRef.current = Math.min(getMaxScroll(), targetScrollRef.current);
      updateScrollEffects(window.scrollY);
    };

    currentScrollRef.current = window.scrollY;
    targetScrollRef.current = window.scrollY;
    lastDrivenYRef.current = window.scrollY;
    prevDrivenYRef.current = window.scrollY;
    updateScrollEffects(window.scrollY);

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('scroll', onNativeScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      if (marqueeDecayRaf) cancelAnimationFrame(marqueeDecayRaf);
      if (smoothScrollRafRef.current) cancelAnimationFrame(smoothScrollRafRef.current);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('scroll', onNativeScroll);
      window.removeEventListener('resize', onResize);
    };
  }, [motionEnabled, statementData.totalChars]);

  const scrollToSection = (id: string) => {
    setMenuOpen(false);
    const targetEl = document.getElementById(id);
    if (!targetEl) return;

    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const destY =
      id === 'top'
        ? 0
        : Math.max(0, Math.min(maxScroll, targetEl.getBoundingClientRect().top + window.scrollY));

    if (!motionEnabled) {
      window.scrollTo({ top: destY, behavior: 'auto' });
      return;
    }

    driveScrollToRef.current(destY);
  };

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
            ref={preloaderFillRef}
            className="preloader-fill"
            style={{ transform: motionEnabled ? 'scaleX(0)' : 'scaleX(1)' }}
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
          <svg
            viewBox={SIGNATURE_VIEWBOX}
            className="nav-brand-svg"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d={SIGNATURE_PATH_D}
              fill="currentColor"
              stroke="currentColor"
              strokeWidth="12"
              strokeLinejoin="round"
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
              <div ref={portraitFrameRef} className="portrait-stage-frame">
                <div className="portrait-aura" />
                <img
                  ref={portraitImgRef}
                  src="/parth-portrait.jpg"
                  alt=""
                  width={900}
                  height={1200}
                  fetchPriority="high"
                  className="portrait-stage-img"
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

              <h1 ref={heroWordmarkRef} className="hero-wordmark">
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
                        {wordObj.chars.map((item) => (
                          <span
                            key={item.idx}
                            ref={(el) => {
                              waveCharRefs.current[item.idx] = el;
                            }}
                            className={`wave-char ${motionEnabled ? 'is-dim' : 'is-cream'} ${
                              item.isAccentO ? 'mixed-serif-glyph' : ''
                            }`}
                          >
                            {item.ch}
                          </span>
                        ))}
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
          ref={(node) => {
            workHeadingReveal.ref.current = node;
            workHeadingRef.current = node;
          }}
          className={`section__work-heading padding-global ${
            workHeadingReveal.visible ? 'in-view' : ''
          }`}
        >
          <p className="micro-label reveal-up">
            WHAT <MixedTitle text="YOU'RE" accentLetters={['O']} /> HERE{' '}
            <MixedTitle text="FOR" accentLetters={['O']} /> (I GUESS)
          </p>
          <h2 ref={workHeadingTitleRef} className="heading-extreme">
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

        {/* SECTION 4.5: RESUME PDF DOWNLOAD */}
        <section
          id="resume"
          ref={resumeReveal.ref}
          className={`section__resume padding-global ${
            resumeReveal.visible ? 'in-view' : ''
          }`}
        >
          <div className={`line ${resumeReveal.visible ? 'is-drawn' : ''}`} />
          <div className="resume-grid">
            <div className="resume-intro-col">
              <h2 className="micro-label reveal-up">
                <MixedTitle text="RESUME" accentLetters={[]} />
              </h2>
              <h3 className="resume-title reveal-up" style={{ transitionDelay: '70ms' }}>
                <MixedTitle text="FULL DOSSIER" accentLetters={['O']} />
              </h3>
              <p className="resume-copy reveal-up" style={{ transitionDelay: '140ms' }}>
                {PROFILE.resumeSummary}
              </p>
              <div className="resume-actions reveal-up" style={{ transitionDelay: '210ms' }}>
                <a
                  href={PROFILE.resumeUrl}
                  download={PROFILE.resumeFileName}
                  className="button-097"
                >
                  <span className="button-097__text">
                    <MixedTitle text="DOWNLOAD PDF" accentLetters={['O']} />
                  </span>
                  <span className="button-097__dot" aria-hidden="true" />
                  <span className="button-097__hover" aria-hidden="true">
                    GET RESUME
                  </span>
                </a>

                <StaggerLink
                  href={PROFILE.resumeUrl}
                  target="_blank"
                  rel="noreferrer"
                  text="OPEN IN NEW TAB"
                  accentLetters={['O']}
                  className="resume-open-link"
                />
              </div>
            </div>

            <div className="resume-ledger-col">
              <dl className="ledger-list">
                {RESUME_HIGHLIGHTS.map((row, idx) => (
                  <div
                    key={row.term}
                    className="stats-wrapper"
                    style={{ transitionDelay: `${idx * 70}ms` }}
                  >
                    <div
                      className={`line is-top ${resumeReveal.visible ? 'is-drawn' : ''}`}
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
            </div>
          </div>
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
              <div ref={marqueeTrackRef} className="marquee-track">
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
