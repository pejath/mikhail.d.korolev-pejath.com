(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ───────── 1. Reading Progress Hairline & Margin Rail Telemetry ───────── */
  const scrollProgress = document.getElementById('scrollProgress');
  const railPercent = document.getElementById('railPercent');
  const railSectionCode = document.getElementById('railSectionCode');

  const updateScroll = () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;

    if (scrollProgress) {
      scrollProgress.style.width = `${pct}%`;
    }
    if (railPercent) {
      railPercent.textContent = `${String(Math.round(pct)).padStart(2, '0')}%`;
    }
  };

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(() => {
        updateScroll();
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });
  updateScroll();

  /* ───────── 2. Scroll-Triggered Reveals ───────── */
  const revealEls = document.querySelectorAll('.reveal');
  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    const revealObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
    );
    revealEls.forEach((el) => revealObs.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* ───────── 3. Sticky Chapter Rail Active Tracking ───────── */
  const chapterLinks = document.querySelectorAll('.chapter-link[data-section]');
  const sectionOrder = ['profile', 'experience', 'stack', 'education', 'contact'];
  const trackedSections = sectionOrder
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  if ('IntersectionObserver' in window && trackedSections.length) {
    const navObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          const idx = sectionOrder.indexOf(id) + 1;

          chapterLinks.forEach((link) => {
            link.classList.toggle('is-active', link.dataset.section === id);
          });
          if (railSectionCode && idx > 0) {
            railSectionCode.textContent = `SEC ${String(idx).padStart(2, '0')} / 05`;
          }
        });
      },
      { rootMargin: '-28% 0px -58% 0px' }
    );
    trackedSections.forEach((sec) => navObs.observe(sec));
  }

  /* ───────── 4. Experience Interactive Editorial Accordion ───────── */
  const expItems = Array.from(document.querySelectorAll('.exp-item'));
  const toggleAllBtn = document.getElementById('toggleAllJobs');

  const syncToggleAllLabel = () => {
    if (!toggleAllBtn) return;
    const allOpen = expItems.every((item) => item.classList.contains('is-open'));
    toggleAllBtn.textContent = allOpen ? 'Collapse all' : 'Expand all';
    toggleAllBtn.setAttribute('aria-expanded', String(allOpen));
  };

  const setItemOpen = (item, open) => {
    item.classList.toggle('is-open', open);
    const btn = item.querySelector('.exp-trigger');
    btn?.setAttribute('aria-expanded', String(open));
  };

  expItems.forEach((item) => {
    const trigger = item.querySelector('.exp-trigger');
    trigger?.addEventListener('click', () => {
      const next = !item.classList.contains('is-open');
      setItemOpen(item, next);
      syncToggleAllLabel();
    });
  });

  toggleAllBtn?.addEventListener('click', () => {
    const allOpen = expItems.every((item) => item.classList.contains('is-open'));
    expItems.forEach((item) => setItemOpen(item, !allOpen));
    syncToggleAllLabel();
  });
  syncToggleAllLabel();

  /* ───────── 5. Capabilities -> Experience Cross-Filter ───────── */
  const skillBtns = document.querySelectorAll('[data-skill]');
  const subRows = document.querySelectorAll('.sub-row');
  const filterBanner = document.getElementById('filterBanner');
  const filterName = document.getElementById('filterName');
  const filterClear = document.getElementById('filterClear');
  const expSection = document.getElementById('experience');

  let activeSkill = null;

  const parseSkills = (el) =>
    (el.dataset.skills || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

  const applySkillFilter = (skill, shouldScroll = false) => {
    activeSkill = activeSkill === skill ? null : skill;

    skillBtns.forEach((btn) => {
      btn.classList.toggle('is-active', Boolean(activeSkill && btn.dataset.skill === activeSkill));
    });

    if (!activeSkill) {
      expItems.forEach((item) => item.classList.remove('is-dimmed', 'is-highlighted'));
      subRows.forEach((row) => row.classList.remove('is-dimmed', 'is-highlighted'));
      if (filterBanner) filterBanner.hidden = true;
      return;
    }

    const needle = activeSkill.toLowerCase();
    const matchedItems = expItems.filter((item) => parseSkills(item).includes(needle));
    const matches = matchedItems.length;

    if (matches === 0) {
      expItems.forEach((item) => item.classList.remove('is-dimmed', 'is-highlighted'));
      subRows.forEach((row) => row.classList.remove('is-dimmed', 'is-highlighted'));
      if (filterBanner) filterBanner.hidden = true;
      showToast(`${activeSkill} — part of core toolkit`);
      return;
    }

    expItems.forEach((item) => {
      const matched = matchedItems.includes(item);
      item.classList.toggle('is-highlighted', matched);
      item.classList.toggle('is-dimmed', !matched);
      setItemOpen(item, matched);
    });

    subRows.forEach((row) => {
      const matched = parseSkills(row).includes(needle);
      row.classList.toggle('is-highlighted', matched);
      row.classList.toggle('is-dimmed', !matched);
    });

    syncToggleAllLabel();

    if (filterBanner && filterName) {
      filterName.textContent = `${activeSkill} (${matches})`;
      filterBanner.hidden = false;
    }

    if (shouldScroll && expSection) {
      expSection.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
    }
  };

  skillBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const fromStack = Boolean(btn.closest('#stack'));
      applySkillFilter(btn.dataset.skill, fromStack);
    });
  });

  filterClear?.addEventListener('click', () => {
    activeSkill = null;
    applySkillFilter(null);
  });

  /* ───────── 6. Clipboard Copy & Editorial Toast ───────── */
  const toast = document.getElementById('toast');
  let toastTimer = null;

  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-open');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-open'), 2400);
  }

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(text);
        showToast(`Copied · ${text}`);
      } catch {
        const input = document.createElement('input');
        input.value = text;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
        showToast(`Copied · ${text}`);
      }
    });
  });
})();
