import { ARTWORKS, LOCKED_PREVIEWS, PALETTES, I18N } from './artworks.js';
import { ColoringEngine } from './engine.js';

let lang = 'es';
let currentArtworkIndex = 0;
let currentPaletteIndex = 0;
let toastTimer = null;

// DOM refs
const stageEl = document.getElementById('stage');
const btnGallery = document.getElementById('btnGallery');
const currentWorldShort = document.getElementById('currentWorldShort');
const btnUndo = document.getElementById('btnUndo');
const btnRedo = document.getElementById('btnRedo');
const btnXray = document.getElementById('btnXray');
const labelXray = document.getElementById('labelXray');
const xrayCounter = document.getElementById('xrayCounter');
const btnSave = document.getElementById('btnSave');
const btnClear = document.getElementById('btnClear');
const btnLang = document.getElementById('btnLang');
const hintBanner = document.getElementById('hintBanner');

const secretCard = document.getElementById('secretCard');
const secretCardCount = document.getElementById('secretCardCount');
const secretCardTitle = document.getElementById('secretCardTitle');
const secretCardNote = document.getElementById('secretCardNote');

const btnZoomIn = document.getElementById('btnZoomIn');
const btnZoomOut = document.getElementById('btnZoomOut');
const btnZoomReset = document.getElementById('btnZoomReset');

const toolStrip = document.getElementById('toolStrip');
const btnInsideLines = document.getElementById('btnInsideLines');
const labelInsideLines = document.getElementById('labelInsideLines');
const sizeSlider = document.getElementById('sizeSlider');
const sizeDot = document.getElementById('sizeDot');
const btnPaletteCycle = document.getElementById('btnPaletteCycle');
const paletteName = document.getElementById('paletteName');
const swatchStrip = document.getElementById('swatchStrip');
const customColorInput = document.getElementById('customColorInput');

const galleryModal = document.getElementById('galleryModal');
const galleryGrid = document.getElementById('galleryGrid');
const btnCloseGallery = document.getElementById('btnCloseGallery');
const btnOpenUnlockFromGallery = document.getElementById('btnOpenUnlockFromGallery');

const unlockModal = document.getElementById('unlockModal');
const btnCloseUnlock = document.getElementById('btnCloseUnlock');
const btnAmazonDemo = document.getElementById('btnAmazonDemo');
const btnClubDemo = document.getElementById('btnClubDemo');
const toastEl = document.getElementById('toast');

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2600);
}

const engine = new ColoringEngine(stageEl, {
  onHistoryChange(canUndo, canRedo) {
    btnUndo.disabled = !canUndo;
    btnRedo.disabled = !canRedo;
  },
  onZoomChange(scale) {
    btnZoomReset.textContent = scale <= 1.04 ? '1:1' : `${scale.toFixed(1)}×`;
  },
  onXrayChange(enabled) {
    btnXray.classList.toggle('active', enabled);
    if (!enabled) {
      secretCard.classList.add('hidden');
    }
    updateHintBanner();
  },
  onSecretsUpdate(found, total, activeSecret) {
    xrayCounter.textContent = `${found}/${total}`;
    if (activeSecret && engine.xrayMode) {
      secretCardCount.textContent = I18N[lang].foundCount(found, total);
      secretCardTitle.textContent = activeSecret.label[lang];
      secretCardNote.textContent = activeSecret.note[lang];
      secretCard.classList.remove('hidden');
    }
  }
});

function updateHintBanner() {
  const art = ARTWORKS[currentArtworkIndex];
  if (engine.xrayMode) {
    hintBanner.textContent = `🔦 ${art.xrayHint[lang]}`;
  } else {
    hintBanner.textContent = I18N[lang].hintTouch;
  }
}

function updateSizeDot() {
  const val = Number(sizeSlider.value);
  const px = Math.max(6, Math.min(20, Math.round(4 + (val / 86) * 16)));
  sizeDot.style.width = `${px}px`;
  sizeDot.style.height = `${px}px`;
  sizeDot.style.background = engine.color;
}

function renderSwatches() {
  const pal = PALETTES[currentPaletteIndex];
  paletteName.textContent = pal.name[lang];
  swatchStrip.innerHTML = '';
  pal.colors.forEach((hex) => {
    const btn = document.createElement('button');
    btn.className = 'swatch' + (engine.color.toLowerCase() === hex.toLowerCase() ? ' active' : '');
    btn.style.background = hex;
    btn.setAttribute('aria-label', hex);
    btn.addEventListener('click', () => {
      setActiveColor(hex);
    });
    swatchStrip.appendChild(btn);
  });
}

function setActiveColor(hex) {
  engine.setColor(hex);
  customColorInput.value = hex;
  updateSizeDot();
  if (engine.tool === 'eraser') {
    selectTool('marker');
  }
  renderSwatches();
}

function selectTool(tool) {
  engine.setTool(tool);
  engine.liveCanvas.classList.toggle('marker-blend', tool === 'marker');
  toolStrip.querySelectorAll('.tool-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tool === tool);
  });
}

function applyTranslations() {
  const t = I18N[lang];
  btnLang.textContent = lang.toUpperCase();
  labelXray.textContent = t.xrayBtn;
  labelInsideLines.textContent = engine.stayInsideLines ? t.insideLinesOn : t.insideLinesOff;

  toolStrip.querySelectorAll('[data-i18n-tool]').forEach((el) => {
    const key = el.dataset.i18nTool;
    el.textContent = t.tools[key];
  });

  document.getElementById('galleryTitle').textContent = t.galleryTitle;
  document.getElementById('gallerySub').textContent = t.gallerySub;
  document.getElementById('unlockCtaTitle').textContent = t.unlockCtaTitle;
  document.getElementById('unlockCtaSub').textContent = t.unlockCtaSub;
  document.getElementById('amazonTitle').textContent = t.amazonTitle;
  document.getElementById('amazonPrice').textContent = t.amazonPrice;
  document.getElementById('amazonDesc').textContent = t.amazonDesc;
  btnAmazonDemo.textContent = t.amazonBtn;
  document.getElementById('clubTitle').textContent = t.clubTitle;
  document.getElementById('clubPrice').textContent = t.clubPrice;
  document.getElementById('clubDesc').textContent = t.clubDesc;
  btnClubDemo.textContent = t.clubBtn;

  const art = ARTWORKS[currentArtworkIndex];
  currentWorldShort.textContent = `M${art.worldNum} · ${art.title[lang]}`;
  renderSwatches();
  renderGallery();
  updateHintBanner();
}

function renderGallery() {
  const t = I18N[lang];
  galleryGrid.innerHTML = '';

  ARTWORKS.forEach((art, idx) => {
    const card = document.createElement('button');
    card.className = 'gallery-card' + (idx === currentArtworkIndex ? ' active' : '');
    card.innerHTML = `
      <div class="gallery-thumb-wrap">
        <img class="gallery-thumb" src="${art.src}" alt="${art.title[lang]}" loading="lazy" />
        <span class="gallery-badge">${t.freeBadge}</span>
      </div>
      <div class="gallery-meta">
        <div class="gallery-world">${art.worldTag[lang]}</div>
        <div class="gallery-title">${art.title[lang]}</div>
      </div>
    `;
    card.addEventListener('click', () => {
      galleryModal.classList.add('hidden');
      loadPage(idx);
    });
    galleryGrid.appendChild(card);
  });

  LOCKED_PREVIEWS.forEach((item) => {
    const card = document.createElement('button');
    card.className = 'gallery-card locked';
    card.innerHTML = `
      <div class="gallery-thumb-wrap">
        <img class="gallery-thumb" src="${item.src}" alt="${item.title[lang]}" loading="lazy" />
        <span class="gallery-badge">${t.lockedBadge}</span>
        <div class="lock-overlay">🔒</div>
      </div>
      <div class="gallery-meta">
        <div class="gallery-world">${item.worldTag[lang]}</div>
        <div class="gallery-title">${item.title[lang]}</div>
      </div>
    `;
    card.addEventListener('click', () => {
      galleryModal.classList.add('hidden');
      unlockModal.classList.remove('hidden');
    });
    galleryGrid.appendChild(card);
  });
}

async function loadPage(index) {
  currentArtworkIndex = index;
  const art = ARTWORKS[index];
  currentWorldShort.textContent = `M${art.worldNum} · ${art.title[lang]}`;

  // Switch to the recommended palette for this world
  const palIdx = PALETTES.findIndex((p) => p.id === art.defaultPalette);
  if (palIdx >= 0) {
    currentPaletteIndex = palIdx;
    engine.setColor(PALETTES[palIdx].colors[0]);
    customColorInput.value = engine.color;
    updateSizeDot();
  }

  secretCard.classList.add('hidden');
  await engine.loadArtwork(art);
  renderSwatches();
  renderGallery();
  updateHintBanner();
}

// Event bindings
toolStrip.addEventListener('click', (e) => {
  const btn = e.target.closest('.tool-btn');
  if (!btn) return;
  selectTool(btn.dataset.tool);
});

btnInsideLines.addEventListener('click', () => {
  const next = !engine.stayInsideLines;
  engine.setStayInsideLines(next);
  btnInsideLines.classList.toggle('active', next);
  btnInsideLines.setAttribute('aria-pressed', String(next));
  labelInsideLines.textContent = next ? I18N[lang].insideLinesOn : I18N[lang].insideLinesOff;
});

sizeSlider.addEventListener('input', () => {
  engine.setBrushSize(sizeSlider.value);
  updateSizeDot();
});

btnPaletteCycle.addEventListener('click', () => {
  currentPaletteIndex = (currentPaletteIndex + 1) % PALETTES.length;
  const pal = PALETTES[currentPaletteIndex];
  setActiveColor(pal.colors[0]);
});

customColorInput.addEventListener('input', (e) => {
  setActiveColor(e.target.value);
});

btnUndo.addEventListener('click', () => engine.undo());
btnRedo.addEventListener('click', () => engine.redo());
btnXray.addEventListener('click', () => engine.setXrayMode(!engine.xrayMode));

btnClear.addEventListener('click', () => {
  if (confirm(I18N[lang].clearConfirm)) {
    engine.clearPage();
  }
});

btnSave.addEventListener('click', () => {
  const url = engine.exportPNG();
  const a = document.createElement('a');
  a.href = url;
  a.download = `3am-${ARTWORKS[currentArtworkIndex].id}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  showToast(I18N[lang].savedToast);
});

btnZoomIn.addEventListener('click', () => engine.zoomBy(1.35));
btnZoomOut.addEventListener('click', () => engine.zoomBy(0.74));
btnZoomReset.addEventListener('click', () => engine.resetZoom());

btnLang.addEventListener('click', () => {
  lang = lang === 'es' ? 'en' : 'es';
  applyTranslations();
});

btnGallery.addEventListener('click', () => {
  renderGallery();
  galleryModal.classList.remove('hidden');
});

btnCloseGallery.addEventListener('click', () => galleryModal.classList.add('hidden'));
galleryModal.addEventListener('click', (e) => {
  if (e.target === galleryModal) galleryModal.classList.add('hidden');
});

btnOpenUnlockFromGallery.addEventListener('click', () => {
  galleryModal.classList.add('hidden');
  unlockModal.classList.remove('hidden');
});

btnCloseUnlock.addEventListener('click', () => unlockModal.classList.add('hidden'));
unlockModal.addEventListener('click', (e) => {
  if (e.target === unlockModal) unlockModal.classList.add('hidden');
});

btnAmazonDemo.addEventListener('click', () => showToast(I18N[lang].demoToast));
btnClubDemo.addEventListener('click', () => showToast(I18N[lang].demoToast));

// Init
selectTool('marker');
engine.setBrushSize(sizeSlider.value);
applyTranslations();
loadPage(0);
