(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ───────── 1. Scroll Progress Hairline & Sticky Topbar ───────── */
  const scrollProgress = document.getElementById('scrollProgress');
  const topbar = document.getElementById('topbar');
  const timeline = document.getElementById('timeline');
  const timelineFill = document.getElementById('timelineFill');

  const updateScrollEffects = () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;

    if (scrollProgress) {
      scrollProgress.style.width = `${progress}%`;
    }

    if (topbar) {
      topbar.classList.toggle('is-scrolled', scrollTop > 24);
    }

    // Dynamic ruby spine fill inside Experience timeline
    if (timeline && timelineFill) {
      const rect = timeline.getBoundingClientRect();
      const viewportAnchor = window.innerHeight * 0.62;
      const filled = Math.max(0, Math.min(rect.height, viewportAnchor - rect.top));
      const pct = rect.height > 0 ? (filled / rect.height) * 100 : 0;
      timelineFill.style.height = `${pct}%`;
    }
  };

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(() => {
        updateScrollEffects();
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });
  updateScrollEffects();

  /* ───────── 3. Scroll-Triggered Reveals ───────── */
  const revealEls = document.querySelectorAll('.reveal');
  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* ───────── 4. Active Nav Section Highlighting ───────── */
  const navLinks = document.querySelectorAll('.nav-link[data-section]');
  const trackedSections = Array.from(navLinks)
    .map((link) => document.getElementById(link.dataset.section))
    .filter(Boolean);

  if ('IntersectionObserver' in window && trackedSections.length) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            navLinks.forEach((link) => {
              link.classList.toggle('is-active', link.dataset.section === id);
            });
          }
        });
      },
      { rootMargin: '-32% 0px -55% 0px' }
    );
    trackedSections.forEach((sec) => navObserver.observe(sec));
  }

  /* ───────── 5. Count-Up Metric Animation ───────── */
  const countEls = document.querySelectorAll('[data-count-to]');
  if (!prefersReducedMotion && 'IntersectionObserver' in window && countEls.length) {
    const countObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const target = parseInt(el.dataset.countTo, 10);
          const prefix = el.dataset.prefix || '';
          const suffix = el.dataset.suffix || '';
          const duration = 900;
          const start = performance.now();

          const step = (now) => {
            const t = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - t, 3);
            const val = Math.round(eased * target);
            el.textContent = `${prefix}${val}${suffix}`;
            if (t < 1) {
              requestAnimationFrame(step);
            }
          };
          requestAnimationFrame(step);
          countObserver.unobserve(el);
        });
      },
      { threshold: 0.4 }
    );
    countEls.forEach((el) => countObserver.observe(el));
  }

  /* ───────── 6. Subtle Cursor Spotlight on Editorial Cards ───────── */
  if (!prefersReducedMotion && window.matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('.spotlight-card').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        card.style.setProperty('--my', `${e.clientY - rect.top}px`);
      });
    });
  }

  /* ───────── 7. Interactive Skill-to-Experience Cross-Highlighting ───────── */
  const skillButtons = document.querySelectorAll('[data-skill]');
  const jobCards = document.querySelectorAll('.job-card');
  const subprojects = document.querySelectorAll('.subproject');
  const filterBanner = document.getElementById('filterBanner');
  const filterName = document.getElementById('filterName');
  const filterClear = document.getElementById('filterClear');
  const experienceSection = document.getElementById('experience');

  let activeSkill = null;

  const parseSkills = (el) =>
    (el.dataset.skills || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

  const applySkillFilter = (skill, shouldScroll = false) => {
    activeSkill = activeSkill === skill ? null : skill;

    skillButtons.forEach((btn) => {
      btn.classList.toggle('is-active', activeSkill && btn.dataset.skill === activeSkill);
    });

    if (!activeSkill) {
      jobCards.forEach((card) => card.classList.remove('is-dimmed', 'is-highlighted'));
      subprojects.forEach((proj) => proj.classList.remove('is-dimmed', 'is-highlighted'));
      if (filterBanner) filterBanner.hidden = true;
      return;
    }

    const needle = activeSkill.toLowerCase();
    let matchCount = 0;

    jobCards.forEach((card) => {
      const skills = parseSkills(card);
      const matched = skills.includes(needle);
      card.classList.toggle('is-highlighted', matched);
      card.classList.toggle('is-dimmed', !matched);
      if (matched) matchCount += 1;
    });

    subprojects.forEach((proj) => {
      const skills = parseSkills(proj);
      const matched = skills.includes(needle);
      proj.classList.toggle('is-highlighted', matched);
      proj.classList.toggle('is-dimmed', !matched);
    });

    if (matchCount === 0) {
      jobCards.forEach((card) => card.classList.remove('is-dimmed', 'is-highlighted'));
      subprojects.forEach((proj) => proj.classList.remove('is-dimmed', 'is-highlighted'));
      if (filterBanner) filterBanner.hidden = true;
      showToast(`${activeSkill} — part of Mihail's everyday stack`);
      return;
    }

    if (filterBanner && filterName) {
      filterName.textContent = `${activeSkill} (${matchCount} ${matchCount === 1 ? 'role' : 'roles'})`;
      filterBanner.hidden = false;
    }

    if (shouldScroll && experienceSection) {
      experienceSection.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
    }
  };

  skillButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const clickedFromStack = Boolean(btn.closest('#stack'));
      applySkillFilter(btn.dataset.skill, clickedFromStack);
    });
  });

  filterClear?.addEventListener('click', () => {
    activeSkill = null;
    applySkillFilter(null);
  });

  /* ───────── 8. Copy-to-Clipboard & Toast ───────── */
  const toast = document.getElementById('toast');
  let toastTimer = null;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-open');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('is-open');
    }, 2400);
  }

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(text);
        showToast(`Copied ${text}`);
      } catch {
        const input = document.createElement('input');
        input.value = text;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
        showToast(`Copied ${text}`);
      }
    });
  });
})();
