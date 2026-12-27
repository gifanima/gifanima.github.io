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
      detectedOsText.innerHTML = 'Sistema detectado: <strong>Windows</strong> — recomendamos o executável <code>gifanima.exe</code> (v2.5.4).';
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

  // ===== Live clock =====
  const stageClock = document.getElementById('stageClock');
  function updateClock() {
    if (!stageClock) return;
    stageClock.textContent = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }
  updateClock();
  setInterval(updateClock, 30000);

  // ===== Fluid Interactive Desktop Preview + Live Right-Click Mini Panel =====
  const stage = document.getElementById('playgroundStage');
  const pets = Array.from(document.querySelectorAll('.pet-sprite'));
  const activeScaleBadge = document.getElementById('activeScaleBadge');
  const stageModeLabel = document.getElementById('stageModeLabel');

  const btnAddPet = document.getElementById('btnAddPet');
  const btnOpenPanel = document.getElementById('btnOpenPanel');
  const btnPausePets = document.getElementById('btnPausePets');
  const btnLockPets = document.getElementById('btnLockPets');
  const btnLayerMode = document.getElementById('btnLayerMode');
  const btnCheckerToggle = document.getElementById('btnCheckerToggle');
  const btnResetPets = document.getElementById('btnResetPets');

  const miniPanel = document.getElementById('miniPanel');
  const mpDot = document.getElementById('mpDot');
  const mpTitle = document.getElementById('mpTitle');
  const mpResetScale = document.getElementById('mpResetScale');
  const mpPause = document.getElementById('mpPause');
  const mpLock = document.getElementById('mpLock');
  const mpTop = document.getElementById('mpTop');
  const mpFlip = document.getElementById('mpFlip');
  const mpScale = document.getElementById('mpScale');
  const mpScaleVal = document.getElementById('mpScaleVal');
  const mpOpacity = document.getElementById('mpOpacity');
  const mpOpacityVal = document.getElementById('mpOpacityVal');

  const initialPets = [
    { left: 16, top: 34, scale: 1.0, opacity: 1.0, flipped: false, visible: true },
    { left: 52, top: 24, scale: 1.05, opacity: 1.0, flipped: false, visible: true },
    { left: 60, top: 56, scale: 1.05, opacity: 1.0, flipped: false, visible: false },
    { left: 34, top: 14, scale: 0.95, opacity: 1.0, flipped: false, visible: false },
  ];

  const state = {
    locked: false,
    paused: false,
    desktopOnly: false,
    checker: false,
    activeIdx: 0,
    drag: null,
    pets: initialPets.map((p) => ({ ...p })),
  };

  function syncPanelUI() {
    const p = state.pets[state.activeIdx];
    const el = pets[state.activeIdx];
    if (!p || !el) return;
    const pct = `${Math.round(p.scale * 100)}%`;
    const opPct = `${Math.round(p.opacity * 100)}%`;
    if (activeScaleBadge) activeScaleBadge.textContent = pct;
    if (mpTitle) mpTitle.textContent = el.dataset.name || 'GIF';
    if (mpResetScale) mpResetScale.textContent = pct;
    if (mpScale) mpScale.value = String(Math.round(p.scale * 100));
    if (mpScaleVal) mpScaleVal.textContent = pct;
    if (mpOpacity) mpOpacity.value = String(Math.round(p.opacity * 100));
    if (mpOpacityVal) mpOpacityVal.textContent = opPct;

    mpDot?.classList.toggle('paused', state.paused);
    mpDot?.classList.toggle('locked', !state.paused && state.locked);
    mpPause?.classList.toggle('active', state.paused);
    if (mpPause) mpPause.querySelector('span').textContent = state.paused ? 'Tocar' : 'Pausar';
    mpLock?.classList.toggle('active', state.locked);
    if (mpLock) mpLock.querySelector('span').textContent = state.locked ? 'Travado' : 'Travar';
    mpTop?.classList.toggle('active', !state.desktopOnly);
    if (mpTop) mpTop.querySelector('span').textContent = state.desktopOnly ? 'Fundo' : 'Topo';
    mpFlip?.classList.toggle('active', p.flipped);
  }

  function applyPet(idx) {
    const el = pets[idx];
    const p = state.pets[idx];
    if (!el || !p) return;
    p.scale = Math.max(0.45, Math.min(1.75, p.scale));
    p.opacity = Math.max(0.20, Math.min(1.0, p.opacity));
    el.style.transform = `scale(${p.scale.toFixed(2)})`;
    el.style.opacity = p.visible ? String(p.opacity.toFixed(2)) : '0';
    el.style.pointerEvents = p.visible ? 'auto' : 'none';
    el.dataset.hidden = p.visible ? 'false' : 'true';
    el.classList.toggle('flipped', p.flipped);
    const tag = el.querySelector('.pet-tag');
    if (tag) tag.textContent = `${Math.round(p.scale * 100)}%`;
    if (idx === state.activeIdx) syncPanelUI();
  }

  function selectPet(idx) {
    state.activeIdx = idx;
    pets.forEach((p, i) => p.classList.toggle('selected', i === idx));
    syncPanelUI();
  }

  function openMiniPanelAt(clientX, clientY) {
    if (!miniPanel || !stage) return;
    const rect = stage.getBoundingClientRect();
    miniPanel.removeAttribute('hidden');
    const pw = miniPanel.offsetWidth || 210;
    const ph = miniPanel.offsetHeight || 195;
    let x = clientX !== null ? clientX - rect.left + 8 : rect.width - pw - 16;
    let y = clientY !== null ? clientY - rect.top + 8 : rect.height - ph - 44;
    x = Math.max(10, Math.min(rect.width - pw - 10, x));
    y = Math.max(10, Math.min(rect.height - ph - 38, y));
    miniPanel.style.left = `${x}px`;
    miniPanel.style.top = `${y}px`;
    btnOpenPanel?.classList.add('active');
    syncPanelUI();
  }

  function closeMiniPanel() {
    miniPanel?.setAttribute('hidden', '');
    btnOpenPanel?.classList.remove('active');
  }

  function setPaused(val) {
    state.paused = val;
    stage?.classList.toggle('paused', val);
    btnPausePets?.classList.toggle('active', val);
    if (btnPausePets) btnPausePets.textContent = val ? 'Tocar' : 'Pausar';
    syncPanelUI();
  }

  function setLocked(val) {
    state.locked = val;
    stage?.classList.toggle('locked', val);
    btnLockPets?.classList.toggle('active', val);
    if (btnLockPets) btnLockPets.textContent = val ? 'Travado' : 'Travar';
    syncPanelUI();
  }

  function setDesktopOnly(val) {
    state.desktopOnly = val;
    stage?.classList.toggle('desktop-only', val);
    btnLayerMode?.classList.toggle('active', val);
    if (btnLayerMode) btnLayerMode.textContent = val ? 'Desktop' : 'No topo';
    if (stageModeLabel) stageModeLabel.textContent = val ? 'Apenas desktop' : 'Acima de tudo';
    syncPanelUI();
  }

  pets.forEach((pet, i) => {
    applyPet(i);

    pet.addEventListener('pointerdown', (e) => {
      if (e.button === 2) return;
      selectPet(i);
      closeMiniPanel();
      if (state.locked) return;
      e.preventDefault();
      pet.setPointerCapture(e.pointerId);
      pet.classList.add('dragging');
      const stageRect = stage.getBoundingClientRect();
      const petRect = pet.getBoundingClientRect();
      state.drag = {
        idx: i,
        pet,
        pointerId: e.pointerId,
        offsetX: e.clientX - petRect.left,
        offsetY: e.clientY - petRect.top,
        stageRect,
      };
    });

    pet.addEventListener('pointermove', (e) => {
      if (!state.drag || state.drag.pet !== pet || state.drag.pointerId !== e.pointerId) return;
      const { stageRect, offsetX, offsetY } = state.drag;
      let x = e.clientX - stageRect.left - offsetX;
      let y = e.clientY - stageRect.top - offsetY;
      const maxX = stageRect.width - pet.offsetWidth;
      const maxY = stageRect.height - pet.offsetHeight - 32;
      x = Math.max(0, Math.min(maxX, x));
      y = Math.max(0, Math.min(maxY, y));
      pet.style.left = `${(x / stageRect.width) * 100}%`;
      pet.style.top = `${(y / stageRect.height) * 100}%`;
    });

    const endDrag = () => {
      if (state.drag && state.drag.pet === pet) {
        pet.classList.remove('dragging');
        state.drag = null;
      }
    };
    pet.addEventListener('pointerup', endDrag);
    pet.addEventListener('pointercancel', endDrag);

    pet.addEventListener('wheel', (e) => {
      if (state.locked) return;
      e.preventDefault();
      selectPet(i);
      state.pets[i].scale += e.deltaY < 0 ? 0.08 : -0.08;
      applyPet(i);
    }, { passive: false });

    pet.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      selectPet(i);
      openMiniPanelAt(e.clientX, e.clientY);
    });
  });

  // Close mini panel when clicking empty stage area
  stage?.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.mini-panel') && !e.target.closest('.pet-sprite')) {
      closeMiniPanel();
    }
  });

  // Mini panel controls
  mpPause?.addEventListener('click', () => setPaused(!state.paused));
  mpLock?.addEventListener('click', () => setLocked(!state.locked));
  mpTop?.addEventListener('click', () => setDesktopOnly(!state.desktopOnly));
  mpFlip?.addEventListener('click', () => {
    state.pets[state.activeIdx].flipped = !state.pets[state.activeIdx].flipped;
    applyPet(state.activeIdx);
  });
  mpResetScale?.addEventListener('click', () => {
    state.pets[state.activeIdx].scale = 1.0;
    applyPet(state.activeIdx);
  });
  mpScale?.addEventListener('input', () => {
    state.pets[state.activeIdx].scale = Number(mpScale.value) / 100;
    applyPet(state.activeIdx);
  });
  mpOpacity?.addEventListener('input', () => {
    state.pets[state.activeIdx].opacity = Number(mpOpacity.value) / 100;
    applyPet(state.activeIdx);
  });

  // Toolbar controls
  btnAddPet?.addEventListener('click', () => {
    const idx = state.pets.findIndex((p) => !p.visible);
    if (idx !== -1) {
      state.pets[idx].visible = true;
      applyPet(idx);
      selectPet(idx);
      showToast(`${pets[idx].dataset.name} adicionado`);
    } else {
      showToast('Todos os pets da prévia já estão ativos');
    }
  });

  btnOpenPanel?.addEventListener('click', () => {
    if (miniPanel?.hasAttribute('hidden')) openMiniPanelAt(null, null);
    else closeMiniPanel();
  });

  btnPausePets?.addEventListener('click', () => setPaused(!state.paused));
  btnLockPets?.addEventListener('click', () => setLocked(!state.locked));
  btnLayerMode?.addEventListener('click', () => setDesktopOnly(!state.desktopOnly));
  btnCheckerToggle?.addEventListener('click', () => {
    state.checker = !state.checker;
    stage?.classList.toggle('checker', state.checker);
    btnCheckerToggle.classList.toggle('active', state.checker);
  });

  btnResetPets?.addEventListener('click', () => {
    initialPets.forEach((init, i) => {
      state.pets[i] = { ...init };
      pets[i].style.left = `${init.left}%`;
      pets[i].style.top = `${init.top}%`;
      applyPet(i);
    });
    closeMiniPanel();
    setPaused(false);
    setLocked(false);
    setDesktopOnly(false);
    selectPet(0);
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
      caption: '<strong>Repositório Online:</strong> busque em 6 fontes por personagem ou categoria (Chibi, Miku, Naruto, Frieren e mais).',
    },
    config: {
      title: 'gifanima — Configurações',
      caption: '<strong>Configurações:</strong> bandeja do sistema, início automático, restauração de sessão e camada acima das janelas.',
    },
    sobre: {
      title: 'gifanima — Sobre',
      caption: '<strong>Sobre:</strong> motor nativo ultra-leve com foco em GIFs animados transparentes e 6 fontes integradas.',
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
})();
