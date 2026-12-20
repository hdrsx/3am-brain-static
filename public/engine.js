const SIZE = 1024;
const MAX_HISTORY = 14;

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3
    ? clean.split('').map(c => c + c).join('')
    : clean, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export class ColoringEngine {
  constructor(stageEl, callbacks = {}) {
    this.stageEl = stageEl;
    this.callbacks = callbacks;

    // Create 5 stacked canvases inside the transform wrapper
    this.wrapper = document.createElement('div');
    this.wrapper.className = 'canvas-wrapper';
    this.stageEl.appendChild(this.wrapper);

    this.paperCanvas = this._makeLayer('layer-paper');
    this.paintCanvas = this._makeLayer('layer-paint');
    this.liveCanvas = this._makeLayer('layer-live');
    this.inkCanvas = this._makeLayer('layer-ink');
    this.fxCanvas = this._makeLayer('layer-fx');

    this.paperCtx = this.paperCanvas.getContext('2d', { alpha: false });
    this.paintCtx = this.paintCanvas.getContext('2d', { willReadFrequently: true });
    this.liveCtx = this.liveCanvas.getContext('2d');
    this.inkCtx = this.inkCanvas.getContext('2d', { willReadFrequently: true });
    this.fxCtx = this.fxCanvas.getContext('2d');

    // Offscreen working canvases
    this.rawStrokeCanvas = this._makeOffscreen();
    this.rawStrokeCtx = this.rawStrokeCanvas.getContext('2d');

    this.regionMaskCanvas = this._makeOffscreen();
    this.regionMaskCtx = this.regionMaskCanvas.getContext('2d');

    this.eraserScratchCanvas = this._makeOffscreen();
    this.eraserScratchCtx = this.eraserScratchCanvas.getContext('2d');

    // Pre-allocated buffers for fast zero-GC flood fill (~1.5ms on mobile)
    this.wallMask = new Uint8Array(SIZE * SIZE);
    this.visited = new Uint8Array(SIZE * SIZE);
    this.queue = new Int32Array(SIZE * SIZE);
    this.maskImgData = this.regionMaskCtx.createImageData(SIZE, SIZE);

    // Paper grain texture pattern (used by crayon & pencil)
    this.grainCanvas = this._buildPaperGrain(256);
    this.grainData = this.grainCanvas.getContext('2d').getImageData(0, 0, 256, 256).data;
    this._renderPaperTexture();

    // Tool state
    this.tool = 'marker'; // marker | crayon | pencil | brush | fill | eraser
    this.color = '#FF2A85';
    this.brushSize = 36;
    this.stayInsideLines = true;
    this.xrayMode = false;

    // Active artwork & secrets
    this.artwork = null;
    this.discoveredSecrets = new Set();
    this.activeSecretId = null;
    this.xrayPointer = null;

    // Viewport transform (zoom & pan)
    this.scale = 1;
    this.minScale = 1;
    this.maxScale = 4.5;
    this.tx = 0;
    this.ty = 0;

    // Pointer & gesture state
    this.pointers = new Map();
    this.isDrawing = false;
    this.isPinching = false;
    this.strokeStartTime = 0;
    this.lastPt = null;
    this.lastTime = 0;
    this.hasActiveRegion = false;
    this.pinchStartDist = 0;
    this.pinchStartScale = 1;
    this.pinchStartCenter = null;
    this.pinchStartTx = 0;
    this.pinchStartTy = 0;

    // Pulse animation for locked region feedback
    this.pulseAlpha = 0;
    this.pulseRaf = null;

    // Undo/Redo history
    this.history = [];
    this.historyIndex = -1;
    this.saveTimer = null;

    this._bindEvents();
    this.resizeStage();
  }

  _makeLayer(cls) {
    const c = document.createElement('canvas');
    c.width = SIZE;
    c.height = SIZE;
    c.className = `art-layer ${cls}`;
    this.wrapper.appendChild(c);
    return c;
  }

  _makeOffscreen() {
    const c = document.createElement('canvas');
    c.width = SIZE;
    c.height = SIZE;
    return c;
  }

  _buildPaperGrain(dim) {
    const c = document.createElement('canvas');
    c.width = dim;
    c.height = dim;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(dim, dim);
    const d = img.data;
    // Deterministic pseudo-random organic paper tooth
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let y = 0; y < dim; y++) {
      for (let x = 0; x < dim; x++) {
        const i = (y * dim + x) * 4;
        // Blend fine noise + subtle woven fiber
        const fiber = Math.sin(x * 0.45 + Math.sin(y * 0.25)) * 0.15
                    + Math.cos(y * 0.42 + Math.cos(x * 0.22)) * 0.15;
        const n = rand() * 0.72 + 0.14 + fiber;
        const v = Math.max(0, Math.min(255, Math.round(n * 255)));
        d[i] = d[i + 1] = d[i + 2] = v;
        d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  _renderPaperTexture() {
    const ctx = this.paperCtx;
    ctx.fillStyle = '#FAF8F3';
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.save();
    ctx.globalAlpha = 0.045;
    const pat = ctx.createPattern(this.grainCanvas, 'repeat');
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.restore();
  }

  resizeStage() {
    const rect = this.stageEl.getBoundingClientRect();
    const pad = 12;
    const fit = Math.max(220, Math.min(rect.width - pad * 2, rect.height - pad * 2));
    this.baseDisplaySize = fit;
    this.wrapper.style.width = `${fit}px`;
    this.wrapper.style.height = `${fit}px`;
    this._applyTransform();
  }

  _applyTransform() {
    // Clamp pan so canvas stays reachable
    const maxOffset = (this.baseDisplaySize * (this.scale - 1)) * 0.55 + 24;
    if (this.scale <= 1.01) {
      this.tx = 0;
      this.ty = 0;
    } else {
      this.tx = Math.max(-maxOffset, Math.min(maxOffset, this.tx));
      this.ty = Math.max(-maxOffset, Math.min(maxOffset, this.ty));
    }
    this.wrapper.style.transform = `translate3d(${this.tx}px, ${this.ty}px, 0) scale(${this.scale})`;
    if (this.callbacks.onZoomChange) {
      this.callbacks.onZoomChange(this.scale);
    }
  }

  resetZoom() {
    this.scale = 1;
    this.tx = 0;
    this.ty = 0;
    this._applyTransform();
  }

  zoomBy(factor) {
    this.scale = Math.max(this.minScale, Math.min(this.maxScale, this.scale * factor));
    this._applyTransform();
  }

  async loadArtwork(artwork) {
    this.artwork = artwork;
    this.discoveredSecrets = new Set(this._loadDiscovered(artwork.id));
    this.activeSecretId = null;
    this.resetZoom();
    this._clearLive();
    this.fxCtx.clearRect(0, 0, SIZE, SIZE);

    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = artwork.src;
    });

    // Render ink layer & build binary wallMask from ink alpha
    this.inkCtx.clearRect(0, 0, SIZE, SIZE);
    this.inkCtx.drawImage(img, 0, 0, SIZE, SIZE);
    const inkData = this.inkCtx.getImageData(0, 0, SIZE, SIZE).data;
    const wm = this.wallMask;
    for (let i = 0, p = 0; i < SIZE * SIZE; i++, p += 4) {
      // Any pixel with ink alpha >= 110 acts as a solid boundary line
      wm[i] = inkData[p + 3] >= 110 ? 1 : 0;
    }

    // Clear paint layer and restore autosaved painting if present
    this.paintCtx.clearRect(0, 0, SIZE, SIZE);
    const saved = this._loadSavedPaint(artwork.id);
    if (saved) {
      await new Promise((resolve) => {
        const sImg = new Image();
        sImg.onload = () => {
          this.paintCtx.drawImage(sImg, 0, 0, SIZE, SIZE);
          resolve();
        };
        sImg.onerror = resolve;
        sImg.src = saved;
      });
    }

    // Reset undo history with initial state
    this._resetHistory();
    this._pushHistory();

    if (this.xrayMode) {
      this._renderXrayOverlay();
    }
    if (this.callbacks.onSecretsUpdate) {
      this.callbacks.onSecretsUpdate(this.discoveredSecrets.size, artwork.secrets.length, null);
    }
  }

  setTool(tool) {
    this.tool = tool;
    if (this.xrayMode && tool !== 'xray') {
      this.setXrayMode(false);
    }
  }

  setColor(hex) {
    this.color = hex;
  }

  setBrushSize(size) {
    this.brushSize = Number(size);
  }

  setStayInsideLines(enabled) {
    this.stayInsideLines = Boolean(enabled);
  }

  setXrayMode(enabled) {
    this.xrayMode = Boolean(enabled);
    this.xrayPointer = null;
    if (this.xrayMode) {
      this._renderXrayOverlay();
    } else {
      this.fxCtx.clearRect(0, 0, SIZE, SIZE);
      this.activeSecretId = null;
    }
    if (this.callbacks.onXrayChange) {
      this.callbacks.onXrayChange(this.xrayMode);
    }
  }

  clearPage() {
    this.paintCtx.clearRect(0, 0, SIZE, SIZE);
    this._clearLive();
    this._pushHistory();
    this._scheduleSave();
  }

  _resetHistory() {
    for (const c of this.history) {
      c.width = 0;
      c.height = 0;
    }
    this.history = [];
    this.historyIndex = -1;
  }

  _pushHistory() {
    // Discard redo tail
    while (this.history.length - 1 > this.historyIndex) {
      const removed = this.history.pop();
      removed.width = 0;
      removed.height = 0;
    }
    const snap = document.createElement('canvas');
    snap.width = SIZE;
    snap.height = SIZE;
    snap.getContext('2d').drawImage(this.paintCanvas, 0, 0);
    this.history.push(snap);
    if (this.history.length > MAX_HISTORY) {
      const old = this.history.shift();
      old.width = 0;
      old.height = 0;
    }
    this.historyIndex = this.history.length - 1;
    this._notifyHistory();
  }

  undo() {
    if (this.historyIndex <= 0) return;
    this.historyIndex--;
    this.paintCtx.clearRect(0, 0, SIZE, SIZE);
    this.paintCtx.drawImage(this.history[this.historyIndex], 0, 0);
    this._notifyHistory();
    this._scheduleSave();
  }

  redo() {
    if (this.historyIndex >= this.history.length - 1) return;
    this.historyIndex++;
    this.paintCtx.clearRect(0, 0, SIZE, SIZE);
    this.paintCtx.drawImage(this.history[this.historyIndex], 0, 0);
    this._notifyHistory();
    this._scheduleSave();
  }

  _notifyHistory() {
    if (this.callbacks.onHistoryChange) {
      this.callbacks.onHistoryChange(
        this.historyIndex > 0,
        this.historyIndex < this.history.length - 1
      );
    }
  }

  // Compute closed region mask at (cx, cy) with 1px bleed under ink walls
  _computeRegionMask(cx, cy) {
    let sx = Math.max(0, Math.min(SIZE - 1, Math.round(cx)));
    let sy = Math.max(0, Math.min(SIZE - 1, Math.round(cy)));
    const wm = this.wallMask;

    // If user touched right on a black line, spiral out up to 8px to find nearest open area
    if (wm[sy * SIZE + sx] === 1) {
      let found = false;
      for (let r = 1; r <= 8 && !found; r++) {
        for (let dy = -r; dy <= r && !found; dy++) {
          for (let dx = -r; dx <= r && !found; dx++) {
            if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
            const nx = sx + dx;
            const ny = sy + dy;
            if (nx >= 0 && nx < SIZE && ny >= 0 && ny < SIZE && wm[ny * SIZE + nx] === 0) {
              sx = nx;
              sy = ny;
              found = true;
            }
          }
        }
      }
      if (!found) return false;
    }

    const vis = this.visited;
    vis.fill(0);
    const q = this.queue;
    let head = 0;
    let tail = 0;
    const startIdx = sy * SIZE + sx;
    vis[startIdx] = 1;
    q[tail++] = startIdx;

    const data = this.maskImgData.data;
    data.fill(0);

    while (head < tail) {
      const idx = q[head++];
      const p = idx * 4;
      data[p] = 255;
      data[p + 1] = 255;
      data[p + 2] = 255;
      data[p + 3] = 255;

      const x = idx & 1023;
      const y = idx >> 10;

      // 4-neighbors + 1px dilation into wall pixels so paint hugs ink cleanly with zero white halo
      if (x > 0) {
        const n = idx - 1;
        if (!vis[n]) {
          if (wm[n] === 0) { vis[n] = 1; q[tail++] = n; }
          else { data[n * 4 + 3] = 255; }
        }
      }
      if (x < SIZE - 1) {
        const n = idx + 1;
        if (!vis[n]) {
          if (wm[n] === 0) { vis[n] = 1; q[tail++] = n; }
          else { data[n * 4 + 3] = 255; }
        }
      }
      if (y > 0) {
        const n = idx - SIZE;
        if (!vis[n]) {
          if (wm[n] === 0) { vis[n] = 1; q[tail++] = n; }
          else { data[n * 4 + 3] = 255; }
        }
      }
      if (y < SIZE - 1) {
        const n = idx + SIZE;
        if (!vis[n]) {
          if (wm[n] === 0) { vis[n] = 1; q[tail++] = n; }
          else { data[n * 4 + 3] = 255; }
        }
      }
    }

    this.regionMaskCtx.putImageData(this.maskImgData, 0, 0);
    return true;
  }

  _triggerRegionPulse() {
    if (this.xrayMode) return;
    if (this.pulseRaf) cancelAnimationFrame(this.pulseRaf);
    this.pulseAlpha = 0.16;
    const rgb = hexToRgb(this.color);
    const step = () => {
      this.fxCtx.clearRect(0, 0, SIZE, SIZE);
      if (this.pulseAlpha <= 0.01 || this.xrayMode) {
        this.pulseRaf = null;
        return;
      }
      this.fxCtx.save();
      this.fxCtx.globalAlpha = this.pulseAlpha;
      this.fxCtx.drawImage(this.regionMaskCanvas, 0, 0);
      this.fxCtx.globalCompositeOperation = 'source-in';
      this.fxCtx.fillStyle = `rgb(${rgb.r},${rgb.g},${rgb.b})`;
      this.fxCtx.fillRect(0, 0, SIZE, SIZE);
      this.fxCtx.restore();
      this.pulseAlpha *= 0.82;
      this.pulseRaf = requestAnimationFrame(step);
    };
    this.pulseRaf = requestAnimationFrame(step);
  }

  _clientToCanvas(clientX, clientY) {
    const rect = this.wrapper.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * SIZE;
    const y = ((clientY - rect.top) / rect.height) * SIZE;
    return { x, y };
  }

  _clearLive() {
    this.rawStrokeCtx.clearRect(0, 0, SIZE, SIZE);
    this.liveCtx.clearRect(0, 0, SIZE, SIZE);
  }

  // Stamp textured brush dabs along a segment
  _stampSegment(p0, p1, speed) {
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const dist = Math.hypot(dx, dy);
    const size = this.brushSize;
    const step = Math.max(1.5, size * (this.tool === 'pencil' ? 0.18 : 0.14));
    const steps = Math.max(1, Math.ceil(dist / step));
    const rgb = hexToRgb(this.color);

    if (this.tool === 'eraser') {
      const ctx = this.eraserScratchCtx;
      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.fillStyle = '#000';
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = p0.x + dx * t;
        const y = p0.y + dy * t;
        ctx.beginPath();
        ctx.arc(x, y, size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      if (this.stayInsideLines && this.hasActiveRegion) {
        ctx.save();
        ctx.globalCompositeOperation = 'destination-in';
        ctx.drawImage(this.regionMaskCanvas, 0, 0);
        ctx.restore();
      }
      this.paintCtx.save();
      this.paintCtx.globalCompositeOperation = 'destination-out';
      this.paintCtx.drawImage(this.eraserScratchCanvas, 0, 0);
      this.paintCtx.restore();
      return;
    }

    const ctx = this.rawStrokeCtx;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = p0.x + dx * t;
      const y = p0.y + dy * t;

      if (this.tool === 'marker') {
        // Smooth juicy alcohol marker tip (opacity applied on composite for uniform ink look!)
        ctx.fillStyle = `rgb(${rgb.r},${rgb.g},${rgb.b})`;
        ctx.beginPath();
        ctx.ellipse(x, y, size * 0.5, size * 0.42, -0.45, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.tool === 'crayon') {
        // Tactile wax crayon using paper grain tooth
        const r = size * 0.52;
        const count = Math.max(14, Math.floor(size * 1.15));
        for (let k = 0; k < count; k++) {
          const ang = Math.random() * Math.PI * 2;
          const rad = Math.sqrt(Math.random()) * r;
          const gx = x + Math.cos(ang) * rad;
          const gy = y + Math.sin(ang) * rad;
          const tx = ((gx | 0) & 255);
          const ty = ((gy | 0) & 255);
          const tooth = this.grainData[(ty * 256 + tx) * 4] / 255;
          if (tooth > 0.34) {
            const dotR = 1.2 + tooth * 2.1;
            ctx.fillStyle = `rgba(${rgb.r},${rgb.g},${rgb.b},${0.32 + tooth * 0.52})`;
            ctx.fillRect(gx - dotR * 0.5, gy - dotR * 0.5, dotR, dotR);
          }
        }
      } else if (this.tool === 'pencil') {
        // Fine dry colored pencil — buildable shading & blending
        const r = Math.max(3, size * 0.36);
        const count = Math.max(10, Math.floor(size * 0.9));
        for (let k = 0; k < count; k++) {
          const ang = Math.random() * Math.PI * 2;
          const rad = Math.random() * r;
          const gx = x + Math.cos(ang) * rad;
          const gy = y + Math.sin(ang) * rad;
          const tx = ((gx | 0) & 255);
          const ty = ((gy | 0) & 255);
          const tooth = this.grainData[(ty * 256 + tx) * 4] / 255;
          if (tooth > 0.42) {
            ctx.fillStyle = `rgba(${rgb.r},${rgb.g},${rgb.b},${0.16 + tooth * 0.28})`;
            ctx.fillRect(gx, gy, 1.8, 1.4);
          }
        }
      } else if (this.tool === 'brush') {
        // Soft velvety watercolor / neon brush with subtle velocity taper
        const taper = Math.max(0.68, Math.min(1.12, 1.08 - speed * 0.14));
        const r = size * 0.58 * taper;
        const grad = ctx.createRadialGradient(x, y, r * 0.15, x, y, r);
        grad.addColorStop(0, `rgba(${rgb.r},${rgb.g},${rgb.b},0.34)`);
        grad.addColorStop(0.65, `rgba(${rgb.r},${rgb.g},${rgb.b},0.16)`);
        grad.addColorStop(1, `rgba(${rgb.r},${rgb.g},${rgb.b},0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    this._composeLiveLayer();
  }

  _composeLiveLayer() {
    const lctx = this.liveCtx;
    lctx.clearRect(0, 0, SIZE, SIZE);
    lctx.save();
    lctx.globalAlpha = this.tool === 'marker' ? 0.78 : 1.0;
    lctx.drawImage(this.rawStrokeCanvas, 0, 0);
    if (this.stayInsideLines && this.hasActiveRegion) {
      lctx.globalAlpha = 1.0;
      lctx.globalCompositeOperation = 'destination-in';
      lctx.drawImage(this.regionMaskCanvas, 0, 0);
    }
    lctx.restore();
  }

  _commitLiveStroke() {
    if (this.tool === 'eraser') {
      this._pushHistory();
      this._scheduleSave();
      return;
    }
    this.paintCtx.save();
    if (this.tool === 'marker') {
      this.paintCtx.globalCompositeOperation = 'multiply';
    }
    this.paintCtx.drawImage(this.liveCanvas, 0, 0);
    this.paintCtx.restore();
    this._clearLive();
    this._pushHistory();
    this._scheduleSave();
  }

  _doInstantFill(pt) {
    const ok = this._computeRegionMask(pt.x, pt.y);
    if (!ok) return;
    const rgb = hexToRgb(this.color);
    this.rawStrokeCtx.clearRect(0, 0, SIZE, SIZE);
    this.rawStrokeCtx.fillStyle = `rgb(${rgb.r},${rgb.g},${rgb.b})`;
    this.rawStrokeCtx.fillRect(0, 0, SIZE, SIZE);

    this.liveCtx.clearRect(0, 0, SIZE, SIZE);
    this.liveCtx.save();
    this.liveCtx.drawImage(this.rawStrokeCanvas, 0, 0);
    this.liveCtx.globalCompositeOperation = 'destination-in';
    this.liveCtx.drawImage(this.regionMaskCanvas, 0, 0);
    this.liveCtx.restore();

    this.paintCtx.drawImage(this.liveCanvas, 0, 0);
    this._clearLive();
    this._pushHistory();
    this._scheduleSave();
  }

  // X-Ray UV Flashlight renderer & secret hit detection
  _updateXray(pt) {
    this.xrayPointer = pt;
    if (!this.artwork) return;

    const nx = pt.x / SIZE;
    const ny = pt.y / SIZE;
    let hovered = null;

    for (const s of this.artwork.secrets) {
      const dx = (nx - s.x) / (s.rx + 0.055);
      const dy = (ny - s.y) / (s.ry + 0.055);
      if (dx * dx + dy * dy <= 1.0) {
        hovered = s;
        const wasNew = !this.discoveredSecrets.has(s.id);
        if (wasNew) {
          this.discoveredSecrets.add(s.id);
          this._saveDiscovered(this.artwork.id, Array.from(this.discoveredSecrets));
          if (navigator.vibrate) navigator.vibrate(28);
        }
        break;
      }
    }

    if (hovered && hovered.id !== this.activeSecretId) {
      this.activeSecretId = hovered.id;
      if (this.callbacks.onSecretsUpdate) {
        this.callbacks.onSecretsUpdate(
          this.discoveredSecrets.size,
          this.artwork.secrets.length,
          hovered
        );
      }
    }
    this._renderXrayOverlay();
  }

  _renderXrayOverlay() {
    const ctx = this.fxCtx;
    ctx.clearRect(0, 0, SIZE, SIZE);
    if (!this.xrayMode || !this.artwork) return;

    // Dark UV veil
    ctx.save();
    ctx.fillStyle = 'rgba(7, 5, 16, 0.84)';
    ctx.fillRect(0, 0, SIZE, SIZE);

    const beamR = 165;
    if (this.xrayPointer) {
      const { x, y } = this.xrayPointer;
      ctx.globalCompositeOperation = 'destination-out';
      const hole = ctx.createRadialGradient(x, y, beamR * 0.2, x, y, beamR);
      hole.addColorStop(0, 'rgba(0,0,0,0.96)');
      hole.addColorStop(0.7, 'rgba(0,0,0,0.75)');
      hole.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hole;
      ctx.beginPath();
      ctx.arc(x, y, beamR, 0, Math.PI * 2);
      ctx.fill();

      // Subtle UV magenta-cyan rim glow around the flashlight beam
      ctx.globalCompositeOperation = 'source-over';
      const rim = ctx.createRadialGradient(x, y, beamR * 0.65, x, y, beamR * 1.15);
      rim.addColorStop(0, 'rgba(0, 245, 160, 0)');
      rim.addColorStop(0.55, 'rgba(0, 245, 160, 0.14)');
      rim.addColorStop(1, 'rgba(255, 42, 133, 0)');
      ctx.fillStyle = rim;
      ctx.beginPath();
      ctx.arc(x, y, beamR * 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Draw neon contour halos for discovered secrets (and brightest when illuminated)
    for (const s of this.artwork.secrets) {
      const sx = s.x * SIZE;
      const sy = s.y * SIZE;
      const rx = s.rx * SIZE;
      const ry = s.ry * SIZE;
      const isDiscovered = this.discoveredSecrets.has(s.id);
      const dist = this.xrayPointer ? Math.hypot(this.xrayPointer.x - sx, this.xrayPointer.y - sy) : 9999;
      const lit = dist < beamR + Math.max(rx, ry) * 0.55;

      if (isDiscovered || lit) {
        ctx.save();
        ctx.strokeStyle = lit ? '#00F5A0' : 'rgba(255, 42, 133, 0.65)';
        ctx.lineWidth = lit ? 6 : 3.5;
        ctx.setLineDash(lit ? [] : [12, 10]);
        ctx.shadowColor = lit ? '#00F5A0' : '#FF2A85';
        ctx.shadowBlur = lit ? 24 : 12;
        ctx.beginPath();
        ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  exportPNG() {
    const out = document.createElement('canvas');
    out.width = SIZE;
    out.height = SIZE;
    const ctx = out.getContext('2d');
    ctx.drawImage(this.paperCanvas, 0, 0);
    ctx.drawImage(this.paintCanvas, 0, 0);
    ctx.drawImage(this.inkCanvas, 0, 0);

    // Subtle branded footer signature
    ctx.save();
    ctx.fillStyle = 'rgba(20, 20, 24, 0.58)';
    ctx.font = '600 18px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('3 AM BRAIN STATIC · 3am.dev4.top', SIZE - 28, SIZE - 16);
    ctx.restore();

    return out.toDataURL('image/png');
  }

  _scheduleSave() {
    if (!this.artwork) return;
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      try {
        const data = this.paintCanvas.toDataURL('image/png');
        localStorage.setItem(`3am_paint_${this.artwork.id}`, data);
      } catch {
        // Ignore storage quota errors silently
      }
    }, 900);
  }

  _loadSavedPaint(id) {
    try {
      return localStorage.getItem(`3am_paint_${id}`);
    } catch {
      return null;
    }
  }

  _saveDiscovered(id, arr) {
    try {
      localStorage.setItem(`3am_xray_${id}`, JSON.stringify(arr));
    } catch {}
  }

  _loadDiscovered(id) {
    try {
      const raw = localStorage.getItem(`3am_xray_${id}`);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  _bindEvents() {
    const el = this.stageEl;

    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.pointers.size === 2) {
        // Cancel any accidental single-finger stroke if 2nd finger landed quickly
        if (this.isDrawing) {
          this.isDrawing = false;
          this._clearLive();
          if (this.tool === 'eraser' && this.historyIndex >= 0) {
            this.paintCtx.clearRect(0, 0, SIZE, SIZE);
            this.paintCtx.drawImage(this.history[this.historyIndex], 0, 0);
          }
        }
        this.isPinching = true;
        const pts = Array.from(this.pointers.values());
        this.pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        this.pinchStartScale = this.scale;
        this.pinchStartCenter = {
          x: (pts[0].x + pts[1].x) * 0.5,
          y: (pts[0].y + pts[1].y) * 0.5
        };
        this.pinchStartTx = this.tx;
        this.pinchStartTy = this.ty;
        return;
      }

      if (this.pointers.size > 2) return;

      const pt = this._clientToCanvas(e.clientX, e.clientY);

      if (this.xrayMode) {
        this.isDrawing = true;
        this._updateXray(pt);
        return;
      }

      if (this.tool === 'fill') {
        this._doInstantFill(pt);
        return;
      }

      // Compute region lock under the user's finger for "Sin salir de la raya"
      this.hasActiveRegion = false;
      if (this.stayInsideLines) {
        this.hasActiveRegion = this._computeRegionMask(pt.x, pt.y);
        if (!this.hasActiveRegion) {
          // Touched solid thick line with no nearby interior
          return;
        }
        this._triggerRegionPulse();
      }

      this.isDrawing = true;
      this.strokeStartTime = performance.now();
      this.lastPt = pt;
      this.lastTime = this.strokeStartTime;
      this._clearLive();
      this._stampSegment(pt, { x: pt.x + 0.1, y: pt.y + 0.1 }, 0);
    });

    el.addEventListener('pointermove', (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      e.preventDefault();
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.isPinching && this.pointers.size >= 2) {
        const pts = Array.from(this.pointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const center = {
          x: (pts[0].x + pts[1].x) * 0.5,
          y: (pts[0].y + pts[1].y) * 0.5
        };
        const ratio = this.pinchStartDist > 10 ? dist / this.pinchStartDist : 1;
        this.scale = Math.max(this.minScale, Math.min(this.maxScale, this.pinchStartScale * ratio));
        this.tx = this.pinchStartTx + (center.x - this.pinchStartCenter.x);
        this.ty = this.pinchStartTy + (center.y - this.pinchStartCenter.y);
        this._applyTransform();
        return;
      }

      if (!this.isDrawing) return;

      const pt = this._clientToCanvas(e.clientX, e.clientY);
      if (this.xrayMode) {
        this._updateXray(pt);
        return;
      }

      const now = performance.now();
      const dt = Math.max(1, now - this.lastTime);
      const speed = Math.hypot(pt.x - this.lastPt.x, pt.y - this.lastPt.y) / dt;
      this._stampSegment(this.lastPt, pt, speed);
      this.lastPt = pt;
      this.lastTime = now;
    });

    const endPointer = (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.delete(e.pointerId);

      if (this.isPinching) {
        if (this.pointers.size < 2) {
          this.isPinching = false;
        }
        return;
      }

      if (this.isDrawing) {
        this.isDrawing = false;
        if (!this.xrayMode) {
          this._commitLiveStroke();
        }
      }
    };

    el.addEventListener('pointerup', endPointer);
    el.addEventListener('pointercancel', endPointer);

    // Desktop mouse wheel zoom
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.14 : 0.88;
      this.zoomBy(factor);
    }, { passive: false });

    window.addEventListener('resize', () => this.resizeStage());
  }
}
