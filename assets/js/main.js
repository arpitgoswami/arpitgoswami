/* =========================================================
   Arpit Goswami / signal / monument
   Vanilla control layer + GSAP ScrollTrigger + Lenis
   ========================================================= */

(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = Boolean(window.gsap);
  const hasScrollTrigger = Boolean(window.ScrollTrigger);
  let lenis = null;

  /* ---------- header state ---------- */
  const head = document.querySelector('[data-head]');
  const updateHead = () => {
    if (!head) return;
    head.classList.toggle('is-scrolled', window.scrollY > 12);
  };
  updateHead();
  window.addEventListener('scroll', updateHead, { passive: true });

  /* ---------- menu ---------- */
  const menu = document.querySelector('[data-menu]');
  const menuToggle = document.querySelector('[data-menu-toggle]');
  const menuClose = document.querySelector('[data-menu-close]');
  let menuReturnFocus = null;

  const focusable = () => {
    if (!menu) return [];
    return [...menu.querySelectorAll('a[href], button:not([disabled])')].filter((el) => el.offsetParent !== null);
  };

  const setMenu = (open) => {
    if (!menu || !menuToggle) return;
    menu.hidden = !open;
    menuToggle.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
    if (lenis) open ? lenis.stop() : lenis.start();

    if (open) {
      menuReturnFocus = document.activeElement && document.activeElement !== document.body
        ? document.activeElement
        : menuToggle;
      const first = focusable()[0];
      if (first) first.focus();
    } else if (menuReturnFocus) {
      menuReturnFocus.focus();
      menuReturnFocus = null;
    }
  };

  menuToggle?.addEventListener('click', () => setMenu(true));
  menuClose?.addEventListener('click', () => setMenu(false));
  menu?.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', () => setMenu(false));
  });

  document.addEventListener('keydown', (event) => {
    if (!menu || menu.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      setMenu(false);
      return;
    }
    if (event.key !== 'Tab') return;
    const items = focusable();
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 800 && menu && !menu.hidden) setMenu(false);
  });

  /* ---------- smooth scroll and anchors ---------- */
  if (hasGsap && !reduce) {
    if (hasScrollTrigger) window.gsap.registerPlugin(window.ScrollTrigger);
    if (window.Lenis) {
      lenis = new window.Lenis({
        duration: 1.05,
        smoothWheel: true,
        smoothTouch: false,
        wheelMultiplier: 0.9,
      });
      if (hasScrollTrigger) lenis.on('scroll', window.ScrollTrigger.update);
      window.gsap.ticker.add((time) => lenis.raf(time * 1000));
      window.gsap.ticker.lagSmoothing(0);
    }
  }

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const id = link.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector(id);
      if (!target) return;
      event.preventDefault();
      if (menu && !menu.hidden) setMenu(false);
      const offset = -88;

      if (lenis) {
        lenis.scrollTo(target, { offset, duration: 1.15 });
      } else {
        const top = target.getBoundingClientRect().top + window.scrollY + offset;
        window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
      }

      if (history.pushState) history.pushState(null, '', id);
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    });
  });

  /* ---------- fit the monument names to the frame ---------- */
  const fitTargets = [...document.querySelectorAll('[data-fit]')];
  let fitFrame = 0;
  const fitType = () => {
    fitTargets.forEach((root) => {
      const lines = [...root.querySelectorAll('[data-fit-line]')];
      if (!lines.length) return;
      root.style.fontSize = '';
      const available = root.clientWidth;
      if (!available) return;
      const base = parseFloat(window.getComputedStyle(root).fontSize);
      let widest = 0;
      lines.forEach((line) => {
        widest = Math.max(widest, line.getBoundingClientRect().width);
      });
      if (!widest) return;
      const next = base * (available / widest) * 0.998;
      root.style.fontSize = `${next}px`;
    });
  };
  const scheduleFit = () => {
    window.cancelAnimationFrame(fitFrame);
    fitFrame = window.requestAnimationFrame(fitType);
  };
  fitType();
  if (document.fonts?.ready) document.fonts.ready.then(fitType);
  window.addEventListener('load', fitType);
  window.addEventListener('resize', scheduleFit, { passive: true });
  if ('ResizeObserver' in window) {
    const fitObserver = new ResizeObserver(scheduleFit);
    fitTargets.forEach((root) => fitObserver.observe(root.parentElement || root));
  }

  /* ---------- active project / held frame ---------- */
  const projectLinks = [...document.querySelectorAll('[data-project]')];
  const workImage = document.querySelector('[data-work-image]');
  let activeProject = null;

  const preloadProjects = () => {
    projectLinks.forEach((link) => {
      const src = link.dataset.image;
      if (!src) return;
      const image = new Image();
      image.src = src;
    });
  };
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(preloadProjects, { timeout: 2500 });
  } else {
    window.setTimeout(preloadProjects, 900);
  }

  const setProject = (link) => {
    if (!link || link === activeProject) return;
    activeProject = link;
    projectLinks.forEach((item) => item.classList.toggle('is-active', item === link));

    const nextSource = link.dataset.image;
    if (!workImage || !nextSource || workImage.getAttribute('src') === nextSource) return;

    if (hasGsap && !reduce) {
      window.gsap.killTweensOf(workImage);
      window.gsap.to(workImage, {
        opacity: 0,
        duration: 0.16,
        ease: 'power1.out',
        onComplete: () => {
          workImage.src = nextSource;
          window.gsap.to(workImage, { opacity: 1, duration: 0.36, ease: 'power2.out' });
        },
      });
    } else {
      workImage.src = nextSource;
    }
  };

  projectLinks.forEach((link) => {
    link.addEventListener('pointerenter', () => setProject(link));
    link.addEventListener('focus', () => setProject(link));
  });

  let workTick = false;
  const updateProjectOnScroll = () => {
    if (workTick) return;
    workTick = true;
    window.requestAnimationFrame(() => {
      const middle = window.innerHeight / 2;
      let closest = null;
      let distance = Infinity;
      projectLinks.forEach((link) => {
        const box = link.getBoundingClientRect();
        if (box.bottom < 0 || box.top > window.innerHeight) return;
        const centre = box.top + box.height / 2;
        const nextDistance = Math.abs(centre - middle);
        if (nextDistance < distance) {
          distance = nextDistance;
          closest = link;
        }
      });
      if (closest) setProject(closest);
      workTick = false;
    });
  };
  window.addEventListener('scroll', updateProjectOnScroll, { passive: true });
  if (projectLinks.length) setProject(projectLinks[0]);

  /* ---------- split section headings ---------- */
  const splitHeading = (heading) => {
    if (!heading || heading.dataset.splitDone === 'true') return [];
    const source = heading.textContent.trim().replace(/\s+/g, ' ');
    if (!source) return [];

    heading.setAttribute('aria-label', source);
    heading.textContent = '';

    const words = source.split(' ');
    words.forEach((word, index) => {
      const outer = document.createElement('span');
      outer.className = 'split-word';
      outer.setAttribute('aria-hidden', 'true');
      const inner = document.createElement('span');
      inner.className = 'split-word__inner';
      inner.textContent = word;
      outer.appendChild(inner);
      heading.appendChild(outer);
      if (index < words.length - 1) heading.appendChild(document.createTextNode(' '));
    });

    heading.dataset.splitDone = 'true';
    return [...heading.querySelectorAll('.split-word__inner')];
  };

  /* ---------- scroll reveals ---------- */
  const revealItems = [...document.querySelectorAll('[data-reveal]')];
  const splitHeadings = [...document.querySelectorAll('[data-split]')];

  if (hasGsap && hasScrollTrigger && !reduce) {
    const gsap = window.gsap;
    window.ScrollTrigger.config({ once: true });

    splitHeadings.forEach((heading) => {
      const words = splitHeading(heading);
      if (!words.length) return;
      gsap.from(words, {
        yPercent: 110,
        duration: 0.9,
        ease: 'power4.out',
        stagger: 0.055,
        scrollTrigger: {
          trigger: heading,
          start: 'top 86%',
          once: true,
        },
      });
    });

    revealItems.forEach((item) => {
      if (splitHeadings.includes(item)) return;
      if (item.classList.contains('shutter')) {
        gsap.fromTo(
          item,
          { clipPath: 'inset(0 0 100% 0)' },
          {
            clipPath: 'inset(0 0 0% 0)',
            duration: 1.15,
            ease: 'power3.inOut',
            scrollTrigger: { trigger: item, start: 'top 84%', once: true },
          }
        );
        const image = item.querySelector('img');
        if (image) {
          gsap.fromTo(
            image,
            { scale: 1.08 },
            {
              scale: 1,
              duration: 1.4,
              ease: 'power3.out',
              scrollTrigger: { trigger: item, start: 'top 84%', once: true },
            }
          );
        }
      } else {
        gsap.from(item, {
          y: 22,
          opacity: 0,
          duration: 0.8,
          ease: 'power3.out',
          scrollTrigger: { trigger: item, start: 'top 88%', once: true },
        });
      }
    });

    window.addEventListener('load', () => window.ScrollTrigger.refresh());
    if (document.fonts?.ready) document.fonts.ready.then(() => window.ScrollTrigger.refresh());
  }

  /* ---------- cleanup hooks for future sections ---------- */
  window.addEventListener('pagehide', () => {
    if (lenis) lenis.destroy();
    if (hasScrollTrigger) window.ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
  });
})();
