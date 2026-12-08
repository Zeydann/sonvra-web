(() => {
  const root = document.documentElement;
  const themeToggle = document.getElementById('theme-toggle');
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  const themedLogos = document.querySelectorAll('img[data-light-src][data-dark-src]');

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    const isDark = theme === 'dark';
    themeToggle.setAttribute('aria-pressed', String(isDark));
    themeToggle.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', isDark ? '#0B0C11' : '#F7F8FD');
    }
    themedLogos.forEach((img) => {
      img.src = isDark ? img.dataset.darkSrc : img.dataset.lightSrc;
    });
  }

  applyTheme(root.getAttribute('data-theme') || 'dark');

  themeToggle.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    localStorage.setItem('sonvra-theme', next);
    applyTheme(next);
  });

  const track = document.getElementById('carousel-track');
  const slides = Array.from(track.querySelectorAll('.slide'));
  const prevBtn = document.getElementById('prev-btn');
  const nextBtn = document.getElementById('next-btn');
  const statusEl = document.getElementById('gallery-status');
  const dotsWrap = document.getElementById('carousel-dots');

  let activeIndex = 0;

  const dots = slides.map((slide, index) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'carousel-dot';
    dot.setAttribute('role', 'tab');
    dot.setAttribute('aria-label', `Show screenshot ${index + 1}: ${slide.dataset.label}`);
    dot.setAttribute('aria-selected', String(index === 0));
    dot.addEventListener('click', () => scrollToSlide(index));
    dotsWrap.appendChild(dot);
    return dot;
  });

  function updateCarouselUI(index) {
    activeIndex = Math.max(0, Math.min(index, slides.length - 1));
    const label = slides[activeIndex].dataset.label;
    statusEl.textContent = `${activeIndex + 1} / ${slides.length} — ${label}`;
    prevBtn.disabled = activeIndex === 0;
    nextBtn.disabled = activeIndex === slides.length - 1;
    dots.forEach((dot, i) => {
      dot.setAttribute('aria-selected', String(i === activeIndex));
    });
  }

  function getTrackPaddingLeft() {
    return parseFloat(getComputedStyle(track).paddingLeft) || 0;
  }

  function scrollToSlide(index) {
    const clamped = Math.max(0, Math.min(index, slides.length - 1));
    const target = slides[clamped];
    const left = target.offsetLeft - getTrackPaddingLeft();
    track.scrollTo({ left, behavior: 'smooth' });
    updateCarouselUI(clamped);
  }

  function detectClosestSlide() {
    const scrollPos = track.scrollLeft + getTrackPaddingLeft();
    let closest = 0;
    let minDistance = Infinity;
    slides.forEach((slide, i) => {
      const distance = Math.abs(slide.offsetLeft - scrollPos);
      if (distance < minDistance) {
        minDistance = distance;
        closest = i;
      }
    });
    if (closest !== activeIndex) {
      updateCarouselUI(closest);
    }
  }

  let scrollRaf = 0;
  track.addEventListener('scroll', () => {
    cancelAnimationFrame(scrollRaf);
    scrollRaf = requestAnimationFrame(detectClosestSlide);
  }, { passive: true });

  prevBtn.addEventListener('click', () => scrollToSlide(activeIndex - 1));
  nextBtn.addEventListener('click', () => scrollToSlide(activeIndex + 1));

  track.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      scrollToSlide(activeIndex + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      scrollToSlide(activeIndex - 1);
    }
  });

  // Mouse drag support for desktop users; touch uses native scroll-snap.
  let isPointerDown = false;
  let didDrag = false;
  let startX = 0;
  let startScrollLeft = 0;

  track.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    isPointerDown = true;
    didDrag = false;
    startX = event.clientX;
    startScrollLeft = track.scrollLeft;
    track.classList.add('is-dragging');
  });

  window.addEventListener('pointermove', (event) => {
    if (!isPointerDown) return;
    const delta = event.clientX - startX;
    if (Math.abs(delta) > 6) didDrag = true;
    track.scrollLeft = startScrollLeft - delta;
  });

  window.addEventListener('pointerup', () => {
    if (!isPointerDown) return;
    isPointerDown = false;
    track.classList.remove('is-dragging');
    detectClosestSlide();
  });

  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxClose = document.getElementById('lightbox-close');
  const lightboxPrev = document.getElementById('lightbox-prev');
  const lightboxNext = document.getElementById('lightbox-next');

  let lightboxIndex = 0;
  let lastTrigger = null;

  function renderLightbox(index) {
    lightboxIndex = Math.max(0, Math.min(index, slides.length - 1));
    const slide = slides[lightboxIndex];
    const img = slide.querySelector('img');
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightboxCaption.textContent = `${lightboxIndex + 1} / ${slides.length} — ${slide.dataset.label}`;
    lightboxPrev.disabled = lightboxIndex === 0;
    lightboxNext.disabled = lightboxIndex === slides.length - 1;
  }

  function openLightbox(index, trigger) {
    lastTrigger = trigger;
    renderLightbox(index);
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    lightboxClose.focus();
  }

  function closeLightbox() {
    lightbox.hidden = true;
    document.body.style.overflow = '';
    if (lastTrigger) lastTrigger.focus();
  }

  slides.forEach((slide, index) => {
    const button = slide.querySelector('.phone-frame');
    button.addEventListener('click', () => {
      if (didDrag) {
        didDrag = false;
        return;
      }
      openLightbox(index, button);
    });
  });

  lightboxClose.addEventListener('click', closeLightbox);
  lightboxPrev.addEventListener('click', () => renderLightbox(lightboxIndex - 1));
  lightboxNext.addEventListener('click', () => renderLightbox(lightboxIndex + 1));

  lightbox.addEventListener('click', (event) => {
    if (event.target === lightbox || event.target.classList.contains('lightbox-stage')) {
      closeLightbox();
    }
  });

  window.addEventListener('keydown', (event) => {
    if (lightbox.hidden) return;
    if (event.key === 'Escape') closeLightbox();
    if (event.key === 'ArrowLeft') renderLightbox(lightboxIndex - 1);
    if (event.key === 'ArrowRight') renderLightbox(lightboxIndex + 1);
  });

  updateCarouselUI(0);
})();
