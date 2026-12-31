(() => {
  // ===== Pause ambient orbs when tab is hidden (0% background CPU) =====
  const syncVisibility = () => {
    document.body.classList.toggle('tab-hidden', document.hidden);
  };
  document.addEventListener('visibilitychange', syncVisibility);
  syncVisibility();

  // ===== Subtle scroll reveal (runs once, GPU-composited) =====
  const revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  // ===== Mobile menu =====
  const navToggle = document.getElementById('navToggle');
  const mobileMenu = document.getElementById('mobileMenu');
  if (navToggle && mobileMenu) {
    navToggle.addEventListener('click', () => {
      const isHidden = mobileMenu.hasAttribute('hidden');
      mobileMenu.toggleAttribute('hidden', !isHidden);
      navToggle.setAttribute('aria-expanded', String(isHidden));
    });
    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileMenu.setAttribute('hidden', '');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // ===== Toast =====
  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  // ===== OS Detection (consistent across hero AND download cards) =====
  const ua = (navigator.userAgent || '').toLowerCase();
  const isLinux = ua.includes('linux') && !ua.includes('android');
  const isWindows = ua.includes('win');
  const cardWin = document.getElementById('cardWindows');
  const cardLinux = document.getElementById('cardLinux');
  const winBadge = document.getElementById('winRecBadge');
  const linuxBadge = document.getElementById('linuxRecBadge');
  const detectedOsText = document.getElementById('detectedOsText');
  const heroWinBtn = document.getElementById('heroWinBtn');
  const heroLinuxBtn = document.getElementById('heroLinuxBtn');

  if (isLinux) {
    cardLinux?.classList.add('recommended');
    linuxBadge?.removeAttribute('hidden');
    if (detectedOsText) {
      detectedOsText.innerHTML = 'Sistema detectado: <strong>Linux (x86_64)</strong> — recomendamos o pacote AppImage.';
    }
    heroWinBtn?.classList.replace('btn-primary', 'btn-secondary');
    heroLinuxBtn?.classList.replace('btn-secondary', 'btn-primary');
    cardWin?.querySelector('.btn')?.classList.replace('btn-primary', 'btn-secondary');
    cardLinux?.querySelector('.btn')?.classList.replace('btn-secondary', 'btn-primary');
  } else if (isWindows) {
    cardWin?.classList.add('recommended');
    winBadge?.removeAttribute('hidden');
    if (detectedOsText) {
      detectedOsText.innerHTML = 'Sistema detectado: <strong>Windows</strong> — recomendamos o executável <code>gifanima.exe</code> (v2.10.3).';
    }
  }

  // ===== Copy buttons =====
  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.getAttribute('data-copy') || '';
      try {
        await navigator.clipboard.writeText(value);
        const orig = btn.textContent;
        btn.textContent = 'Copiado';
        showToast('Copiado para a área de transferência');
        setTimeout(() => { btn.textContent = orig; }, 1500);
      } catch {
        showToast('Selecione o texto manualmente para copiar');
      }
    });
  });

  // ===== Minimalist Floating Interactive Canvas =====
  const canvas = document.getElementById('pvCanvas');
  const pets = Array.from(document.querySelectorAll('.pv-pet'));
  const modeTopBtn = document.getElementById('pvModeTop');
  const modeDeskBtn = document.getElementById('pvModeDesk');
  const pauseBtn = document.getElementById('pvPauseBtn');
  const resetBtn = document.getElementById('pvResetBtn');

  const menu = document.getElementById('pvMenu');
  const menuFlip = document.getElementById('pvMenuFlip');
  const menuCenter = document.getElementById('pvMenuCenter');
  const menuScale = document.getElementById('pvMenuScale');
  const menuScaleVal = document.getElementById('pvMenuScaleVal');

  const defaults = [
    { left: 14, top: 28, scale: 1.0, flipped: false },
    { left: 56, top: 26, scale: 1.0, flipped: false },
  ];

  const pv = {
    paused: false,
    desktopOnly: false,
    activeIdx: 0,
    drag: null,
    sizeTimer: null,
    pets: defaults.map((p) => ({ ...p })),
  };

  function applyPet(idx, showSize = false) {
    const el = pets[idx];
    const p = pv.pets[idx];
    if (!el || !p) return;
    p.scale = Math.max(0.55, Math.min(1.55, p.scale));
    el.style.transform = `scale(${p.scale.toFixed(2)})`;
    el.classList.toggle('flipped', p.flipped);
    const badge = el.querySelector('.pv-size');
    const pct = `${Math.round(p.scale * 100)}%`;
    if (badge) badge.textContent = pct;
    if (idx === pv.activeIdx) {
      if (menuScale) menuScale.value = String(Math.round(p.scale * 100));
      if (menuScaleVal) menuScaleVal.textContent = pct;
    }
    if (showSize) {
      el.classList.add('show-size');
      clearTimeout(pv.sizeTimer);
      pv.sizeTimer = setTimeout(() => el.classList.remove('show-size'), 750);
    }
  }

  function closeMiniPanel() {
    menu?.setAttribute('hidden', '');
  }

  function openMenu(idx, clientX, clientY) {
    if (!menu || !canvas) return;
    pv.activeIdx = idx;
    const rect = canvas.getBoundingClientRect();
    menu.removeAttribute('hidden');
    const mw = menu.offsetWidth || 176;
    const mh = menu.offsetHeight || 100;
    const x = Math.max(12, Math.min(rect.width - mw - 12, clientX - rect.left + 8));
    const y = Math.max(12, Math.min(rect.height - mh - 12, clientY - rect.top + 8));
    menu.style.left = `${x}px`;
    menu.style.top = `${y}px`;
    applyPet(idx, false);
  }

  const pvRing = document.getElementById('pvRing');

  function triggerPulse() {
    if (!pvRing) return;
    pvRing.classList.remove('pulse');
    void pvRing.offsetWidth;
    pvRing.classList.add('pulse');
  }

  function setMode(desktopOnly) {
    if (pv.desktopOnly !== desktopOnly) triggerPulse();
    pv.desktopOnly = desktopOnly;
    canvas?.classList.toggle('desktop-only', desktopOnly);
    modeTopBtn?.classList.toggle('active', !desktopOnly);
    modeTopBtn?.setAttribute('aria-pressed', String(!desktopOnly));
    modeDeskBtn?.classList.toggle('active', desktopOnly);
    modeDeskBtn?.setAttribute('aria-pressed', String(desktopOnly));
  }

  canvas?.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    const px = ((e.clientX - r.left) / Math.max(1, r.width)) * 100;
    const py = ((e.clientY - r.top) / Math.max(1, r.height)) * 100;
    canvas.style.setProperty('--mx', `${px.toFixed(1)}%`);
    canvas.style.setProperty('--my', `${py.toFixed(1)}%`);
  });

  function capturePetFrame(pet) {
    const img = pet.querySelector('img');
    const freeze = pet.querySelector('.pv-freeze');
    if (!img || !freeze || !freeze.getContext) return;
    if (!img.complete || img.naturalWidth === 0) {
      img.addEventListener('load', () => {
        if (pv.paused) capturePetFrame(pet);
      }, { once: true });
      return;
    }
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (freeze.width !== w || freeze.height !== h) {
      freeze.width = w;
      freeze.height = h;
    }
    const ctx = freeze.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
  }

  function setPaused(paused) {
    pv.paused = paused;
    if (paused) {
      pets.forEach(capturePetFrame);
    }
    canvas?.classList.toggle('paused', paused);
    pauseBtn?.classList.toggle('active', paused);
    pauseBtn?.setAttribute('aria-pressed', String(paused));
    if (pauseBtn) pauseBtn.textContent = paused ? 'Tocar' : 'Pausar';
  }

  pets.forEach((pet, i) => {
    applyPet(i, false);

    pet.addEventListener('pointerdown', (e) => {
      if (e.button === 2) return;
      pv.activeIdx = i;
      closeMiniPanel();
      e.preventDefault();
      pet.setPointerCapture(e.pointerId);
      pet.classList.add('dragging');
      const canvasRect = canvas.getBoundingClientRect();
      const petRect = pet.getBoundingClientRect();
      pv.drag = {
        pet,
        pointerId: e.pointerId,
        offsetX: e.clientX - petRect.left,
        offsetY: e.clientY - petRect.top,
        canvasRect,
      };
    });

    pet.addEventListener('pointermove', (e) => {
      if (!pv.drag || pv.drag.pet !== pet || pv.drag.pointerId !== e.pointerId) return;
      const { canvasRect, offsetX, offsetY } = pv.drag;
      let x = e.clientX - canvasRect.left - offsetX;
      let y = e.clientY - canvasRect.top - offsetY;
      x = Math.max(4, Math.min(canvasRect.width - pet.offsetWidth - 4, x));
      y = Math.max(4, Math.min(canvasRect.height - pet.offsetHeight - 4, y));
      pet.style.left = `${(x / canvasRect.width) * 100}%`;
      pet.style.top = `${(y / canvasRect.height) * 100}%`;
    });

    const endDrag = () => {
      if (pv.drag && pv.drag.pet === pet) {
        pet.classList.remove('dragging');
        pv.drag = null;
      }
    };
    pet.addEventListener('pointerup', endDrag);
    pet.addEventListener('pointercancel', endDrag);

    pet.addEventListener('wheel', (e) => {
      e.preventDefault();
      pv.activeIdx = i;
      pv.pets[i].scale += e.deltaY < 0 ? 0.08 : -0.08;
      applyPet(i, true);
    }, { passive: false });

    pet.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      openMenu(i, e.clientX, e.clientY);
    });
  });

  canvas?.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.pv-menu') && !e.target.closest('.pv-pet')) {
      closeMiniPanel();
    }
  });

  menuFlip?.addEventListener('click', () => {
    pv.pets[pv.activeIdx].flipped = !pv.pets[pv.activeIdx].flipped;
    applyPet(pv.activeIdx, false);
  });

  menuCenter?.addEventListener('click', () => {
    const d = defaults[pv.activeIdx];
    pv.pets[pv.activeIdx] = { ...d };
    pets[pv.activeIdx].style.left = `${d.left}%`;
    pets[pv.activeIdx].style.top = `${d.top}%`;
    applyPet(pv.activeIdx, false);
    closeMiniPanel();
  });

  menuScale?.addEventListener('input', () => {
    pv.pets[pv.activeIdx].scale = Number(menuScale.value) / 100;
    applyPet(pv.activeIdx, true);
  });

  modeTopBtn?.addEventListener('click', () => setMode(false));
  modeDeskBtn?.addEventListener('click', () => setMode(true));
  pauseBtn?.addEventListener('click', () => setPaused(!pv.paused));
  resetBtn?.addEventListener('click', () => {
    defaults.forEach((d, i) => {
      pv.pets[i] = { ...d };
      pets[i].style.left = `${d.left}%`;
      pets[i].style.top = `${d.top}%`;
      applyPet(i, false);
    });
    setMode(false);
    setPaused(false);
    closeMiniPanel();
  });

  // ===== Instant Preloaded Screenshot Showcase (0ms delay, zero old-frame lag!) =====
  const tabMeta = {
    natela: {
      title: 'gifanima — Na Tela',
      caption: '<strong>GIFs na Tela:</strong> pause, oculte, centralize ou ajuste o tamanho de cada animação ativa em tempo real.',
    },
    biblioteca: {
      title: 'gifanima — Biblioteca Local',
      caption: '<strong>Biblioteca Local:</strong> seus GIFs salvos em grade com prévia transparente. Importe do PC ou adicione à tela em um clique.',
    },
    online: {
      title: 'gifanima — Repositório Online',
      caption: '<strong>Repositório Online:</strong> busque em 8 fontes por personagem ou categoria (Chibi, Miku, Naruto, Frieren e mais).',
    },
    config: {
      title: 'gifanima — Configurações',
      caption: '<strong>Configurações:</strong> bandeja do sistema, início automático, restauração de sessão e camada acima das janelas.',
    },
    sobre: {
      title: 'gifanima — Sobre',
      caption: '<strong>Sobre:</strong> motor nativo ultra-leve com foco em GIFs animados transparentes e 8 fontes integradas.',
    },
  };

  const showcaseTabs = document.querySelectorAll('.showcase-tab');
  const showcaseImgs = document.querySelectorAll('.showcase-img');
  const showcaseTitle = document.getElementById('showcaseWindowTitle');
  const showcaseCaption = document.getElementById('showcaseCaption');

  // Eagerly decode every screenshot once on idle so tab switches are 100% instant
  showcaseImgs.forEach((img) => {
    if (img.decode) img.decode().catch(() => {});
  });

  showcaseTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const key = tab.dataset.tab;
      const meta = tabMeta[key];
      if (!meta || tab.classList.contains('active')) return;

      showcaseTabs.forEach((t) => {
        const isOn = t === tab;
        t.classList.toggle('active', isOn);
        t.setAttribute('aria-selected', String(isOn));
      });
      showcaseImgs.forEach((img) => {
        img.classList.toggle('active', img.dataset.tab === key);
      });
      if (showcaseTitle) showcaseTitle.textContent = meta.title;
      if (showcaseCaption) showcaseCaption.innerHTML = meta.caption;
    });
  });

  // ===== Lightbox =====
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxCloseBg = document.getElementById('lightboxCloseBg');
  const zoomBtn = document.getElementById('zoomBtn');

  function openLightbox() {
    const active = document.querySelector('.showcase-img.active');
    if (!lightbox || !lightboxImg || !active) return;
    lightboxImg.src = active.src;
    lightboxImg.alt = active.alt;
    lightbox.removeAttribute('hidden');
  }

  function closeLightbox() {
    lightbox?.setAttribute('hidden', '');
  }

  showcaseImgs.forEach((img) => img.addEventListener('click', openLightbox));
  zoomBtn?.addEventListener('click', openLightbox);
  lightboxClose?.addEventListener('click', closeLightbox);
  lightboxCloseBg?.addEventListener('click', closeLightbox);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeLightbox();
      closeMiniPanel();
    }
  });

  // ===== Subtle Drifting Sakura Petals & Sparkles Canvas =====
  const fx = document.getElementById('fxCanvas');
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (fx && fx.getContext && !reducedMotion) {
    const ctx = fx.getContext('2d');
    let W = 0, H = 0, dpr = 1, rafId = 0;

    function resizeFx() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = window.innerWidth;
      H = window.innerHeight;
      fx.width = Math.floor(W * dpr);
      fx.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resizeFx();
    window.addEventListener('resize', resizeFx, { passive: true });

    const petals = Array.from({ length: 18 }, (_, i) => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 3.5 + Math.random() * 5.0,
      vx: -0.25 - Math.random() * 0.40,
      vy: 0.35 + Math.random() * 0.55,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.022,
      sway: Math.random() * Math.PI * 2,
      alpha: 0.14 + Math.random() * 0.22,
      pink: i % 3 !== 0,
    }));

    const sparks = Array.from({ length: 14 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 1.0 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2,
      speed: 0.015 + Math.random() * 0.022,
    }));

    function drawFrame() {
      if (document.hidden) { rafId = 0; return; }
      ctx.clearRect(0, 0, W, H);

      for (const p of petals) {
        p.sway += 0.016;
        p.x += p.vx + Math.sin(p.sway) * 0.25;
        p.y += p.vy;
        p.rot += p.vrot;
        if (p.y > H + 20 || p.x < -20) {
          p.x = Math.random() * (W + 120);
          p.y = -18 - Math.random() * 60;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.pink ? '#ff8ac4' : '#d2b4ff';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r, p.r * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const s of sparks) {
        s.phase += s.speed;
        const a = 0.06 + (Math.sin(s.phase) * 0.5 + 0.5) * 0.28;
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.globalAlpha = a;
        ctx.fillStyle = '#ffd2e8';
        ctx.beginPath();
        ctx.moveTo(0, -s.r * 2.4);
        ctx.quadraticCurveTo(0, 0, s.r * 2.4, 0);
        ctx.quadraticCurveTo(0, 0, 0, s.r * 2.4);
        ctx.quadraticCurveTo(0, 0, -s.r * 2.4, 0);
        ctx.quadraticCurveTo(0, 0, 0, -s.r * 2.4);
        ctx.fill();
        ctx.restore();
      }

      rafId = requestAnimationFrame(drawFrame);
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !rafId) rafId = requestAnimationFrame(drawFrame);
    });
    rafId = requestAnimationFrame(drawFrame);
  }
})();
