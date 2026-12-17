/**
 * Grajcar Homes — progressive enhancements.
 * The page is fully usable without JS; this adds the sticky header state,
 * reveal fallback, lightbox, mobile-menu closing and contact form handling.
 * Note: no innerHTML anywhere — DOM updates use textContent / attributes only.
 */

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Header: transparent over hero, solid after ---------- */
function initHeader() {
  const header = document.querySelector('[data-header]');
  const hero = document.querySelector('.hero');
  if (!header || !hero) return;

  const io = new IntersectionObserver(
    ([entry]) => header.classList.toggle('is-solid', !entry.isIntersecting),
    { rootMargin: '-80px 0px 0px 0px' }
  );
  io.observe(hero);
}

/* ---------- Mobile menu: close after choosing a link ---------- */
function initMobileMenu() {
  const menu = document.getElementById('mobile-menu');
  if (!menu || typeof menu.hidePopover !== 'function') return;
  menu.addEventListener('click', (e) => {
    if (e.target instanceof Element && e.target.closest('a')) menu.hidePopover();
  });
}

/* ---------- Reveal fallback for browsers without scroll-driven animations ---------- */
function initRevealFallback() {
  const supportsSDA = CSS.supports('(animation-timeline: view()) and (animation-range: entry)');
  if (supportsSDA || prefersReducedMotion || !('IntersectionObserver' in window)) return;

  document.documentElement.classList.add('io-reveal');
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      }
    },
    { rootMargin: '0px 0px -10% 0px', threshold: 0.05 }
  );
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
}

/* ---------- Lightbox (native <dialog>) ---------- */
function initLightbox() {
  const dialog = document.querySelector('[data-lightbox]');
  const gallery = document.querySelector('[data-gallery]');
  if (!dialog || !gallery || typeof dialog.showModal !== 'function') return;

  const imgEl = dialog.querySelector('[data-lightbox-img]');
  const captionEl = dialog.querySelector('[data-lightbox-caption]');
  const buttons = Array.from(gallery.querySelectorAll('.gallery__btn'));
  let index = 0;

  const show = (i) => {
    index = (i + buttons.length) % buttons.length;
    const source = buttons[index].querySelector('img');
    if (!source) return;
    imgEl.setAttribute('src', source.currentSrc || source.src);
    imgEl.setAttribute('alt', source.alt);
    captionEl.textContent = `${source.alt} — ${index + 1} / ${buttons.length}`;
  };

  buttons.forEach((btn, i) =>
    btn.addEventListener('click', () => {
      show(i);
      dialog.showModal();
    })
  );

  dialog.querySelector('[data-lightbox-prev]')?.addEventListener('click', () => show(index - 1));
  dialog.querySelector('[data-lightbox-next]')?.addEventListener('click', () => show(index + 1));
  dialog.querySelector('[data-lightbox-close]')?.addEventListener('click', () => dialog.close());

  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(index - 1);
    if (e.key === 'ArrowRight') show(index + 1);
  });

  // Basic swipe support on touch devices
  let startX = null;
  dialog.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
  dialog.addEventListener('touchend', (e) => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
    startX = null;
  });

  // Light-dismiss fallback for browsers without <dialog closedby> (e.g. Safari)
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    dialog.addEventListener('click', (e) => {
      if (e.target !== dialog) return;
      const r = imgEl.getBoundingClientRect();
      const onImage = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!onImage) dialog.close();
    });
  }
}

/* ---------- Contact form ---------- */
function initContactForm() {
  const form = document.querySelector('[data-contact-form]');
  const status = document.querySelector('[data-form-status]');
  if (!form || !status) return;

  const required = Array.from(form.querySelectorAll('[required]'));
  const supportsUserInvalid = CSS.supports('selector(:user-invalid)');

  const syncInvalid = (el) => {
    const invalid = !el.checkValidity();
    el.setAttribute('aria-invalid', String(invalid));
    if (!supportsUserInvalid) el.classList.toggle('is-invalid', invalid);
  };

  form.addEventListener('blur', (e) => {
    if (e.target instanceof HTMLElement && e.target.matches('[required]') && e.target.value) syncInvalid(e.target);
  }, true);
  form.addEventListener('input', (e) => {
    if (e.target instanceof HTMLElement && e.target.hasAttribute('aria-invalid')) syncInvalid(e.target);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    required.forEach(syncInvalid);

    // Make :user-invalid styles appear for untouched empty fields too
    if (!supportsUserInvalid || !form.checkValidity()) {
      required.forEach((el) => el.classList.toggle('is-invalid', !el.checkValidity()));
    }

    const firstInvalid = required.find((el) => !el.checkValidity());
    if (firstInvalid) {
      firstInvalid.focus();
      status.textContent = 'Please complete the highlighted fields.';
      return;
    }

    const data = Object.fromEntries(new FormData(form));
    if (data.company) return; // honeypot tripped — silently ignore

    const clean = (v, max) => String(v ?? '').trim().slice(0, max);
    const payload = {
      name: clean(data.name, 100),
      email: clean(data.email, 200),
      phone: clean(data.phone, 30),
      location: clean(data.location, 120),
      message: clean(data.message, 2000),
    };

    const endpoint = form.dataset.endpoint?.trim();
    const button = form.querySelector('button[type="submit"]');

    if (endpoint) {
      // Only ever post to an HTTPS endpoint.
      let url;
      try { url = new URL(endpoint); } catch { url = null; }
      if (!url || url.protocol !== 'https:') {
        status.textContent = 'Sorry — the form is not configured correctly. Please email us directly.';
        return;
      }
      button?.setAttribute('disabled', '');
      status.textContent = 'Sending…';
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error('Request failed');
        form.reset();
        required.forEach((el) => { el.removeAttribute('aria-invalid'); el.classList.remove('is-invalid'); });
        status.textContent = "Thank you — we'll be in touch within two business days.";
      } catch {
        status.textContent = 'Something went wrong. Please try again, or email us directly.';
      } finally {
        button?.removeAttribute('disabled');
      }
      return;
    }

    // No endpoint configured: open a pre-filled email in the visitor's mail app.
    const to = form.dataset.email || 'info@grajcarhomes.com';
    const subject = `New project inquiry — ${payload.name}`;
    const body = [
      `Name: ${payload.name}`,
      `Email: ${payload.email}`,
      payload.phone && `Phone: ${payload.phone}`,
      payload.location && `Lot location: ${payload.location}`,
      '',
      payload.message,
    ].filter((line) => line !== '' && line !== undefined && line !== false).join('\n');

    window.location.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    status.textContent = 'Opening your email app… If nothing happens, email us at ' + to + '.';
  });
}

/* ---------- Footer year ---------- */
function initYear() {
  const el = document.querySelector('[data-year]');
  if (el) el.textContent = String(new Date().getFullYear());
}

initHeader();
initMobileMenu();
initRevealFallback();
initLightbox();
initContactForm();
initYear();
