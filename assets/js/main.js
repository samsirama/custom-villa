/**
 * VILLA JOGLO - Interactive Front-End Engine
 * Features:
 * 1. Bilingual Switcher (ID / EN) with localStorage persistence
 * 2. Dark/Light Mode with localStorage persistence
 * 3. Left Fullscreen Hamburger Navigation with Active Page Auto-Highlight
 * 4. Throttled Dynamic Sticky Navbar & Scroll Spy (60fps mobile scroll)
 * 5. Zero-Lag Double-Buffered Detail Gallery (on-demand neighbor preloading, swipe, keyboard)
 * 6. Lazy-Loaded Unit Card Preview Slideshow (IntersectionObserver + data-src progressive load)
 * 7. Dynamic Bilingual WhatsApp Concierge Booking
 * 8. Unit Category Filter (All / Bungalow / Camping)
 * 9. AOS Animation Initialization
 */

(function () {
  'use strict';

  // Track preloaded URLs so each image is requested/decoded at most once
  const preloadedUrls = new Set();

  function preloadImageUrl(url) {
    if (!url || preloadedUrls.has(url)) return Promise.resolve();
    preloadedUrls.add(url);
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (typeof img.decode === 'function') {
          img.decode().catch(() => {}).finally(resolve);
        } else {
          resolve();
        }
      };
      img.onerror = resolve;
      img.src = url;
    });
  }

  // ==========================================
  // 1. BILINGUAL ENGINE (ID / EN)
  // ==========================================
  const LANG_KEY = 'villa_joglo_lang';

  function getPreferredLang() {
    const storedLang = localStorage.getItem(LANG_KEY);
    if (storedLang === 'en' || storedLang === 'id') {
      return storedLang;
    }
    return 'id';
  }

  function applyLang(lang) {
    const html = document.documentElement;
    html.setAttribute('lang', lang);
    localStorage.setItem(LANG_KEY, lang);

    const langBtns = document.querySelectorAll('[data-lang-btn]');
    langBtns.forEach((btn) => {
      const btnLang = btn.getAttribute('data-lang-btn');
      if (btnLang === lang) {
        btn.classList.add('text-brass', 'font-bold', 'border-b', 'border-brass');
        btn.classList.remove('text-stone-400', 'font-normal');
      } else {
        btn.classList.remove('text-brass', 'font-bold', 'border-b', 'border-brass');
        btn.classList.add('text-stone-400', 'font-normal');
      }
    });

    if (typeof updateWhatsAppLink === 'function') {
      updateWhatsAppLink();
    }

    document.dispatchEvent(new CustomEvent('villajoglo:langchange', { detail: { lang } }));
  }

  applyLang(getPreferredLang());

  // ==========================================
  // 2. THEME ENGINE (Dark / Light Mode)
  // ==========================================
  const THEME_KEY = 'villa_joglo_theme';

  function getPreferredTheme() {
    const storedTheme = localStorage.getItem(THEME_KEY);
    if (storedTheme) {
      return storedTheme;
    }
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }

  function applyTheme(theme) {
    const html = document.documentElement;
    const isDark = theme === 'dark';

    if (isDark) {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }

    localStorage.setItem(THEME_KEY, theme);
    updateThemeToggleIcons(isDark);
  }

  function toggleTheme() {
    const isCurrentlyDark = document.documentElement.classList.contains('dark');
    applyTheme(isCurrentlyDark ? 'light' : 'dark');
  }

  function updateThemeToggleIcons(isDark) {
    const toggleButtons = document.querySelectorAll('[data-theme-toggle]');
    toggleButtons.forEach((btn) => {
      const sunIcon = btn.querySelector('.theme-icon-sun');
      const moonIcon = btn.querySelector('.theme-icon-moon');
      const labelText = btn.querySelector('.theme-label');

      if (sunIcon && moonIcon) {
        if (isDark) {
          sunIcon.classList.remove('hidden');
          moonIcon.classList.add('hidden');
        } else {
          sunIcon.classList.add('hidden');
          moonIcon.classList.remove('hidden');
        }
      }

      if (labelText) {
        labelText.textContent = isDark ? 'Mode Terang' : 'Mode Gelap';
      }
    });
  }

  applyTheme(getPreferredTheme());

  // ==========================================
  // 3. WHATSAPP CONTEXTUAL CONCIERGE GENERATOR
  // ==========================================
  function getUnitShareUrl(btn, unitName, unitCode) {
    let slug = btn ? btn.getAttribute('data-wa-unit-slug') : '';
    if (!slug) {
      const key = (unitName || '').toLowerCase().trim();
      const codeKey = (unitCode || '').toLowerCase().trim();
      if (key.includes('bungalow') || codeKey === 'unit 01' || codeKey === 'unit j1') slug = 'bungalow';
      else if (key.includes('camping') || codeKey === 'unit 02' || codeKey === 'unit j2') slug = 'camping';
    }

    if (slug) {
      if (window.location.protocol.startsWith('http')) {
        const origin = window.location.origin;
        const isHtml = window.location.pathname.endsWith('.html');
        return `${origin}/stay/${slug}${isHtml ? '.html' : ''}`;
      }
      return `https://custom-villa.vercel.app/stay/${slug}`;
    }

    return window.location.href.split('#')[0] || 'https://custom-villa.vercel.app/stay';
  }

  function updateWhatsAppLink() {
    const currentLang = document.documentElement.getAttribute('lang') || 'id';
    const waPhone = '6281234567890';

    const unitWaButtons = document.querySelectorAll('[data-wa-unit-name]');
    unitWaButtons.forEach((btn) => {
      if (btn.id === 'waBookingBtn') return;

      const unitName = btn.getAttribute('data-wa-unit-name');
      const unitCode = btn.getAttribute('data-wa-unit-code');
      const unitLabel = unitCode ? `${unitName} (${unitCode})` : unitName;
      const refUrl = getUnitShareUrl(btn, unitName, unitCode);

      let msg = '';
      if (currentLang === 'en') {
        msg = `Hello Villa Joglo, I would like to inquire further about ${unitLabel}. (${refUrl})`;
      } else {
        msg = `Halo Villa Joglo, saya ingin bertanya lebih lanjut tentang ${unitLabel}. (${refUrl})`;
      }

      btn.href = `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`;
    });

    const waBookingBtn = document.getElementById('waBookingBtn');
    if (waBookingBtn) {
      const unitTitleEl = document.getElementById('unitDetailTitle');
      const checkinInput = document.getElementById('bookCheckin');
      const checkoutInput = document.getElementById('bookCheckout');
      const guestsSelect = document.getElementById('bookGuests');
      const requestCheckboxes = document.querySelectorAll('.booking-request-cb:checked');

      const unitName = waBookingBtn.getAttribute('data-wa-unit-name') || (unitTitleEl ? unitTitleEl.textContent.trim() : 'Bungalow');
      const unitCode = waBookingBtn.getAttribute('data-wa-unit-code') || 'Unit 01';
      const unitLabel = unitCode ? `${unitName} (${unitCode})` : unitName;
      const checkinVal = checkinInput && checkinInput.value ? checkinInput.value : '';
      const checkoutVal = checkoutInput && checkoutInput.value ? checkoutInput.value : '';
      const guestsVal = guestsSelect ? guestsSelect.value : '2 Tamu';
      const refUrl = getUnitShareUrl(waBookingBtn, unitName, unitCode);

      const notes = [];
      requestCheckboxes.forEach((cb) => {
        const val = cb.getAttribute(currentLang === 'en' ? 'data-note-en' : 'data-note-id') || cb.value;
        if (val) notes.push(val);
      });

      let msg = '';
      if (currentLang === 'en') {
        msg = `Hello Villa Joglo, I would like to inquire further about ${unitLabel}. (${refUrl})\n\n• Check-in: ${checkinVal || 'TBD'}\n• Check-out: ${checkoutVal || 'TBD'}\n• Guests: ${guestsVal}`;
        if (notes.length > 0) {
          msg += `\n• Special Requests: ${notes.join(', ')}`;
        }
      } else {
        msg = `Halo Villa Joglo, saya ingin bertanya lebih lanjut tentang ${unitLabel}. (${refUrl})\n\n• Check-in: ${checkinVal || 'TBD'}\n• Check-out: ${checkoutVal || 'TBD'}\n• Jumlah Tamu: ${guestsVal}`;
        if (notes.length > 0) {
          msg += `\n• Permintaan Khusus: ${notes.join(', ')}`;
        }
      }

      waBookingBtn.href = `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`;
    }
  }

  // ==========================================
  // 4. ACTIVE MENU AUTO-HIGHLIGHT & SCROLL SPY
  // ==========================================
  let currentActiveTarget = '';

  function getActiveSectionFromScroll() {
    const filosofiSection = document.getElementById('filosofi');
    const pengalamanSection = document.getElementById('pengalaman');

    if (!filosofiSection && !pengalamanSection) return '';

    const scrollY = window.scrollY || window.pageYOffset;
    if (scrollY < 300) {
      return 'index.html';
    }

    const viewportMiddle = scrollY + (window.innerHeight / 2.5);

    if (pengalamanSection) {
      const top = pengalamanSection.offsetTop;
      const bottom = top + pengalamanSection.offsetHeight;
      if (viewportMiddle >= top && viewportMiddle < bottom) {
        return 'pengalaman';
      }
    }

    if (filosofiSection) {
      const top = filosofiSection.offsetTop;
      const bottom = top + filosofiSection.offsetHeight;
      if (viewportMiddle >= top && viewportMiddle < bottom) {
        return 'filosofi';
      }
    }

    return 'index.html';
  }

  function highlightActiveMenu(explicitTarget) {
    const currentPath = window.location.pathname.toLowerCase();
    let currentFile = currentPath.substring(currentPath.lastIndexOf('/') + 1);
    if (!currentFile || currentFile === '') {
      currentFile = 'index.html';
    }

    const isStayPage =
      currentPath.includes('bungalow') ||
      currentPath.includes('camping') ||
      currentFile === 'detail-unit.html' ||
      currentFile === 'stay.html' ||
      currentPath.endsWith('/stay') ||
      currentPath.endsWith('/stay/');

    let activeTarget = explicitTarget;
    if (!activeTarget) {
      if (isStayPage) {
        activeTarget = 'stay.html';
      } else {
        const hash = window.location.hash.replace('#', '').toLowerCase();
        if (hash === 'filosofi') {
          activeTarget = 'filosofi';
        } else if (hash === 'pengalaman') {
          activeTarget = 'pengalaman';
        } else {
          activeTarget = getActiveSectionFromScroll();
        }
      }
    }

    currentActiveTarget = activeTarget;

    const navLinks = document.querySelectorAll('#fullscreenNav [data-nav-item]');
    navLinks.forEach((link) => {
      const target = link.getAttribute('data-nav-item');
      const isMatch = (target === activeTarget) ||
                      (target === 'stay.html' && (activeTarget === 'stay.html' || isStayPage)) ||
                      (target === 'index.html' && (!activeTarget || activeTarget === 'index.html'));

      const activeBadge = link.querySelector('.nav-active-badge');
      const linkLabel = link.querySelector('.nav-text-label');
      const numberSpan = link.querySelector('.nav-num') || link.querySelector('span:first-child');

      if (isMatch) {
        link.classList.add('text-brass');
        link.classList.remove('text-stone-900', 'dark:text-stone-100');
        if (linkLabel) linkLabel.classList.add('font-semibold');
        if (numberSpan) {
          numberSpan.classList.add('text-brass', 'font-semibold');
          numberSpan.classList.remove('text-stone-400');
        }
        if (activeBadge) activeBadge.classList.remove('hidden');
      } else {
        link.classList.remove('text-brass');
        link.classList.add('text-stone-900', 'dark:text-stone-100');
        if (linkLabel) linkLabel.classList.remove('font-semibold');
        if (numberSpan) {
          numberSpan.classList.remove('text-brass', 'font-semibold');
          numberSpan.classList.add('text-stone-400');
        }
        if (activeBadge) activeBadge.classList.add('hidden');
      }
    });
  }

  // ==========================================
  // 5. UNIT CATEGORY FILTERING (stay.html & stay/index.html)
  // ==========================================
  function initUnitFilters() {
    const filterButtons = document.querySelectorAll('[data-unit-filter]');
    const unitCards = document.querySelectorAll('article[data-unit-category]');
    if (!filterButtons.length || !unitCards.length) return;

    function applyFilter(selectedFilter) {
      filterButtons.forEach((b) => {
        const isCurrent = b.getAttribute('data-unit-filter') === selectedFilter;
        if (isCurrent) {
          b.className = 'filter-tab-btn active px-4 sm:px-5 py-2 text-xs uppercase tracking-widest font-medium rounded-full cursor-pointer transition-colors duration-300 shadow-sm bg-stone-900 text-white dark:bg-brass dark:text-stone-950 border border-transparent';
        } else {
          b.className = 'filter-tab-btn px-4 sm:px-5 py-2 text-xs uppercase tracking-widest font-medium border border-stone-300 dark:border-stone-700 hover:border-brass text-stone-600 dark:text-stone-300 hover:text-brass rounded-full cursor-pointer transition-colors duration-300 bg-transparent';
        }
      });

      unitCards.forEach((card) => {
        const categories = (card.getAttribute('data-unit-category') || '').trim().split(/\s+/);
        const isMatch = selectedFilter === 'all' || categories.includes(selectedFilter);

        if (isMatch) {
          card.classList.remove('hidden');
          card.classList.remove('unit-fade-in');
          void card.offsetWidth;
          card.classList.add('unit-fade-in');
        } else {
          card.classList.add('hidden');
          card.classList.remove('unit-fade-in');
        }
      });

      if (typeof AOS !== 'undefined') {
        setTimeout(() => {
          AOS.refresh();
        }, 120);
      }
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const selectedFilter = btn.getAttribute('data-unit-filter');
        applyFilter(selectedFilter);
      });
    });

    const hashFilter = window.location.hash.replace('#', '').toLowerCase();
    if (['bungalow', 'camping'].includes(hashFilter)) {
      applyFilter(hashFilter);
    }
  }

  // ==========================================
  // 6. ZERO-LAG DETAIL PAGE GALLERY SWITCHER
  // Smart neighbor preloading + hover preload + double-buffered decode fade
  // ==========================================
  function initDetailGallery() {
    const stage = document.getElementById('detailGalleryStage');
    const imgA = document.getElementById('mainGalleryImg');
    const imgB = document.getElementById('mainGalleryImgBuffer');
    const thumbs = Array.from(document.querySelectorAll('.gallery-thumb-btn'));
    const captionEl = document.getElementById('galleryImageCaption');
    const counterEl = document.getElementById('galleryCounter');
    const prevBtn = document.querySelector('[data-gallery-prev]');
    const nextBtn = document.querySelector('[data-gallery-next]');

    if (!imgA || thumbs.length === 0) return;

    let currentIndex = 0;
    let activeLayerIsA = true;
    let switchRequestId = 0;

    function getCaption(thumb) {
      const lang = document.documentElement.getAttribute('lang') || 'id';
      if (lang === 'en') {
        return thumb.getAttribute('data-caption-en') || thumb.getAttribute('data-caption') || '';
      }
      return thumb.getAttribute('data-caption-id') || thumb.getAttribute('data-caption') || '';
    }

    function preloadNeighbors(idx) {
      const total = thumbs.length;
      if (total <= 1) return;
      const nextIdx = (idx + 1) % total;
      const prevIdx = (idx - 1 + total) % total;
      preloadImageUrl(thumbs[nextIdx].getAttribute('data-full-img'));
      if (prevIdx !== nextIdx) {
        preloadImageUrl(thumbs[prevIdx].getAttribute('data-full-img'));
      }
    }

    function updateThumbHighlight(index) {
      thumbs.forEach((btn, idx) => {
        if (idx === index) {
          btn.classList.add('ring-2', 'ring-[#B8926A]', 'opacity-100');
          btn.classList.remove('opacity-60');
          btn.setAttribute('aria-current', 'true');
        } else {
          btn.classList.remove('ring-2', 'ring-[#B8926A]', 'opacity-100');
          btn.classList.add('opacity-60');
          btn.removeAttribute('aria-current');
        }
      });

      const activeThumb = thumbs[index];
      if (activeThumb && activeThumb.scrollIntoView) {
        activeThumb.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
      }
    }

    function updateMeta(index) {
      const thumb = thumbs[index];
      if (!thumb) return;
      if (captionEl) {
        captionEl.textContent = getCaption(thumb);
      }
      if (counterEl) {
        counterEl.textContent = `${index + 1} / ${thumbs.length}`;
      }
    }

    function showSlide(targetIndex) {
      const total = thumbs.length;
      const nextIndex = ((targetIndex % total) + total) % total;
      if (nextIndex === currentIndex) return;

      const targetThumb = thumbs[nextIndex];
      const newSrc = targetThumb.getAttribute('data-full-img');
      const newAlt = targetThumb.getAttribute('data-alt') || 'Villa Joglo';

      currentIndex = nextIndex;
      updateThumbHighlight(nextIndex);
      updateMeta(nextIndex);
      preloadNeighbors(nextIndex);

      if (!newSrc) return;

      if (!imgB) {
        imgA.src = newSrc;
        imgA.alt = newAlt;
        return;
      }

      const reqId = ++switchRequestId;
      const incoming = activeLayerIsA ? imgB : imgA;
      const outgoing = activeLayerIsA ? imgA : imgB;

      const commitSwap = () => {
        if (reqId !== switchRequestId) return;
        incoming.style.opacity = '1';
        incoming.style.zIndex = '15';
        outgoing.style.opacity = '0';
        outgoing.style.zIndex = '10';
        activeLayerIsA = !activeLayerIsA;
      };

      incoming.alt = newAlt;
      if (incoming.getAttribute('src') === newSrc && incoming.complete) {
        commitSwap();
        return;
      }

      incoming.src = newSrc;
      if (incoming.complete) {
        commitSwap();
      } else if (typeof incoming.decode === 'function') {
        incoming.decode().then(commitSwap).catch(commitSwap);
      } else {
        incoming.onload = commitSwap;
      }
    }

    thumbs.forEach((thumb, idx) => {
      // Pre-warm single thumbnail when hovered or touched for instant click
      const warmThumb = () => preloadImageUrl(thumb.getAttribute('data-full-img'));
      thumb.addEventListener('pointerenter', warmThumb, { passive: true, once: true });
      thumb.addEventListener('touchstart', warmThumb, { passive: true, once: true });

      thumb.addEventListener('click', (e) => {
        e.preventDefault();
        thumb.blur();
        showSlide(idx);
      });
    });

    if (prevBtn) {
      prevBtn.addEventListener('click', (e) => {
        e.preventDefault();
        prevBtn.blur();
        showSlide(currentIndex - 1);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', (e) => {
        e.preventDefault();
        nextBtn.blur();
        showSlide(currentIndex + 1);
      });
    }

    if (stage) {
      let touchStartX = 0;
      let touchStartY = 0;

      stage.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }, { passive: true });

      stage.addEventListener('touchend', (e) => {
        if (!e.changedTouches || e.changedTouches.length !== 1) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
          showSlide(dx < 0 ? currentIndex + 1 : currentIndex - 1);
        }
      }, { passive: true });
    }

    document.addEventListener('keydown', (e) => {
      const nav = document.getElementById('fullscreenNav');
      if (nav && nav.classList.contains('is-active')) return;
      if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;

      if (e.key === 'ArrowLeft') {
        showSlide(currentIndex - 1);
      } else if (e.key === 'ArrowRight') {
        showSlide(currentIndex + 1);
      }
    });

    document.addEventListener('villajoglo:langchange', () => {
      updateMeta(currentIndex);
    });

    updateThumbHighlight(0);
    updateMeta(0);

    // Preload ONLY Slide 1 and Last slide lazily when browser is idle
    const warmFirstNeighbors = () => preloadNeighbors(0);
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(warmFirstNeighbors, { timeout: 1500 });
    } else {
      window.addEventListener('load', () => setTimeout(warmFirstNeighbors, 500), { once: true });
    }
  }

  // ==========================================
  // 7. LAZY UNIT CARD PREVIEW SLIDESHOW
  // Loads slides 2..N on demand via data-src & pauses autoplay offscreen
  // ==========================================
  function initCardSlideshows() {
    const slideshows = document.querySelectorAll('[data-card-slideshow]');
    if (!slideshows.length) return;

    slideshows.forEach((container) => {
      const slides = Array.from(container.querySelectorAll('.card-slide'));
      const prevBtn = container.querySelector('[data-slide-prev]');
      const nextBtn = container.querySelector('[data-slide-next]');
      const dotsWrap = container.querySelector('[data-slide-dots]');
      const labelEl = container.querySelector('[data-slide-label]');
      const counterEl = container.querySelector('[data-slide-counter]');

      if (slides.length <= 1) return;

      let currentIndex = 0;
      let autoplayTimer = null;
      let isPausedByHover = false;
      let isInViewport = !('IntersectionObserver' in window);
      let transitionSeq = 0;

      function ensureSlideLoaded(idx) {
        const slideEl = slides[idx];
        if (!slideEl) return Promise.resolve();
        const img = slideEl.querySelector('img');
        if (!img) return Promise.resolve();

        const lazySrc = img.getAttribute('data-src');
        if (lazySrc) {
          img.removeAttribute('data-src');
          img.src = lazySrc;
        }

        if (img.complete) {
          if (typeof img.decode === 'function') {
            return img.decode().catch(() => {});
          }
          return Promise.resolve();
        }

        return new Promise((resolve) => {
          img.addEventListener('load', () => {
            if (typeof img.decode === 'function') {
              img.decode().catch(() => {}).finally(resolve);
            } else {
              resolve();
            }
          }, { once: true });
          img.addEventListener('error', resolve, { once: true });
        });
      }

      const dots = [];
      if (dotsWrap) {
        dotsWrap.innerHTML = '';
        slides.forEach((_, idx) => {
          const dot = document.createElement('button');
          dot.type = 'button';
          dot.setAttribute('aria-label', `Slide ${idx + 1}`);
          dot.className = idx === 0
            ? 'w-5 h-1.5 rounded-full bg-brass transition-all duration-300 focus:outline-none'
            : 'w-1.5 h-1.5 rounded-full bg-white/55 hover:bg-white transition-all duration-300 focus:outline-none';
          dot.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            dot.blur();
            goToSlide(idx);
            restartAutoplay();
          });
          dotsWrap.appendChild(dot);
          dots.push(dot);
        });
      }

      function getSlideLabel(slideEl) {
        const lang = document.documentElement.getAttribute('lang') || 'id';
        if (lang === 'en') {
          return slideEl.getAttribute('data-caption-en') || slideEl.getAttribute('data-caption') || '';
        }
        return slideEl.getAttribute('data-caption-id') || slideEl.getAttribute('data-caption') || '';
      }

      function renderLabels() {
        const activeSlide = slides[currentIndex];
        if (labelEl && activeSlide) {
          labelEl.textContent = getSlideLabel(activeSlide);
        }
        if (counterEl) {
          counterEl.textContent = `${currentIndex + 1}/${slides.length}`;
        }
      }

      function goToSlide(targetIdx) {
        const total = slides.length;
        const nextIdx = ((targetIdx % total) + total) % total;
        if (nextIdx === currentIndex) return;

        const seq = ++transitionSeq;
        ensureSlideLoaded(nextIdx).then(() => {
          if (seq !== transitionSeq) return;

          const outgoing = slides[currentIndex];
          const incoming = slides[nextIdx];

          outgoing.classList.remove('opacity-100', 'z-10');
          outgoing.classList.add('opacity-0', 'pointer-events-none', 'z-0');

          incoming.classList.remove('opacity-0', 'pointer-events-none', 'z-0');
          incoming.classList.add('opacity-100', 'z-10');

          if (dots.length) {
            dots.forEach((d, idx) => {
              d.className = idx === nextIdx
                ? 'w-5 h-1.5 rounded-full bg-brass transition-all duration-300 focus:outline-none'
                : 'w-1.5 h-1.5 rounded-full bg-white/55 hover:bg-white transition-all duration-300 focus:outline-none';
            });
          }

          currentIndex = nextIdx;
          renderLabels();

          // Warm only the next upcoming slide in the background
          ensureSlideLoaded((nextIdx + 1) % total);
        });
      }

      function startAutoplay() {
        stopAutoplay();
        autoplayTimer = setInterval(() => {
          const parentCard = container.closest('article');
          const isHidden = parentCard && parentCard.classList.contains('hidden');
          if (isInViewport && !isPausedByHover && !isHidden && !document.hidden) {
            goToSlide(currentIndex + 1);
          }
        }, 4500);
      }

      function stopAutoplay() {
        if (autoplayTimer) {
          clearInterval(autoplayTimer);
          autoplayTimer = null;
        }
      }

      function restartAutoplay() {
        startAutoplay();
      }

      if (prevBtn) {
        prevBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          prevBtn.blur();
          goToSlide(currentIndex - 1);
          restartAutoplay();
        });
      }

      if (nextBtn) {
        nextBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          nextBtn.blur();
          goToSlide(currentIndex + 1);
          restartAutoplay();
        });
      }

      container.addEventListener('mouseenter', () => {
        isPausedByHover = true;
        ensureSlideLoaded((currentIndex + 1) % slides.length);
      });
      container.addEventListener('mouseleave', () => {
        isPausedByHover = false;
      });

      let startX = 0;
      let startY = 0;
      container.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        isPausedByHover = true;
        ensureSlideLoaded((currentIndex + 1) % slides.length);
      }, { passive: true });

      container.addEventListener('touchend', (e) => {
        isPausedByHover = false;
        if (!e.changedTouches || e.changedTouches.length !== 1) return;
        const dx = e.changedTouches[0].clientX - startX;
        const dy = e.changedTouches[0].clientY - startY;
        if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy)) {
          goToSlide(dx < 0 ? currentIndex + 1 : currentIndex - 1);
          restartAutoplay();
        }
      }, { passive: true });

      if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            isInViewport = entry.isIntersecting;
            if (isInViewport) {
              ensureSlideLoaded(0);
              ensureSlideLoaded((currentIndex + 1) % slides.length);
            }
          });
        }, { rootMargin: '180px 0px' });
        observer.observe(container);
      } else {
        ensureSlideLoaded(0);
        ensureSlideLoaded(1);
      }

      document.addEventListener('villajoglo:langchange', renderLabels);

      renderLabels();
      startAutoplay();
    });
  }

  // ==========================================
  // DOMContentLoaded Initializations
  // ==========================================
  document.addEventListener('DOMContentLoaded', () => {
    applyLang(getPreferredLang());
    updateThemeToggleIcons(document.documentElement.classList.contains('dark'));
    highlightActiveMenu();
    updateWhatsAppLink();
    initUnitFilters();
    initDetailGallery();
    initCardSlideshows();

    window.addEventListener('hashchange', () => {
      highlightActiveMenu();
    });

    // ==========================================
    // THROTTLED STICKY NAVBAR & SCROLL SPY (60fps)
    // ==========================================
    const siteHeader = document.getElementById('siteHeader');
    const currentPath = window.location.pathname.toLowerCase();
    const currentFile = currentPath.substring(currentPath.lastIndexOf('/') + 1);
    const isHomePage = !currentFile || currentFile === '' || currentFile === 'index.html';

    let lastScrolledState = null;
    let scrollRafPending = false;

    function processScrollFrame() {
      scrollRafPending = false;

      if (siteHeader) {
        const isScrolled = window.scrollY > 30;
        if (isScrolled !== lastScrolledState) {
          lastScrolledState = isScrolled;
          if (isScrolled) {
            siteHeader.classList.add('bg-[#FAF7F2]/95', 'dark:bg-[#120E0C]/95', 'shadow-sm', 'border-b', 'border-stone-200/80', 'dark:border-stone-800/80', 'py-3', 'sm:py-4');
            siteHeader.classList.remove('md:py-6', 'py-6');
          } else {
            siteHeader.classList.remove('bg-[#FAF7F2]/95', 'dark:bg-[#120E0C]/95', 'shadow-sm', 'border-b', 'border-stone-200/80', 'dark:border-stone-800/80', 'py-4');
            siteHeader.classList.add('md:py-6');
          }
        }
      }

      if (isHomePage && !window.location.hash) {
        const detected = getActiveSectionFromScroll();
        if (detected && detected !== currentActiveTarget) {
          highlightActiveMenu(detected);
        }
      }
    }

    window.addEventListener('scroll', () => {
      if (!scrollRafPending) {
        scrollRafPending = true;
        window.requestAnimationFrame(processScrollFrame);
      }
    }, { passive: true });
    processScrollFrame();

    // Bind Language switchers
    const langBtns = document.querySelectorAll('[data-lang-btn]');
    langBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const selectedLang = btn.getAttribute('data-lang-btn');
        applyLang(selectedLang);
      });
    });

    // Bind Theme toggles
    const themeToggles = document.querySelectorAll('[data-theme-toggle]');
    themeToggles.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        toggleTheme();
      });
    });

    // ==========================================
    // FULLSCREEN NAVIGATION OVERLAY
    // ==========================================
    const menuToggleBtns = document.querySelectorAll('[data-menu-toggle]');
    const fullscreenNav = document.getElementById('fullscreenNav');

    function openMenu() {
      if (!fullscreenNav) return;
      highlightActiveMenu();
      fullscreenNav.classList.add('is-active');
      document.body.classList.add('overflow-hidden');
      menuToggleBtns.forEach((btn) => btn.classList.add('menu-open'));
    }

    function closeMenu() {
      if (!fullscreenNav) return;
      fullscreenNav.classList.remove('is-active');
      document.body.classList.remove('overflow-hidden');
      menuToggleBtns.forEach((btn) => btn.classList.remove('menu-open'));
    }

    menuToggleBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const isOpen = fullscreenNav && fullscreenNav.classList.contains('is-active');
        if (isOpen) {
          closeMenu();
        } else {
          openMenu();
        }
      });
    });

    if (fullscreenNav) {
      const navLinks = fullscreenNav.querySelectorAll('a[href]');
      navLinks.forEach((link) => {
        link.addEventListener('click', () => {
          const target = link.getAttribute('data-nav-item');
          if (target) {
            highlightActiveMenu(target);
          }
          closeMenu();
        });
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && fullscreenNav && fullscreenNav.classList.contains('is-active')) {
        closeMenu();
      }
    });

    // ==========================================
    // BOOKING CARD DATE PICKER & WHATSAPP SYNC
    // ==========================================
    const checkinInput = document.getElementById('bookCheckin');
    const checkoutInput = document.getElementById('bookCheckout');
    const guestsSelect = document.getElementById('bookGuests');
    const waBookingBtn = document.getElementById('waBookingBtn');
    const bookingCheckboxes = document.querySelectorAll('.booking-request-cb');

    if (checkinInput && checkoutInput) {
      const today = new Date();
      const checkinDate = new Date();
      checkinDate.setDate(today.getDate() + 3);
      const checkoutDate = new Date();
      checkoutDate.setDate(today.getDate() + 5);

      const formatDate = (d) => d.toISOString().split('T')[0];
      checkinInput.value = formatDate(checkinDate);
      checkoutInput.value = formatDate(checkoutDate);
      checkinInput.min = formatDate(today);
      checkoutInput.min = formatDate(today);

      checkinInput.addEventListener('change', updateWhatsAppLink);
      checkoutInput.addEventListener('change', updateWhatsAppLink);
    }

    if (guestsSelect) {
      guestsSelect.addEventListener('change', updateWhatsAppLink);
    }

    if (bookingCheckboxes.length > 0) {
      bookingCheckboxes.forEach((cb) => {
        cb.addEventListener('change', updateWhatsAppLink);
      });
    }

    if (waBookingBtn) {
      updateWhatsAppLink();
    }

    // ==========================================
    // AOS INIT (Lightweight for mobile & reduced motion)
    // ==========================================
    if (typeof AOS !== 'undefined') {
      AOS.init({
        duration: 650,
        once: true,
        offset: 40,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
        disable: () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      });
    }
  });
})();
