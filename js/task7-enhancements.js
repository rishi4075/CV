/* ==========================================================================
   TASK 7: FRONT-END ENHANCEMENTS (non-API)
   1. Dark mode toggle that remembers the choice
   2. Scroll reveal using IntersectionObserver
   3. Reading progress bar and back-to-top button
   4. Scroll-spy: highlights the nav link for the section in view
   5. Mobile menu
   6. Typing effect for the role line
   7. Count-up statistics
   8. 3D tilt on project cards
   Every effect checks prefers-reduced-motion where movement is involved.
   ========================================================================== */
(function () {
  'use strict';

  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. THEME TOGGLE ----------
     The initial theme was applied in the <head> to avoid a flash; here the button is wired up.
     localStorage may throw (private browsing, blocked storage) so every access is in try/catch. */
  const toggle = document.getElementById('theme-toggle');

  function updateToggle() {
    if (!toggle) return;
    toggle.setAttribute('aria-pressed', String(root.getAttribute('data-theme') === 'dark'));
    // The accessible name stays "Dark mode" and aria-pressed carries the state, which is the recommended toggle pattern
  }

  if (toggle) {
    updateToggle();
    toggle.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) { /* ignore: preference just will not persist */ }
      updateToggle();
    });
  }

  /* ---------- 2. SCROLL REVEAL ----------
     IntersectionObserver is used instead of a scroll event listener because the browser does the
     visibility maths off the main thread, which is much cheaper than measuring on every scroll tick. */
  const revealItems = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target); // reveal only once; re-animating on every scroll would be distracting
        }
      });
    }, { threshold: 0.12 });
    revealItems.forEach((el) => observer.observe(el));
  } else {
    // Fallback for very old browsers: just show everything
    revealItems.forEach((el) => el.classList.add('is-visible'));
  }

  /* ---------- 3. PROGRESS BAR AND BACK-TO-TOP ----------
     One scroll listener updates both. requestAnimationFrame batches the work to once per frame,
     and the listener is passive so it never blocks scrolling. */
  const progressBar = document.getElementById('scroll-progress-bar');
  const backToTop = document.getElementById('back-to-top');
  let ticking = false;

  function onScroll() {
    const scrollable = root.scrollHeight - window.innerHeight;
    const progress = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
    if (progressBar) progressBar.style.width = progress + '%';
    if (backToTop) backToTop.hidden = window.scrollY < 600;
    updateSpy();
    ticking = false;
  }
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }, { passive: true });

  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      // Move focus to the top of the page so keyboard users do not stay stranded at the bottom
      const skip = document.querySelector('.skip-link');
      if (skip) skip.focus({ preventScroll: true });
    });
  }

  /* ---------- 4. SCROLL-SPY ----------
     The "current" section is the last one whose top edge has passed a reference line (just below the header,
     about a third of the way down the viewport). aria-current (not just a CSS class) is set so screen readers
     get the same information.

     Tie-break: on wide screens Experience and Education sit side by side, so their tops are equal and "last
     one passed" alone would always pick Education. When sections share a row, the link the visitor last
     clicked wins, otherwise the first in reading order does. */
  const navLinks = document.querySelectorAll('.nav-list a');
  const spySections = [];
  navLinks.forEach((link) => {
    const section = document.querySelector(link.getAttribute('href'));
    if (section) spySections.push({ section, link });
  });
  let preferred = null;   // section the visitor last chose from the nav

  function updateSpy() {
    if (!spySections.length) return;
    const line = window.innerHeight * 0.35;
    const atBottom = window.innerHeight + window.scrollY >= root.scrollHeight - 4;

    const passed = spySections
      .map((item) => ({ item, top: item.section.getBoundingClientRect().top }))
      .filter((entry) => entry.top <= line);

    let active = null;
    if (atBottom) {
      active = spySections[spySections.length - 1];             // short last section can never reach the line
    } else if (passed.length) {
      const lowest = Math.max(...passed.map((entry) => entry.top));
      // Everything within 8px of the lowest passed top is on the same visual row
      const row = passed.filter((entry) => lowest - entry.top < 8).map((entry) => entry.item);
      active = row.find((item) => item.section === preferred) || row[0];
    }

    navLinks.forEach((l) => l.removeAttribute('aria-current'));
    if (active) active.link.setAttribute('aria-current', 'true');
  }

  navLinks.forEach((link) => {
    link.addEventListener('click', () => { preferred = document.querySelector(link.getAttribute('href')); });
  });

  onScroll();   // set the initial state now that every variable above exists

  /* ---------- 5. MOBILE MENU ---------- */
  const menuButton = document.getElementById('menu-toggle');
  const nav = document.getElementById('primary-nav');

  function setMenu(open) {
    menuButton.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
  }

  if (menuButton && nav) {
    menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
    // Close after choosing a link so the menu does not cover the section the user just asked for
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    // Escape closes the menu and returns focus to its button (expected keyboard behaviour)
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        menuButton.focus();
      }
    });
  }

  /* ---------- 6. TYPING EFFECT ----------
     Cycles through the roles in data-roles. Skipped entirely for reduced-motion users, who keep the static first role. */
  const typed = document.getElementById('typed');

  if (typed && !reduceMotion) {
    let roles = [];
    try { roles = JSON.parse(typed.dataset.roles); } catch (e) { roles = []; }

    if (roles.length > 1) {
      let roleIndex = 0;
      let charIndex = roles[0].length;
      let deleting = true;   // start by deleting the static fallback text, then type the next role

      const tick = () => {
        const current = roles[roleIndex];
        if (deleting) {
          charIndex -= 1;
        } else {
          charIndex += 1;
        }
        typed.textContent = current.slice(0, charIndex);

        let delay = deleting ? 40 : 80;
        if (!deleting && charIndex === current.length) {      // finished typing: pause so it can be read
          delay = 1800;
          deleting = true;
        } else if (deleting && charIndex === 0) {             // finished deleting: move to the next role
          deleting = false;
          roleIndex = (roleIndex + 1) % roles.length;
          delay = 350;
        }
        setTimeout(tick, delay);
      };
      setTimeout(tick, 2000);
    }
  }

  /* ---------- 7. COUNT-UP STATS ----------
     Numbers animate from 0 to their real value (stored in data-count). The real value is already in the HTML,
     so if JavaScript fails the correct figures are still shown. */
  const counters = document.querySelectorAll('[data-count]');

  function runCounter(el) {
    const target = Number(el.dataset.count);
    if (!Number.isFinite(target)) return;
    if (reduceMotion) { el.textContent = target; return; }
    const duration = 1200;
    const start = performance.now();
    function frame(now) {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);   // ease-out cubic: fast start, gentle finish
      el.textContent = Math.round(target * eased);
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  if ('IntersectionObserver' in window) {
    const countObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { runCounter(entry.target); obs.unobserve(entry.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach((el) => { el.textContent = '0'; countObserver.observe(el); });
  }

  /* ---------- 8. 3D TILT ----------
     Only for devices with a real mouse (pointer: fine); on touch screens hover does not exist
     and the effect would just get in the way. */
  const canTilt = window.matchMedia('(pointer: fine)').matches && !reduceMotion;

  if (canTilt) {
    document.querySelectorAll('[data-tilt]').forEach((card) => {
      const MAX = 6; // maximum tilt in degrees: subtle enough to feel polished, not gimmicky
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.setProperty('--ry', (x * MAX * 2).toFixed(2) + 'deg');
        card.style.setProperty('--rx', (-y * MAX * 2).toFixed(2) + 'deg');
      });
      card.addEventListener('mouseleave', () => {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });
  }
})();
