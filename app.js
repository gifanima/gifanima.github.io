(() => {
  // ===== Mobile menu =====
  const navToggle = document.getElementById('navToggle');
  const mobileMenu = document.getElementById('mobileMenu');
  if (navToggle && mobileMenu) {
    navToggle.addEventListener('click', () => {
      const isHidden = mobileMenu.hasAttribute('hidden');
      if (isHidden) {
        mobileMenu.removeAttribute('hidden');
        navToggle.setAttribute('aria-expanded', 'true');
      } else {
        mobileMenu.setAttribute('hidden', '');
        navToggle.setAttribute('aria-expanded', 'false');
      }
    });
    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileMenu.setAttribute('hidden', '');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // ===== Toast helper =====
  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2300);
  }

  // ===== OS Detection (highlight Windows or Linux) =====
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
    if (heroWinBtn && heroLinuxBtn) {
      heroWinBtn.classList.replace('btn-primary', 'btn-secondary');
      heroLinuxBtn.classList.replace('btn-secondary', 'btn-primary');
    }
  } else if (isWindows) {
    cardWin?.classList.add('recommended');
    winBadge?.removeAttribute('hidden');
    if (detectedOsText) {
      detectedOsText.innerHTML = 'Sistema detectado: <strong>Windows</strong> — recomendamos o executável portátil <code>gifanima.exe</code> (v2.5.4).';
    }
  }

  // ===== Copy buttons (SHA-256 & Linux command) =====
  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.getAttribute('data-copy') || '';
      try {
        await navigator.clipboard.writeText(value);
        const orig = btn.textContent;
        btn.textContent = 'Copiado!';
        showToast('Copiado para a área de transferência');
        setTimeout(() => { btn.textContent = orig; }, 1600);
      } catch {
        showToast('Selecione o texto manualmente para copiar');
      }
    });
  });

  // ===== Live clock in desktop preview =====
  const stageClock = document.getElementById('stageClock');
  function updateClock() {
    if (!stageClock) return;
    const now = new Date();
    stageClock.textContent = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }
  updateClock();
  setInterval(updateClock, 30000);

  // ===== Interactive Desktop Pet Playground =====
  const stage = document.getElementById('playgroundStage');
  const pets = Array.from(document.querySelectorAll('.pet-sprite'));
  const activeScaleBadge = document.getElementById('activeScaleBadge');
  const stageModeLabel = document.getElementById('stageModeLabel');

  const btnAddPet = document.getElementById('btnAddPet');
  const btnPausePets = document.getElementById('btnPausePets');
  const btnLockPets = document.getElementById('btnLockPets');
  const btnLayerMode = document.getElementById('btnLayerMode');
  const btnCheckerToggle = document.getElementById('btnCheckerToggle');
  const btnResetPets = document.getElementById('btnResetPets');

  const initialPets = [
    { left: 52, top: 22, scale: 1.0, visible: true },
    { left: 20, top: 44, scale: 0.92, visible: true },
    { left: 62, top: 60, scale: 1.05, visible: false },
    { left: 34, top: 18, scale: 0.95, visible: false },
  ];

  const state = {
    locked: false,
    paused: false,
    desktopOnly: false,
    checker: false,
    scales: initialPets.map((p) => p.scale),
    activeIdx: 0,
    drag: null,
  };

  function applyScale(pet, scale) {
    const clamped = Math.max(0.45, Math.min(1.85, scale));
    const idx = Number(pet.dataset.pet);
    state.scales[idx] = clamped;
    pet.style.transform = `scale(${clamped.toFixed(2)})`;
    pet.style.transformOrigin = 'center center';
    const pct = `${Math.round(clamped * 100)}%`;
    const tag = pet.querySelector('.pet-tag');
    if (tag) tag.textContent = pct;
    if (idx === state.activeIdx && activeScaleBadge) {
      activeScaleBadge.textContent = pct;
    }
  }

  function selectPet(pet) {
    pets.forEach((p) => p.classList.remove('selected'));
    pet.classList.add('selected');
    state.activeIdx = Number(pet.dataset.pet);
    if (activeScaleBadge) {
      activeScaleBadge.textContent = `${Math.round(state.scales[state.activeIdx] * 100)}%`;
    }
  }

  pets.forEach((pet, i) => {
    applyScale(pet, initialPets[i].scale);

    // Drag with Pointer Events
    pet.addEventListener('pointerdown', (e) => {
      selectPet(pet);
      if (state.locked) return;
      e.preventDefault();
      pet.setPointerCapture(e.pointerId);
      pet.classList.add('dragging');
      const stageRect = stage.getBoundingClientRect();
      const petRect = pet.getBoundingClientRect();
      state.drag = {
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
      const maxY = stageRect.height - pet.offsetHeight - 36;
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

    // Resize with mouse wheel
    pet.addEventListener('wheel', (e) => {
      if (state.locked) return;
      e.preventDefault();
      selectPet(pet);
      const delta = e.deltaY < 0 ? 0.08 : -0.08;
      applyScale(pet, state.scales[i] + delta);
    }, { passive: false });
  });

  btnAddPet?.addEventListener('click', () => {
    const hidden = pets.find((p) => p.style.display === 'none');
    if (hidden) {
      hidden.style.display = 'block';
      selectPet(hidden);
      showToast(`${hidden.dataset.name} adicionado à tela`);
    } else {
      showToast('Todos os pets da prévia já estão na tela');
    }
  });

  btnPausePets?.addEventListener('click', () => {
    state.paused = !state.paused;
    stage?.classList.toggle('paused', state.paused);
    btnPausePets.classList.toggle('active', state.paused);
    btnPausePets.textContent = state.paused ? 'Retomar' : 'Pausar';
  });

  btnLockPets?.addEventListener('click', () => {
    state.locked = !state.locked;
    stage?.classList.toggle('locked', state.locked);
    btnLockPets.classList.toggle('active', state.locked);
    btnLockPets.textContent = state.locked ? 'Travado' : 'Travar';
  });

  btnLayerMode?.addEventListener('click', () => {
    state.desktopOnly = !state.desktopOnly;
    stage?.classList.toggle('desktop-only', state.desktopOnly);
    btnLayerMode.classList.toggle('active', state.desktopOnly);
    btnLayerMode.textContent = state.desktopOnly ? 'Desktop' : 'No topo';
    if (stageModeLabel) {
      stageModeLabel.textContent = state.desktopOnly ? 'Modo: Apenas desktop' : 'Modo: Acima de tudo';
    }
  });

  btnCheckerToggle?.addEventListener('click', () => {
    state.checker = !state.checker;
    stage?.classList.toggle('checker', state.checker);
    btnCheckerToggle.classList.toggle('active', state.checker);
  });

  btnResetPets?.addEventListener('click', () => {
    pets.forEach((pet, i) => {
      pet.style.left = `${initialPets[i].left}%`;
      pet.style.top = `${initialPets[i].top}%`;
      pet.style.display = initialPets[i].visible ? 'block' : 'none';
      applyScale(pet, initialPets[i].scale);
    });
    state.locked = false;
    state.paused = false;
    state.desktopOnly = false;
    stage?.classList.remove('locked', 'paused', 'desktop-only');
    btnPausePets?.classList.remove('active');
    btnLockPets?.classList.remove('active');
    btnLayerMode?.classList.remove('active');
    if (btnPausePets) btnPausePets.textContent = 'Pausar';
    if (btnLockPets) btnLockPets.textContent = 'Travar';
    if (btnLayerMode) btnLayerMode.textContent = 'No topo';
    if (stageModeLabel) stageModeLabel.textContent = 'Modo: Acima de tudo';
    selectPet(pets[0]);
  });

  // ===== Real App Screenshot Showcase =====
  const tabsData = {
    natela: {
      title: 'gifanima — Na Tela',
      src: 'assets/screen-natela.png',
      alt: 'Tela Na Tela do gifanima mostrando um chibi ativo na área de trabalho',
      caption: '<strong>GIFs na Tela:</strong> alterne entre modo desktop ou sobreposto, use ações globais (<em>Pausar todos</em>, <em>Ocultar todos</em>, <em>Centralizar</em>, <em>Limpar</em>) e ajuste cada animação individualmente.',
    },
    biblioteca: {
      title: 'gifanima — Biblioteca Local',
      src: 'assets/screen-biblioteca.png',
      alt: 'Tela Biblioteca Local do gifanima com três GIFs salvos',
      caption: '<strong>Biblioteca Local:</strong> seus GIFs salvos ficam organizados em grade com prévia transparente. Importe arquivos do PC, abra a pasta ou adicione à tela com 1 clique.',
    },
    online: {
      title: 'gifanima — Repositório Online',
      src: 'assets/screen-online.png',
      alt: 'Tela Repositório Online do gifanima com busca e tags rápidas',
      caption: '<strong>Repositório Online:</strong> busque em 6 fontes por personagem ou tag (<em>Chibi Transparente</em>, <em>Miku</em>, <em>Frieren</em>, <em>Naruto</em> e mais) e envie direto para a tela ou biblioteca.',
    },
    config: {
      title: 'gifanima — Configurações',
      src: 'assets/screen-config.png',
      alt: 'Tela de Configurações do gifanima com preferências de bandeja, Win+D e inicialização',
      caption: '<strong>Configurações:</strong> tudo salvo automaticamente em <code>%APPDATA%\\gifanima\\config.json</code> — bandeja do sistema, sobrepor janelas (seguro no Win+D), travar novos GIFs, scroll e início automático.',
    },
    sobre: {
      title: 'gifanima — Sobre',
      src: 'assets/screen-sobre.png',
      alt: 'Tela Sobre do gifanima 2.4.0 com o mascote e lista de fontes',
      caption: '<strong>Sobre:</strong> executável nativo ultra-leve <code>Win32 + GDI + WinHTTP</code> (zero DLLs extras) com suporte integrado a Safebooru, Danbooru SFW, nekos.best, OtakuGIFs, Kawaii.red e LofiBot.',
    },
  };

  const showcaseTabs = document.querySelectorAll('.showcase-tab');
  const showcaseImg = document.getElementById('showcaseImg');
  const showcaseTitle = document.getElementById('showcaseWindowTitle');
  const showcaseCaption = document.getElementById('showcaseCaption');

  showcaseTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const key = tab.dataset.tab;
      const data = tabsData[key];
      if (!data || tab.classList.contains('active')) return;

      showcaseTabs.forEach((t) => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');

      if (showcaseImg) {
        showcaseImg.classList.add('fade');
        setTimeout(() => {
          showcaseImg.src = data.src;
          showcaseImg.alt = data.alt;
          if (showcaseTitle) showcaseTitle.textContent = data.title;
          if (showcaseCaption) showcaseCaption.innerHTML = data.caption;
          showcaseImg.classList.remove('fade');
        }, 160);
      }
    });
  });

  // ===== Lightbox =====
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxCloseBg = document.getElementById('lightboxCloseBg');
  const zoomBtn = document.getElementById('zoomBtn');

  function openLightbox() {
    if (!lightbox || !lightboxImg || !showcaseImg) return;
    lightboxImg.src = showcaseImg.src;
    lightboxImg.alt = showcaseImg.alt;
    lightbox.removeAttribute('hidden');
  }

  function closeLightbox() {
    lightbox?.setAttribute('hidden', '');
  }

  showcaseImg?.addEventListener('click', openLightbox);
  zoomBtn?.addEventListener('click', openLightbox);
  lightboxClose?.addEventListener('click', closeLightbox);
  lightboxCloseBg?.addEventListener('click', closeLightbox);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeLightbox();
  });
})();
