/**
 * Grainrad Paint Studio
 * Integrated canvas creation and painting workspace for Grainrad.
 */

const CANVAS_TEMPLATES = [
  // Print
  { id: 'a4', category: 'Print', name: 'A4 Document', width: 1240, height: 1754, dpi: 150, desc: '210 x 297 mm' },
  { id: 'a4_hi', category: 'Print', name: 'A4 High-Res', width: 2480, height: 3508, dpi: 300, desc: '300 DPI Print' },
  { id: 'a3', category: 'Print', name: 'A3 Poster', width: 1754, height: 2480, dpi: 150, desc: '297 x 420 mm' },
  { id: 'a5', category: 'Print', name: 'A5 Sheet', width: 874, height: 1240, dpi: 150, desc: '148 x 210 mm' },

  // Screen
  { id: 'fhd', category: 'Screen', name: 'Full HD 1080p', width: 1920, height: 1080, dpi: 72, desc: '16:9 Display' },
  { id: 'hd', category: 'Screen', name: 'Standard HD 720p', width: 1280, height: 720, dpi: 72, desc: '16:9 Display' },
  { id: '4k', category: 'Screen', name: '4K UHD', width: 3840, height: 2160, dpi: 72, desc: '16:9 Display' },

  // Social
  { id: 'square', category: 'Social', name: 'Square', width: 1080, height: 1080, dpi: 72, desc: '1:1 Aspect' },
  { id: 'portrait', category: 'Social', name: 'Portrait', width: 1080, height: 1350, dpi: 72, desc: '4:5 Aspect' },
  { id: 'story', category: 'Social', name: 'Vertical', width: 1080, height: 1920, dpi: 72, desc: '9:16 Aspect' },
  { id: 'banner', category: 'Social', name: 'Banner', width: 1500, height: 500, dpi: 72, desc: '3:1 Aspect' },

  // Pixel Art
  { id: 'pixel_64', category: 'Pixel Art', name: 'Sprite 64', width: 64, height: 64, dpi: 72, desc: '1:1 Grid' },
  { id: 'pixel_128', category: 'Pixel Art', name: 'Pixel 128', width: 128, height: 128, dpi: 72, desc: '1:1 Grid' },
  { id: 'pixel_256', category: 'Pixel Art', name: 'Pixel 256', width: 256, height: 256, dpi: 72, desc: '1:1 Grid' },
  { id: 'ascii_opt', category: 'Pixel Art', name: 'ASCII Grid 512', width: 512, height: 512, dpi: 72, desc: '1:1 Grid' },
];

const QUICK_COLORS = [
  '#000000', '#1f1f1f', '#444444', '#888888', '#cccccc', '#ffffff',
  '#00ff66', '#39ff14', '#00f0ff', '#0070f3', '#bf00ff', '#ff007f',
  '#ef4444', '#ff9500', '#ffd60a'
];

class GrainradPaintStudio {
  constructor() {
    this.isOpen = false;
    this.docName = 'Untitled';
    this.width = 1080;
    this.height = 1080;
    this.bgType = 'black';
    this.bgColor = '#0a0a0a';

    // Tool State
    this.activeTool = 'brush';
    this.brushSize = 24;
    this.brushOpacity = 1.0;
    this.brushHardness = 1.0;

    this.shapeStyle = 'stroke';
    this.shapeWidth = 4;

    this.gradientType = 'linear';
    this.gradientPreset = 'fg_bg';

    // Mesh Gradient (mmeshy) State
    this.meshPreset = 'mmeshy_starter';
    this.meshScene = null;
    this.meshSelectedIdx = 0;
    this.meshDrag = null;
    this.meshStrokeMode = false;
    this.meshOpacity = 1.0;
    this.meshDirty = false;
    this.meshFlowing = false;
    this.meshFlowSpeed = 1.0;
    this.meshFlowAnimId = null;
    this.meshBaseScene = null;
    this.compositeCanvas = document.createElement('canvas');
    this.compositeCtx = this.compositeCanvas.getContext('2d');

    // Colors
    this.primaryColor = '#ffffff';
    this.secondaryColor = '#000000';
    this.recentColors = ['#ffffff', '#000000', '#00ff66', '#00f0ff', '#ff007f', '#ffd60a'];

    // View mode: 'canvas_only', 'live', 'split'
    this.viewMode = 'canvas_only';

    // Viewport Transform
    this.zoom = 1.0;
    this.panX = 0;
    this.panY = 0;
    this.isPanning = false;
    this.isSpacePressed = false;
    this.panStartX = 0;
    this.panStartY = 0;

    // Drawing Interaction
    this.isDrawing = false;
    this.startX = 0;
    this.startY = 0;
    this.lastX = 0;
    this.lastY = 0;
    this.points = [];

    // Undo / Redo
    this.history = [];
    this.historyIndex = -1;
    this.maxHistory = 30;

    // Canvas References
    this.docCanvas = document.createElement('canvas');
    this.docCtx = this.docCanvas.getContext('2d', { willReadFrequently: true });
    this.overlayCanvas = document.createElement('canvas');
    this.overlayCtx = this.overlayCanvas.getContext('2d');

    // WebGPU Canvas reparenting reference
    this.webgpuOriginalParent = null;

    // Live sync throttle
    this.syncScheduled = false;

    this.init();
  }

  init() {
    this.injectUIButtons();
    this.setupGlobalShortcuts();
  }

  // ==========================================================================
  // 1. UI Entry Points (Follows Grainrad Sidebar & Viewport Controls)
  // ==========================================================================

  renderSidebarActions() {
    const container = document.getElementById('ps-sidebar-actions');
    if (!container) return;

    if (this.history.length > 0) {
      container.innerHTML = `
        <button type="button" id="ps-sidebar-edit-btn" class="ps-sidebar-btn" title="Open existing canvas (${this.width} x ${this.height})">
          Edit Canvas
        </button>
        <button type="button" id="ps-sidebar-new-btn" class="ps-sidebar-btn" style="flex: 0 0 auto; padding: 6px 10px;" title="Create new canvas">
          New
        </button>
      `;
      document.getElementById('ps-sidebar-edit-btn').onclick = () => this.openWorkspace();
      document.getElementById('ps-sidebar-new-btn').onclick = () => this.openNewDocModal();

    } else {
      container.innerHTML = `
        <button type="button" id="ps-sidebar-new-btn" class="ps-sidebar-btn">
          New Canvas
        </button>
      `;
      document.getElementById('ps-sidebar-new-btn').onclick = () => this.openNewDocModal();
    }
  }

  injectUIButtons() {
    const syncButtons = () => {
      // 1. Left Sidebar Input Panel
      if (!document.getElementById('ps-sidebar-actions')) {
        const dropzone = document.querySelector('aside [class*="border-dashed"][class*="p-4"]');
        if (dropzone && dropzone.parentElement) {
          const actionsWrap = document.createElement('div');
          actionsWrap.id = 'ps-sidebar-actions';
          actionsWrap.className = 'ps-sidebar-actions';
          dropzone.parentElement.insertBefore(actionsWrap, dropzone.nextSibling);
          this.renderSidebarActions();
        }
      }

      // 2. Center Viewport Top-Right Toolbar (next to Webcam button)
      if (!document.getElementById('viewport-paint-btn')) {
        const webcamBtn = document.querySelector('main button[title*="Webcam"]');
        if (webcamBtn && webcamBtn.parentElement) {
          const btn = document.createElement('button');
          btn.id = 'viewport-paint-btn';
          btn.type = 'button';
          btn.className = 'w-7 h-7 flex items-center justify-center border border-term-border text-term-text-dim hover:text-term-text hover:border-term-text-dim transition-colors';
          btn.title = 'Paint Studio';
          btn.innerHTML = `
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path>
            </svg>
          `;
          btn.onclick = () => {
            if (this.history.length > 0) {
              this.openWorkspace();
            } else {
              this.openNewDocModal();
            }
          };
          webcamBtn.parentElement.insertBefore(btn, webcamBtn);
        }
      }
    };

    syncButtons();
    setInterval(syncButtons, 1000);
  }

  setupGlobalShortcuts() {
    window.addEventListener('mousemove', (e) => this.handlePointerMove(e));
    window.addEventListener('mouseup', (e) => this.handlePointerUp(e));

    window.addEventListener('keydown', (e) => {
      const modal = document.getElementById('ps-new-modal');
      if (modal && e.key === 'Escape') {
        modal.remove();
        return;
      }

      if (!this.isOpen) return;

      const isTyping = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable);

      if (this.activeTool === 'mesh' && !isTyping) {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.bakeMeshToCanvas();
          return;
        }
        if (e.key === 'Delete' || e.key === 'Backspace') {
          e.preventDefault();
          this.deleteSelectedMeshNode();
          return;
        }
      }

      // Undo: Ctrl+Z or Cmd+Z (Capture phase + e.code/e.key fallback)
      const isZ = (e.key === 'z' || e.key === 'Z' || (e.code === 'KeyZ'));
      const isY = (e.key === 'y' || e.key === 'Y' || (e.code === 'KeyY'));

      if ((e.ctrlKey || e.metaKey) && isZ && !e.shiftKey && !isTyping) {
        e.preventDefault();
        e.stopPropagation();
        this.undo();
        return;
      }

      // Redo: Ctrl+Y or Ctrl+Shift+Z or Cmd+Shift+Z
      if ((e.ctrlKey || e.metaKey) && (isY || (e.shiftKey && isZ)) && !isTyping) {
        e.preventDefault();
        e.stopPropagation();
        this.redo();
        return;
      }

      if (e.code === 'Space' && !this.isSpacePressed && !isTyping) {
        e.preventDefault();
        this.isSpacePressed = true;
        const vp = document.getElementById('ps-viewport');
        if (vp) vp.classList.add('panning');
      }

      // Tool shortcuts
      if (!isTyping && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const key = e.key.toLowerCase();
        if (key === 'b') this.selectTool('brush');
        else if (key === 'p') this.selectTool('pixel');
        else if (key === 'e') this.selectTool('eraser');
        else if (key === 'g' && e.shiftKey) this.selectTool('bucket');
        else if (key === 'g') this.selectTool('gradient');
        else if (key === 'm') this.selectTool('mesh');
        else if (key === 'i') this.selectTool('picker');
        else if (key === 'h') this.selectTool('pan');
        else if (key === 'x') this.swapColors();
        else if (key === 'd') this.resetColors();
        else if (key === '[') this.adjustBrushSize(-4);
        else if (key === ']') this.adjustBrushSize(4);
      }
    }, true);

    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') {
        this.isSpacePressed = false;
        const vp = document.getElementById('ps-viewport');
        if (vp) {
          vp.classList.remove('panning');
          vp.classList.remove('panning-active');
        }
      }
    });
  }

  // ==========================================================================
  // 2. New Canvas Modal
  // ==========================================================================

  openNewDocModal() {
    if (document.getElementById('ps-new-modal')) return;

    let selectedTemplate = CANVAS_TEMPLATES[0];
    let selectedSpecial = null; // { kind: 'mesh', presetId?, name }
    let customW = selectedTemplate.width;
    let customH = selectedTemplate.height;
    let orientation = 'portrait';
    let activeCategory = 'Print';
    let chosenBg = 'black';

    const modal = document.createElement('div');
    modal.id = 'ps-new-modal';
    modal.className = 'ps-modal-overlay';

    const renderCategories = () => {
      const cats = ['Print', 'Screen', 'Social', 'Pixel Art', 'Mesh'];
      return cats.map(c => `
        <button type="button" class="ps-tab-btn ${c === activeCategory ? 'active' : ''}" data-cat="${c}">${c}</button>
      `).join('');
    };

    const renderGrid = () => {
      if (activeCategory === 'Mesh' && window.__mmeshyEngine) {
        return window.__mmeshyEngine.PRESETS.map(p => {
          const isSel = selectedSpecial && selectedSpecial.kind === 'mesh' && selectedSpecial.presetId === p.id;
          return `
            <div class="ps-template-card ${isSel ? 'active' : ''}" data-mesh-id="${p.id}">
              <canvas class="ps-template-thumb" width="180" height="108" data-thumb-mesh="${p.id}"></canvas>
              <div class="ps-template-name">${p.name}</div>
              <div class="ps-template-desc">${(p.scene.blendMode || 'oklab').toUpperCase()}</div>
            </div>
          `;
        }).join('');
      }

      const filtered = CANVAS_TEMPLATES.filter(t => t.category === activeCategory);
      return filtered.map(t => {
        const isSelected = !selectedSpecial && selectedTemplate.id === t.id;
        const ratio = t.width / t.height;
        const boxW = ratio >= 1 ? 36 : Math.max(14, Math.round(36 * ratio));
        const boxH = ratio >= 1 ? Math.max(14, Math.round(36 / ratio)) : 36;
        return `
          <div class="ps-template-card ${isSelected ? 'active' : ''}" data-id="${t.id}">
            <div class="ps-template-ratio-box" style="width: ${boxW}px; height: ${boxH}px;">
              ${t.dpi ? `${t.dpi}` : ''}
            </div>
            <div class="ps-template-name">${t.name}</div>
            <div class="ps-template-dims">${t.width} x ${t.height}</div>
          </div>
        `;
      }).join('');
    };

    modal.innerHTML = `
      <div class="ps-modal-card">
        <div class="ps-modal-header">
          <div class="ps-modal-title">New Canvas</div>
          <button type="button" id="ps-modal-close" class="ps-modal-close-btn" title="Close">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>

        <div class="ps-modal-body">
          <div class="ps-modal-left">
            <div class="ps-tabs-bar" id="ps-cats-bar">
              ${renderCategories()}
            </div>
            <div class="ps-templates-grid" id="ps-grid">
              ${renderGrid()}
            </div>
          </div>

          <div class="ps-modal-right">
            <div class="ps-sidebar-title">Settings</div>

            <div class="ps-form-group">
              <label class="ps-form-label">Name</label>
              <input id="ps-input-name" class="ps-input-text" type="text" value="${selectedTemplate.name}">
            </div>

            <div class="ps-form-group">
              <label class="ps-form-label">Dimensions (px)</label>
              <div class="ps-input-row">
                <input id="ps-input-w" class="ps-input-text" type="number" min="16" max="8192" value="${customW}">
                <span style="color: var(--term-text-dim, #555555); font-size: 11px;">x</span>
                <input id="ps-input-h" class="ps-input-text" type="number" min="16" max="8192" value="${customH}">
              </div>
            </div>

            <div class="ps-form-group">
              <label class="ps-form-label">Orientation</label>
              <div class="ps-input-row">
                <button type="button" id="ps-btn-portrait" class="ps-orientation-btn ${orientation === 'portrait' ? 'active' : ''}">
                  Portrait
                </button>
                <button type="button" id="ps-btn-landscape" class="ps-orientation-btn ${orientation === 'landscape' ? 'active' : ''}">
                  Landscape
                </button>
              </div>
            </div>

            <div class="ps-form-group">
              <label class="ps-form-label">Background</label>
              <div class="ps-bg-selector">
                <div class="ps-bg-choice active" data-bg="black">Black</div>
                <div class="ps-bg-choice" data-bg="white">White</div>
                <div class="ps-bg-choice" data-bg="transparent">Clear</div>
                <div class="ps-bg-choice" data-bg="custom">Custom</div>
              </div>
              <input id="ps-custom-bg-input" type="color" value="#111111" class="ps-hidden-color-input">
            </div>
          </div>
        </div>

        <div class="ps-modal-footer">
          <button type="button" id="ps-btn-cancel" class="ps-btn-secondary">Cancel</button>
          <button type="button" id="ps-btn-create" class="ps-btn-primary">Create</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    const hydrateThumbnails = () => {
      modal.querySelectorAll('canvas[data-thumb-mesh]').forEach(cv => {
        const pid = cv.getAttribute('data-thumb-mesh');
        if (window.__mmeshyEngine) {
          const sc = window.__mmeshyEngine.getPresetScene(pid, cv.width, cv.height);
          const glCv = window.__mmeshyEngine.renderSceneToCanvas(sc, cv.width, cv.height);
          if (glCv) cv.getContext('2d').drawImage(glCv, 0, 0, cv.width, cv.height);
        }
      });
    };

    const updateDimensionsInputs = () => {
      document.getElementById('ps-input-w').value = customW;
      document.getElementById('ps-input-h').value = customH;
    };

    const setOrientation = (newOrient) => {
      if (orientation === newOrient) return;
      orientation = newOrient;
      const minD = Math.min(customW, customH);
      const maxD = Math.max(customW, customH);
      if (orientation === 'portrait') {
        customW = minD;
        customH = maxD;
      } else {
        customW = maxD;
        customH = minD;
      }
      updateDimensionsInputs();
      document.getElementById('ps-btn-portrait').classList.toggle('active', orientation === 'portrait');
      document.getElementById('ps-btn-landscape').classList.toggle('active', orientation === 'landscape');
    };

    modal.querySelectorAll('.ps-tab-btn').forEach(btn => {
      btn.onclick = () => {
        activeCategory = btn.dataset.cat;
        modal.querySelectorAll('.ps-tab-btn').forEach(b => b.classList.toggle('active', b === btn));
        document.getElementById('ps-grid').innerHTML = renderGrid();
        hydrateThumbnails();
        bindGridClicks();
      };
    });

    const bindGridClicks = () => {
      modal.querySelectorAll('.ps-template-card').forEach(card => {
        card.onclick = () => {
          modal.querySelectorAll('.ps-template-card').forEach(c => c.classList.remove('active'));
          card.classList.add('active');

          if (card.dataset.meshId && window.__mmeshyEngine) {
            const mp = window.__mmeshyEngine.PRESETS.find(x => x.id === card.dataset.meshId);
            if (mp) {
              selectedSpecial = { kind: 'mesh', presetId: mp.id, name: `Mesh - ${mp.name}` };
              if (customW === 1240 && customH === 1754) {
                customW = 1280;
                customH = 720;
                orientation = 'landscape';
                updateDimensionsInputs();
                document.getElementById('ps-btn-portrait').classList.toggle('active', false);
                document.getElementById('ps-btn-landscape').classList.toggle('active', true);
              }
              document.getElementById('ps-input-name').value = selectedSpecial.name;
            }
            return;
          }

          const t = CANVAS_TEMPLATES.find(x => x.id === card.dataset.id);
          if (t) {
            selectedSpecial = null;
            selectedTemplate = t;
            customW = t.width;
            customH = t.height;
            orientation = customW <= customH ? 'portrait' : 'landscape';
            updateDimensionsInputs();
            document.getElementById('ps-input-name').value = t.name;
            document.getElementById('ps-btn-portrait').classList.toggle('active', orientation === 'portrait');
            document.getElementById('ps-btn-landscape').classList.toggle('active', orientation === 'landscape');
          }
        };
      });
    };
    bindGridClicks();

    document.getElementById('ps-input-w').onchange = (e) => {
      customW = Math.max(16, Math.min(8192, parseInt(e.target.value, 10) || 1080));
      e.target.value = customW;
      orientation = customW <= customH ? 'portrait' : 'landscape';
      document.getElementById('ps-btn-portrait').classList.toggle('active', orientation === 'portrait');
      document.getElementById('ps-btn-landscape').classList.toggle('active', orientation === 'landscape');
    };

    document.getElementById('ps-input-h').onchange = (e) => {
      customH = Math.max(16, Math.min(8192, parseInt(e.target.value, 10) || 1080));
      e.target.value = customH;
      orientation = customW <= customH ? 'portrait' : 'landscape';
      document.getElementById('ps-btn-portrait').classList.toggle('active', orientation === 'portrait');
      document.getElementById('ps-btn-landscape').classList.toggle('active', orientation === 'landscape');
    };

    document.getElementById('ps-btn-portrait').onclick = () => setOrientation('portrait');
    document.getElementById('ps-btn-landscape').onclick = () => setOrientation('landscape');

    modal.querySelectorAll('.ps-bg-choice').forEach(choice => {
      choice.onclick = () => {
        modal.querySelectorAll('.ps-bg-choice').forEach(c => c.classList.remove('active'));
        choice.classList.add('active');
        chosenBg = choice.dataset.bg;
        if (chosenBg === 'custom') {
          const colorInput = document.getElementById('ps-custom-bg-input');
          colorInput.click();
          colorInput.onchange = (e) => {
            this.bgColor = e.target.value;
          };
        }
      };
    });

    const closeModal = () => modal.remove();
    document.getElementById('ps-modal-close').onclick = closeModal;
    document.getElementById('ps-btn-cancel').onclick = closeModal;
    modal.onclick = (e) => { if (e.target === modal) closeModal(); };

    document.getElementById('ps-btn-create').onclick = () => {
      const docName = document.getElementById('ps-input-name').value.trim() || 'Untitled';
      const w = Math.max(16, Math.min(8192, parseInt(document.getElementById('ps-input-w').value, 10) || 1080));
      const h = Math.max(16, Math.min(8192, parseInt(document.getElementById('ps-input-h').value, 10) || 1080));

      this.createNewDocument(docName, w, h, chosenBg);

      if (selectedSpecial && selectedSpecial.kind === 'mesh' && window.__mmeshyEngine) {
        this.meshPreset = selectedSpecial.presetId;
        this.meshScene = window.__mmeshyEngine.getPresetScene(this.meshPreset, w, h);
        this.meshSelectedIdx = 0;
        const glCv = window.__mmeshyEngine.renderSceneToCanvas(this.meshScene, w, h);
        if (glCv) this.docCtx.drawImage(glCv, 0, 0, w, h);
        this.history = [];
        this.historyIndex = -1;
        this.saveHistoryState();
        this.activeTool = 'mesh';
        this.meshDirty = false;
        this.syncToGrainrad(true);
      }

      closeModal();
      this.openWorkspace();
    };
  }

  // ==========================================================================
  // 3. Document Creation & Workspace Lifecycle
  // ==========================================================================

  createNewDocument(name, width, height, bgType) {
    this.docName = name;
    this.width = width;
    this.height = height;
    this.bgType = bgType;

    if (bgType === 'black') this.bgColor = '#0a0a0a';
    else if (bgType === 'white') this.bgColor = '#ffffff';
    else if (bgType === 'transparent') this.bgColor = 'transparent';

    this.docCanvas.width = width;
    this.docCanvas.height = height;
    this.overlayCanvas.width = width;
    this.overlayCanvas.height = height;

    this.docCtx.clearRect(0, 0, width, height);
    if (this.bgType !== 'transparent') {
      this.docCtx.fillStyle = this.bgColor;
      this.docCtx.fillRect(0, 0, width, height);
    }

    this.history = [];
    this.historyIndex = -1;
    this.saveHistoryState();

    this.zoom = 1.0;
    this.panX = 0;
    this.panY = 0;

    this.syncToGrainrad(true);
    this.renderSidebarActions();
  }

  createDocumentFromCanvas(name, srcCanvas) {
    this.docName = name || 'Untitled';
    this.width = srcCanvas.width || 1080;
    this.height = srcCanvas.height || 1080;
    this.bgType = 'black';
    this.bgColor = '#0a0a0a';

    this.docCanvas.width = this.width;
    this.docCanvas.height = this.height;
    this.overlayCanvas.width = this.width;
    this.overlayCanvas.height = this.height;

    this.docCtx.clearRect(0, 0, this.width, this.height);
    this.docCtx.drawImage(srcCanvas, 0, 0, this.width, this.height);

    this.meshDirty = false;
    if (this.activeTool === 'mesh') this.activeTool = 'brush';

    this.history = [];
    this.historyIndex = -1;
    this.saveHistoryState();

    this.zoom = 1.0;
    this.panX = 0;
    this.panY = 0;

    this.syncToGrainrad(true);
    this.renderSidebarActions();
  }

  openWorkspace() {
    this.isOpen = true;
    let ws = document.getElementById('ps-workspace');
    if (!ws) {
      ws = document.createElement('div');
      ws.id = 'ps-workspace';
      document.body.appendChild(ws);
    }
    ws.style.display = 'flex';

    this.renderWorkspaceDOM(ws);
    this.fitCanvasToViewport();
    this.updateHistoryButtons();
    this.setViewMode(this.viewMode);
    if (this.activeTool === 'mesh') {
      this.ensureMeshScene();
      this.renderMeshOverlay(true);
    }
  }

  closeWorkspace(apply = true) {
    if (apply && this.activeTool === 'mesh' && this.meshDirty) {
      this.bakeMeshToCanvas();
    }
    this.overlayCtx.clearRect(0, 0, this.width, this.height);
    this.restoreWebgpuCanvas();

    if (apply) {
      this.syncToGrainrad(true);
    }
    this.isOpen = false;
    const ws = document.getElementById('ps-workspace');
    if (ws) ws.style.display = 'none';

    this.renderSidebarActions();
  }

  // ==========================================================================
  // 4. Workspace DOM Rendering
  // ==========================================================================

  renderWorkspaceDOM(container) {
    // Always restore reparented WebGPU canvas before replacing workspace HTML
    this.restoreWebgpuCanvas();

    container.innerHTML = `
      <div class="ps-topbar">
        <div class="ps-topbar-left">
          <div class="ps-doc-badge">
            <span>${this.docName}</span>
            <span class="ps-doc-badge-pill">${this.width} x ${this.height}</span>
          </div>

          <button type="button" id="ps-btn-new-doc" class="ps-btn-secondary" title="Create new canvas">
            New
          </button>

          <div class="ps-view-segmented">
            <button type="button" id="ps-vm-canvas" class="ps-view-btn ${this.viewMode === 'canvas_only' ? 'active' : ''}" title="Show raw canvas">
              Canvas
            </button>
            <button type="button" id="ps-vm-live" class="ps-view-btn ${this.viewMode === 'live' ? 'active' : ''}" title="Draw directly with live effect">
              Live Effect
            </button>
            <button type="button" id="ps-vm-split" class="ps-view-btn ${this.viewMode === 'split' ? 'active' : ''}" title="Side-by-side canvas and effect preview">
              Split
            </button>
          </div>
        </div>

        <div class="ps-topbar-center">
          <button type="button" id="ps-btn-undo" class="ps-icon-btn" title="Undo (Ctrl+Z)">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 7v6h6"></path>
              <path stroke-linecap="round" stroke-linejoin="round" d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"></path>
            </svg>
          </button>
          <button type="button" id="ps-btn-redo" class="ps-icon-btn" title="Redo (Ctrl+Y)">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M21 7v6h-6"></path>
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13"></path>
            </svg>
          </button>

          <div class="ps-zoom-pill">
            <button type="button" id="ps-zoom-out" class="ps-zoom-step" title="Zoom Out">-</button>
            <span id="ps-zoom-text" class="ps-zoom-val" title="Reset to 100%">100%</span>
            <button type="button" id="ps-zoom-in" class="ps-zoom-step" title="Zoom In">+</button>
          </div>
          <button type="button" id="ps-zoom-fit" class="ps-icon-btn" title="Fit to Viewport">Fit</button>
        </div>

        <div class="ps-topbar-right">
          <button type="button" id="ps-btn-export-png" class="ps-btn-secondary" title="Export raw canvas as PNG">
            Export PNG
          </button>
          <button type="button" id="ps-btn-done" class="ps-btn-primary" title="Apply canvas to Grainrad">
            Apply
          </button>
          <button type="button" id="ps-btn-close-ws" class="ps-icon-btn" title="Close Studio">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>
      </div>

      <div class="ps-options-bar" id="ps-options-bar"></div>

      <div class="ps-studio-body">
        <div class="ps-tools-bar">
          <button type="button" class="ps-tool-btn ${this.activeTool === 'brush' ? 'active' : ''}" data-tool="brush" title="Brush (B)">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 19l7-7 3 3-7 7-3-3z"></path>
              <path stroke-linecap="round" stroke-linejoin="round" d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"></path>
            </svg>
          </button>
          <button type="button" class="ps-tool-btn ${this.activeTool === 'pixel' ? 'active' : ''}" data-tool="pixel" title="Pixel Brush (P)">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="4" y="4" width="6" height="6"></rect>
              <rect x="14" y="4" width="6" height="6"></rect>
              <rect x="4" y="14" width="6" height="6"></rect>
              <rect x="14" y="14" width="6" height="6"></rect>
            </svg>
          </button>
          <button type="button" class="ps-tool-btn ${this.activeTool === 'airbrush' ? 'active' : ''}" data-tool="airbrush" title="Airbrush">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <circle cx="12" cy="12" r="3"></circle>
              <circle cx="6" cy="8" r="1.5"></circle>
              <circle cx="18" cy="8" r="1.5"></circle>
              <circle cx="8" cy="18" r="1.5"></circle>
              <circle cx="16" cy="18" r="1.5"></circle>
            </svg>
          </button>
          <button type="button" class="ps-tool-btn ${this.activeTool === 'highlighter' ? 'active' : ''}" data-tool="highlighter" title="Marker">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
            </svg>
          </button>
          <button type="button" class="ps-tool-btn ${this.activeTool === 'eraser' ? 'active' : ''}" data-tool="eraser" title="Eraser (E)">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <polyline points="20 20 9 20 3 14 10 7 20 17 17 20"></polyline>
              <line x1="18" y1="12" x2="11" y2="19"></line>
            </svg>
          </button>

          <div class="ps-tool-sep"></div>

          <button type="button" class="ps-tool-btn ${this.activeTool === 'gradient' ? 'active' : ''}" data-tool="gradient" title="Gradient (G)">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="3" y="3" width="18" height="18"></rect>
              <line x1="3" y1="3" x2="21" y2="21"></line>
            </svg>
          </button>
          <button type="button" class="ps-tool-btn ${this.activeTool === 'mesh' ? 'active' : ''}" data-tool="mesh" title="Mesh Gradient (M)">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <circle cx="6" cy="6" r="2.3"></circle>
              <circle cx="18" cy="6" r="2.3"></circle>
              <circle cx="6" cy="18" r="2.3"></circle>
              <circle cx="18" cy="18" r="2.3"></circle>
              <path d="M8.5 6h7M6 8.5v7M18 8.5v7M8.5 18h7" stroke-dasharray="2 2"></path>
            </svg>
          </button>
          <button type="button" class="ps-tool-btn ${this.activeTool === 'bucket' ? 'active' : ''}" data-tool="bucket" title="Fill Bucket (Shift+G)">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 11l-8-8-8.5 8.5a5.5 5.5 0 0 0 7.78 7.78l.72-.72"></path>
              <path stroke-linecap="round" stroke-linejoin="round" d="M22 20a2 2 0 1 1-4 0c0-1.6 2-4 2-4s2 2.4 2 4z"></path>
            </svg>
          </button>

          <div class="ps-tool-sep"></div>

          <button type="button" class="ps-tool-btn ${this.activeTool === 'line' ? 'active' : ''}" data-tool="line" title="Line">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <line x1="5" y1="19" x2="19" y2="5"></line>
            </svg>
          </button>
          <button type="button" class="ps-tool-btn ${this.activeTool === 'rect' ? 'active' : ''}" data-tool="rect" title="Rectangle">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="3" y="3" width="18" height="18"></rect>
            </svg>
          </button>
          <button type="button" class="ps-tool-btn ${this.activeTool === 'ellipse' ? 'active' : ''}" data-tool="ellipse" title="Ellipse">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <circle cx="12" cy="12" r="9"></circle>
            </svg>
          </button>

          <div class="ps-tool-sep"></div>

          <button type="button" class="ps-tool-btn ${this.activeTool === 'picker' ? 'active' : ''}" data-tool="picker" title="Eyedropper (I)">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 2l3 3-10 10-4-4L18 1z"></path>
              <path stroke-linecap="round" stroke-linejoin="round" d="M8 15l-4 4v3h3l4-4"></path>
            </svg>
          </button>
          <button type="button" class="ps-tool-btn ${this.activeTool === 'pan' ? 'active' : ''}" data-tool="pan" title="Pan (H or Space+Drag)">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M18 11V6a2 2 0 0 0-4 0v5"></path>
              <path stroke-linecap="round" stroke-linejoin="round" d="M14 10V4a2 2 0 0 0-4 0v6"></path>
              <path stroke-linecap="round" stroke-linejoin="round" d="M10 10.5V6a2 2 0 0 0-4 0v8"></path>
              <path stroke-linecap="round" stroke-linejoin="round" d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.83L7 15"></path>
            </svg>
          </button>

          <div class="ps-tool-sep"></div>

          <button type="button" id="ps-tool-undo" class="ps-tool-btn" title="Undo (Ctrl+Z)">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 7v6h6"></path>
              <path stroke-linecap="round" stroke-linejoin="round" d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"></path>
            </svg>
          </button>
          <button type="button" id="ps-tool-redo" class="ps-tool-btn" title="Redo (Ctrl+Y)">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M21 7v6h-6"></path>
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13"></path>
            </svg>
          </button>
        </div>

        <div class="ps-viewport" id="ps-viewport">
          <div class="ps-drawing-pane" id="ps-drawing-pane">
            <div class="ps-artboard-container ${this.bgType === 'transparent' ? 'ps-checkerboard' : ''}" id="ps-artboard"></div>
          </div>

          <div class="ps-split-pane-right" id="ps-split-pane-right">
            <div class="ps-split-bar-header">
              <span>Live Preview</span>
              <span id="ps-split-eff-name" style="color: var(--term-text-bright, #cccccc);">ASCII</span>
            </div>
            <div class="ps-split-render-area" id="ps-split-render-area"></div>
          </div>
        </div>
      </div>

      <div class="ps-color-bar">
        <div class="ps-swatch-box">
          <div class="ps-swatch-pri" id="ps-swatch-pri" style="background: ${this.primaryColor};" title="Primary Color"></div>
          <div class="ps-swatch-sec" id="ps-swatch-sec" style="background: ${this.secondaryColor};" title="Secondary Color"></div>
          <button type="button" class="ps-swatch-swap" id="ps-swatch-swap" title="Swap Colors (X)">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="17 1 21 5 17 9"></polyline>
              <path d="M3 11V9a4 4 0 0 1 4-4h14"></path>
              <polyline points="7 23 3 19 7 15"></polyline>
              <path d="M21 13v2a4 4 0 0 1-4 4H3"></path>
            </svg>
          </button>
        </div>

        <input type="text" id="ps-hex-input" class="ps-hex-input" value="${this.primaryColor}">
        <input type="color" id="ps-native-picker" class="ps-hidden-color-input" value="${this.primaryColor}">

        <div class="ps-palette-swatches">
          ${QUICK_COLORS.map(c => `
            <div class="ps-palette-item" style="background: ${c};" data-color="${c}" title="${c}"></div>
          `).join('')}
        </div>

        <div class="ps-recent-swatches" id="ps-recent-swatches">
          ${this.recentColors.map(c => `
            <div class="ps-palette-item" style="background: ${c}; width: 14px; height: 14px;" data-color="${c}" title="${c}"></div>
          `).join('')}
        </div>
      </div>
    `;

    const artboard = document.getElementById('ps-artboard');
    this.docCanvas.id = 'ps-doc-canvas';
    this.docCanvas.classList.toggle('pixel-render', this.activeTool === 'pixel');
    this.overlayCanvas.id = 'ps-overlay-canvas';
    artboard.appendChild(this.docCanvas);
    artboard.appendChild(this.overlayCanvas);

    this.setupWorkspaceEvents();
    this.renderOptionsBar();
  }

  // ==========================================================================
  // 5. Contextual Options Bar
  // ==========================================================================

  renderOptionsBar() {
    const bar = document.getElementById('ps-options-bar');
    if (!bar) return;

    if (this.activeTool === 'brush' || this.activeTool === 'pixel' || this.activeTool === 'airbrush' || this.activeTool === 'highlighter' || this.activeTool === 'eraser') {
      bar.innerHTML = `
        <div class="ps-option-group">
          <span class="ps-option-label">Size</span>
          <input id="ps-slider-size" class="ps-slider" type="range" min="1" max="250" value="${this.brushSize}">
          <span id="ps-val-size" class="ps-option-val">${this.brushSize}px</span>
        </div>
        <div class="ps-option-group">
          <span class="ps-option-label">Opacity</span>
          <input id="ps-slider-opacity" class="ps-slider" type="range" min="5" max="100" value="${Math.round(this.brushOpacity * 100)}">
          <span id="ps-val-opacity" class="ps-option-val">${Math.round(this.brushOpacity * 100)}%</span>
        </div>
        ${this.activeTool === 'brush' ? `
        <div class="ps-option-group">
          <span class="ps-option-label">Hardness</span>
          <input id="ps-slider-hardness" class="ps-slider" type="range" min="0" max="100" value="${Math.round(this.brushHardness * 100)}">
          <span id="ps-val-hardness" class="ps-option-val">${Math.round(this.brushHardness * 100)}%</span>
        </div>` : ''}
        <div class="ps-option-group" style="margin-left: auto;">
          <button type="button" id="ps-btn-clear" class="ps-btn-secondary" style="padding: 3px 10px; font-size: 10px;">Clear</button>
          <button type="button" id="ps-btn-invert" class="ps-btn-secondary" style="padding: 3px 10px; font-size: 10px;">Invert</button>
        </div>
      `;

      const sizeInput = document.getElementById('ps-slider-size');
      if (sizeInput) {
        sizeInput.oninput = (e) => {
          this.brushSize = parseInt(e.target.value, 10);
          document.getElementById('ps-val-size').textContent = `${this.brushSize}px`;
        };
      }
      const opInput = document.getElementById('ps-slider-opacity');
      if (opInput) {
        opInput.oninput = (e) => {
          this.brushOpacity = parseInt(e.target.value, 10) / 100;
          document.getElementById('ps-val-opacity').textContent = `${e.target.value}%`;
        };
      }
      const hardInput = document.getElementById('ps-slider-hardness');
      if (hardInput) {
        hardInput.oninput = (e) => {
          this.brushHardness = parseInt(e.target.value, 10) / 100;
          document.getElementById('ps-val-hardness').textContent = `${e.target.value}%`;
        };
      }

      const clearBtn = document.getElementById('ps-btn-clear');
      if (clearBtn) clearBtn.onclick = () => this.clearCanvas();

      const invBtn = document.getElementById('ps-btn-invert');
      if (invBtn) invBtn.onclick = () => this.invertCanvas();
    } else if (this.activeTool === 'gradient') {
      bar.innerHTML = `
        <div class="ps-option-group">
          <span class="ps-option-label">Type</span>
          <select id="ps-grad-type" class="ps-select">
            <option value="linear" ${this.gradientType === 'linear' ? 'selected' : ''}>Linear</option>
            <option value="radial" ${this.gradientType === 'radial' ? 'selected' : ''}>Radial</option>
          </select>
        </div>
        <div class="ps-option-group">
          <span class="ps-option-label">Preset</span>
          <select id="ps-grad-preset" class="ps-select">
            <option value="fg_bg" ${this.gradientPreset === 'fg_bg' ? 'selected' : ''}>Foreground / Background</option>
            <option value="bw" ${this.gradientPreset === 'bw' ? 'selected' : ''}>Black / White</option>
            <option value="neon" ${this.gradientPreset === 'neon' ? 'selected' : ''}>Cyan / Magenta</option>
            <option value="sunset" ${this.gradientPreset === 'sunset' ? 'selected' : ''}>Amber / Red</option>
            <option value="phosphor" ${this.gradientPreset === 'phosphor' ? 'selected' : ''}>Green / Black</option>
          </select>
        </div>
        <div class="ps-option-group">
          <span class="ps-option-label">Fill</span>
          <button type="button" id="ps-grad-tb" class="ps-btn-secondary" style="padding: 3px 8px; font-size: 10px;">Vertical</button>
          <button type="button" id="ps-grad-lr" class="ps-btn-secondary" style="padding: 3px 8px; font-size: 10px;">Horizontal</button>
          <button type="button" id="ps-grad-diag" class="ps-btn-secondary" style="padding: 3px 8px; font-size: 10px;">Diagonal</button>
        </div>
        <span style="font-size: 10px; color: var(--term-text-dim, #555555); margin-left: auto;">Drag on canvas to cast gradient</span>
      `;

      document.getElementById('ps-grad-type').onchange = (e) => { this.gradientType = e.target.value; };
      document.getElementById('ps-grad-preset').onchange = (e) => { this.gradientPreset = e.target.value; };

      document.getElementById('ps-grad-tb').onclick = () => this.applyQuickGradient(this.width / 2, 0, this.width / 2, this.height);
      document.getElementById('ps-grad-lr').onclick = () => this.applyQuickGradient(0, this.height / 2, this.width, this.height / 2);
      document.getElementById('ps-grad-diag').onclick = () => this.applyQuickGradient(0, 0, this.width, this.height);
    } else if (this.activeTool === 'mesh') {
      const eng = window.__mmeshyEngine;
      if (!eng) {
        bar.innerHTML = `<span style="font-size:10px;color:var(--term-text-dim,#555);">Mesh engine unavailable</span>`;
        return;
      }
      this.ensureMeshScene();
      const selNode = this.meshScene.nodes[this.meshSelectedIdx] || this.meshScene.nodes[0];
      bar.innerHTML = `
        <div class="ps-option-group">
          <span class="ps-option-label">Preset</span>
          <select id="ps-mesh-preset" class="ps-select" style="padding-right:20px;">
            ${eng.PRESETS.map(p => `<option value="${p.id}" ${this.meshPreset === p.id ? 'selected' : ''}>${p.name}</option>`).join('')}
          </select>
          <button type="button" id="ps-mesh-rand" class="ps-btn-secondary" style="padding:3px 6px;font-size:10px;" title="Generate random harmonic mesh">Random</button>
          <button type="button" id="ps-mesh-flow" class="ps-toggle-chip ${this.meshFlowing ? 'active' : ''}" style="padding:3px 6px;font-size:10px;" title="Animate live flowing mesh gradient">Flow ∿</button>
        </div>
        <div class="ps-opt-sep"></div>
        <div class="ps-option-group">
          <span class="ps-option-label">Blend</span>
          <select id="ps-mesh-blend" class="ps-select" style="padding-right:18px;">
            ${eng.BLEND_MODES.map(m => `<option value="${m.id}" ${this.meshScene.blendMode === m.id ? 'selected' : ''}>${m.label}</option>`).join('')}
          </select>
        </div>
        <div class="ps-option-group">
          <span class="ps-option-label">Soft</span>
          <input id="ps-mesh-soft" class="ps-slider" style="width:55px;" type="range" min="20" max="260" value="${Math.round(this.meshScene.soft * 1000)}">
        </div>
        <div class="ps-option-group">
          <span class="ps-option-label">Grain</span>
          <input id="ps-mesh-grain" class="ps-slider" style="width:48px;" type="range" min="0" max="200" value="${Math.round(this.meshScene.grain * 1000)}">
        </div>
        <div class="ps-option-group">
          <span class="ps-option-label">Mix</span>
          <input id="ps-mesh-op" class="ps-slider" style="width:46px;" type="range" min="10" max="100" value="${Math.round(this.meshOpacity * 100)}">
        </div>
        <div class="ps-opt-sep"></div>
        <div class="ps-option-group">
          <button type="button" id="ps-mesh-add-circle" class="ps-toggle-chip" title="Add Circle Node">+ Circle</button>
          <button type="button" id="ps-mesh-add-arc" class="ps-toggle-chip" title="Add Curved Arc Node">+ Arc</button>
          <button type="button" id="ps-mesh-add-line" class="ps-toggle-chip" title="Add Line Capsule Node">+ Line</button>
          <button type="button" id="ps-mesh-stroke-mode" class="ps-toggle-chip ${this.meshStrokeMode ? 'active' : ''}" title="Draw freehand glowing mesh stroke">Stroke</button>
        </div>
        ${selNode ? `
        <div class="ps-opt-sep"></div>
        <div class="ps-option-group">
          <span class="ps-option-label">Node</span>
          <input type="color" id="ps-mesh-node-color" class="ps-mesh-color-btn" value="${selNode.color}" title="Selected Node Color">
          <div style="display:flex;gap:2px;align-items:center;">
            <button type="button" class="ps-mesh-quick-sw" data-sw="#ffffff" style="width:12px;height:12px;background:#ffffff;border:1px solid #444;" title="White"></button>
            <button type="button" class="ps-mesh-quick-sw" data-sw="#000000" style="width:12px;height:12px;background:#000000;border:1px solid #444;" title="Black"></button>
            <button type="button" class="ps-mesh-quick-sw" data-sw="#1ed760" style="width:12px;height:12px;background:#1ed760;border:1px solid #444;" title="Spotify Lime"></button>
            <button type="button" class="ps-mesh-quick-sw" data-sw="#00f0ff" style="width:12px;height:12px;background:#00f0ff;border:1px solid #444;" title="Cyan"></button>
            <button type="button" class="ps-mesh-quick-sw" data-sw="#ff007f" style="width:12px;height:12px;background:#ff007f;border:1px solid #444;" title="Pink"></button>
            <button type="button" class="ps-mesh-quick-sw" data-sw="#ffd60a" style="width:12px;height:12px;background:#ffd60a;border:1px solid #444;" title="Yellow"></button>
          </div>
          <span class="ps-option-label" style="margin-left:2px;">Size</span>
          <input id="ps-mesh-node-size" class="ps-slider" style="width:50px;" type="range" min="20" max="250" value="${Math.round((selNode.sl || 0.5) * 100)}">
          <span class="ps-option-label">Hard</span>
          <input id="ps-mesh-node-hard" class="ps-slider" style="width:46px;" type="range" min="10" max="60" value="${Math.round((selNode.k || 2.0) * 10)}">
          <button type="button" id="ps-mesh-dup" class="ps-toggle-chip" title="Duplicate Node (+Dup)">+Dup</button>
          ${selNode.type !== 'stroke' ? `<button type="button" id="ps-mesh-unlink" class="ps-toggle-chip ${!selNode.linked ? 'active' : ''}" title="Unlink arms">${selNode.linked ? 'Linked' : 'Unlinked'}</button>` : ''}
          <button type="button" id="ps-mesh-occ" class="ps-toggle-chip ${selNode.occ ? 'active' : ''}" title="Occluding Cutout Shape">Cutout</button>
          <button type="button" id="ps-mesh-del" class="ps-toggle-chip" title="Delete Selected Node (Del)">Del</button>
        </div>
        ` : ''}
        <div class="ps-opt-sep"></div>
        <div class="ps-option-group">
          <select id="ps-mesh-pal-sel" class="ps-select" style="font-size:10px;padding:2px 16px 2px 4px;">
            <option value="" disabled selected>Palette ▾</option>
            <option value="spotify">Spotify 2025</option>
            <option value="mono">Monochrome</option>
            <option value="cyber">Cyberpunk</option>
            <option value="sunset">Sunset</option>
            <option value="yellow">Yellow</option>
          </select>
          <button type="button" id="ps-mesh-invert" class="ps-btn-secondary" style="padding:2px 6px;font-size:10px;" title="Invert Colors">Invert</button>
        </div>
        <div class="ps-option-group" style="margin-left:auto;">
          <button type="button" id="ps-mesh-bake" class="ps-btn-primary" style="padding:3px 10px;font-size:10px;" title="Commit Mesh Gradient to Canvas (Enter)">Bake Mesh</button>
        </div>
      `;

      document.getElementById('ps-mesh-preset').onchange = (e) => {
        this.meshPreset = e.target.value;
        this.meshScene = eng.getPresetScene(this.meshPreset, this.width, this.height);
        this.meshSelectedIdx = 0;
        this.meshDirty = true;
        this.renderOptionsBar();
        this.renderMeshOverlay(true);
      };
      document.getElementById('ps-mesh-rand').onclick = () => {
        this.meshScene = eng.randomizeScene(this.meshScene, this.width, this.height);
        this.meshSelectedIdx = 0;
        this.meshDirty = true;
        this.renderOptionsBar();
        this.renderMeshOverlay(true);
      };
      document.getElementById('ps-mesh-blend').onchange = (e) => {
        this.meshScene.blendMode = e.target.value;
        this.meshDirty = true;
        this.renderMeshOverlay(true);
      };
      document.getElementById('ps-mesh-soft').oninput = (e) => {
        this.meshScene.soft = parseInt(e.target.value, 10) / 1000;
        this.meshDirty = true;
        this.renderMeshOverlay(true);
      };
      document.getElementById('ps-mesh-grain').oninput = (e) => {
        this.meshScene.grain = parseInt(e.target.value, 10) / 1000;
        this.meshDirty = true;
        this.renderMeshOverlay(true);
      };
      document.getElementById('ps-mesh-op').oninput = (e) => {
        this.meshOpacity = parseInt(e.target.value, 10) / 100;
        this.meshDirty = true;
        this.renderMeshOverlay(true);
      };

      const addNodeKind = (kind) => {
        if (this.meshScene.nodes.length >= 38) return;
        const jitterX = 0.32 + Math.random() * 0.36;
        const jitterY = 0.32 + Math.random() * 0.36;
        const nn = eng.createNode(kind, jitterX, jitterY, this.primaryColor, 0.48);
        this.meshScene.nodes.push(nn);
        this.meshSelectedIdx = this.meshScene.nodes.length - 1;
        this.meshStrokeMode = false;
        this.meshDirty = true;
        this.renderOptionsBar();
        this.renderMeshOverlay(true);
      };

      document.getElementById('ps-mesh-add-circle').onclick = () => addNodeKind('circle');
      document.getElementById('ps-mesh-add-arc').onclick = () => addNodeKind('arc');
      document.getElementById('ps-mesh-add-line').onclick = () => addNodeKind('line');
      document.getElementById('ps-mesh-stroke-mode').onclick = () => {
        this.meshStrokeMode = !this.meshStrokeMode;
        this.renderOptionsBar();
      };

      const nodeCol = document.getElementById('ps-mesh-node-color');
      if (nodeCol && selNode) {
        nodeCol.oninput = (e) => {
          selNode.color = e.target.value.toLowerCase();
          this.primaryColor = selNode.color;
          const sw = document.getElementById('ps-swatch-pri');
          if (sw) sw.style.background = selNode.color;
          this.meshDirty = true;
          this.renderMeshOverlay(true);
        };
      }
      const unlinkBtn = document.getElementById('ps-mesh-unlink');
      if (unlinkBtn && selNode) {
        unlinkBtn.onclick = () => {
          eng.toggleLinked(selNode);
          this.meshDirty = true;
          this.renderOptionsBar();
          this.renderMeshOverlay(true);
        };
      }
      const occBtn = document.getElementById('ps-mesh-occ');
      if (occBtn && selNode) {
        occBtn.onclick = () => {
          selNode.occ = !selNode.occ;
          if (selNode.occ && !selNode.os2) { selNode.os1 = 4; selNode.os2 = 28; }
          this.meshDirty = true;
          this.renderOptionsBar();
          this.renderMeshOverlay(true);
        };
      }
      const delBtn = document.getElementById('ps-mesh-del');
      if (delBtn) {
        delBtn.onclick = () => this.deleteSelectedMeshNode();
      }
      document.getElementById('ps-mesh-bake').onclick = () => this.bakeMeshToCanvas();
    } else if (this.activeTool === 'line' || this.activeTool === 'rect' || this.activeTool === 'ellipse') {
      bar.innerHTML = `
        <div class="ps-option-group">
          <span class="ps-option-label">Mode</span>
          <select id="ps-shape-style" class="ps-select">
            <option value="stroke" ${this.shapeStyle === 'stroke' ? 'selected' : ''}>Stroke</option>
            <option value="fill" ${this.shapeStyle === 'fill' ? 'selected' : ''}>Fill</option>
          </select>
        </div>
        <div class="ps-option-group">
          <span class="ps-option-label">Width</span>
          <input id="ps-shape-width" class="ps-slider" type="range" min="1" max="100" value="${this.shapeWidth}">
          <span id="ps-shape-width-val" class="ps-option-val">${this.shapeWidth}px</span>
        </div>
        <span style="font-size: 10px; color: var(--term-text-dim, #555555); margin-left: auto;">Hold Shift to constrain proportions</span>
      `;

      document.getElementById('ps-shape-style').onchange = (e) => { this.shapeStyle = e.target.value; };
      document.getElementById('ps-shape-width').oninput = (e) => {
        this.shapeWidth = parseInt(e.target.value, 10);
        document.getElementById('ps-shape-width-val').textContent = `${this.shapeWidth}px`;
      };
    } else if (this.activeTool === 'bucket') {
      bar.innerHTML = `
        <div class="ps-option-group">
          <button type="button" id="ps-btn-fill-all" class="ps-btn-secondary" style="padding: 3px 10px; font-size: 10px;">Fill Entire Canvas</button>
        </div>
        <span style="font-size: 10px; color: var(--term-text-dim, #555555); margin-left: auto;">Click region to flood fill</span>
      `;
      document.getElementById('ps-btn-fill-all').onclick = () => {
        this.docCtx.fillStyle = this.primaryColor;
        this.docCtx.fillRect(0, 0, this.width, this.height);
        this.saveHistoryState();
        this.syncToGrainrad();
      };
    } else if (this.activeTool === 'picker') {
      bar.innerHTML = `<span style="font-size: 10px; color: var(--term-text-dim, #555555);">Click canvas to sample color</span>`;
    } else {
      bar.innerHTML = `<span style="font-size: 10px; color: var(--term-text-dim, #555555);">Drag canvas to pan viewport</span>`;
    }
  }

  // ==========================================================================
  // 6. Workspace Events & Pointer Handling
  // ==========================================================================

  setupWorkspaceEvents() {
    document.getElementById('ps-btn-new-doc').onclick = () => this.openNewDocModal();
    document.getElementById('ps-btn-done').onclick = () => this.closeWorkspace(true);
    document.getElementById('ps-btn-close-ws').onclick = () => this.closeWorkspace(true);
    document.getElementById('ps-btn-export-png').onclick = () => this.exportRawPNG();

    document.getElementById('ps-vm-canvas').onclick = () => this.setViewMode('canvas_only');
    document.getElementById('ps-vm-live').onclick = () => this.setViewMode('live');
    document.getElementById('ps-vm-split').onclick = () => this.setViewMode('split');

    document.getElementById('ps-btn-undo').onclick = () => this.undo();
    document.getElementById('ps-btn-redo').onclick = () => this.redo();

    document.getElementById('ps-zoom-in').onclick = () => this.setZoom(this.zoom * 1.25);
    document.getElementById('ps-zoom-out').onclick = () => this.setZoom(this.zoom * 0.8);
    document.getElementById('ps-zoom-text').onclick = () => this.setZoom(1.0);
    document.getElementById('ps-zoom-fit').onclick = () => this.fitCanvasToViewport();

    document.querySelectorAll('.ps-tool-btn[data-tool]').forEach(btn => {
      btn.onclick = () => this.selectTool(btn.dataset.tool);
    });

    const tuBtn = document.getElementById('ps-tool-undo');
    const trBtn = document.getElementById('ps-tool-redo');
    if (tuBtn) tuBtn.onclick = () => this.undo();
    if (trBtn) trBtn.onclick = () => this.redo();

    const priSwatch = document.getElementById('ps-swatch-pri');
    const secSwatch = document.getElementById('ps-swatch-sec');
    const nativePicker = document.getElementById('ps-native-picker');
    const hexInput = document.getElementById('ps-hex-input');

    priSwatch.onclick = () => {
      nativePicker.value = this.primaryColor;
      nativePicker.onchange = (e) => this.setPrimaryColor(e.target.value);
      nativePicker.click();
    };
    secSwatch.onclick = () => {
      nativePicker.value = this.secondaryColor;
      nativePicker.onchange = (e) => this.setSecondaryColor(e.target.value);
      nativePicker.click();
    };

    document.getElementById('ps-swatch-swap').onclick = () => this.swapColors();

    hexInput.onchange = (e) => {
      let val = e.target.value.trim();
      if (!val.startsWith('#')) val = '#' + val;
      if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
        this.setPrimaryColor(val);
      } else {
        e.target.value = this.primaryColor;
      }
    };

    document.querySelectorAll('.ps-palette-item').forEach(item => {
      item.onclick = () => this.setPrimaryColor(item.dataset.color);
    });

    const vp = document.getElementById('ps-drawing-pane') || document.getElementById('ps-viewport');
    vp.onwheel = (e) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.12 : 0.88;
      this.setZoom(this.zoom * zoomFactor);
    };

    vp.onmousedown = (e) => this.handlePointerDown(e);
  }

  selectTool(tool) {
    const prevTool = this.activeTool;
    this.activeTool = tool;
    document.querySelectorAll('.ps-tool-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.tool === tool);
    });
    const docCanvas = document.getElementById('ps-doc-canvas');
    if (docCanvas) {
      docCanvas.classList.toggle('pixel-render', tool === 'pixel');
    }
    if (prevTool === 'mesh' && tool !== 'mesh') {
      this.overlayCtx.clearRect(0, 0, this.width, this.height);
      this.syncToGrainrad(false);
    } else if (tool === 'mesh') {
      this.ensureMeshScene();
      this.meshDirty = true;
      this.renderMeshOverlay(true);
    }
    this.renderOptionsBar();
  }

  getArtboardCoords(e) {
    const artboard = document.getElementById('ps-artboard');
    if (!artboard) return { x: 0, y: 0 };
    const rect = artboard.getBoundingClientRect();
    const x = Math.round((e.clientX - rect.left) / this.zoom);
    const y = Math.round((e.clientY - rect.top) / this.zoom);
    return {
      x: Math.max(0, Math.min(this.width, x)),
      y: Math.max(0, Math.min(this.height, y))
    };
  }

  handlePointerDown(e) {
    if (!this.isOpen) return;
    if (document.getElementById('ps-new-modal')) return;

    if (this.activeTool === 'pan' || e.button === 1 || this.isSpacePressed) {
      this.isPanning = true;
      this.panStartX = e.clientX - this.panX;
      this.panStartY = e.clientY - this.panY;
      const vp = document.getElementById('ps-viewport');
      if (vp) vp.classList.add('panning-active');
      return;
    }

    if (e.button !== 0) return;

    const coords = this.getArtboardCoords(e);

    if (this.activeTool === 'picker') {
      const clampedX = Math.min(this.width - 1, Math.max(0, coords.x));
      const clampedY = Math.min(this.height - 1, Math.max(0, coords.y));
      this.pickColorAt(clampedX, clampedY);
      return;
    }

    if (this.activeTool === 'bucket') {
      const clampedX = Math.min(this.width - 1, Math.max(0, coords.x));
      const clampedY = Math.min(this.height - 1, Math.max(0, coords.y));
      this.floodFill(clampedX, clampedY, this.primaryColor);
      this.saveHistoryState();
      this.syncToGrainrad();
      return;
    }

    if (this.activeTool === 'mesh') {
      const eng = window.__mmeshyEngine;
      if (!eng) return;
      this.ensureMeshScene();
      if (this.meshStrokeMode) {
        this.isDrawing = true;
        this.meshDrag = { kind: 'stroke', rawPts: [[coords.x, coords.y]] };
        return;
      }
      const hit = eng.hitTestScene(coords.x, coords.y, this.width, this.height, this.meshScene, this.meshSelectedIdx, this.zoom);
      if (hit) {
        this.isDrawing = true;
        if (hit.kind === 'node') {
          const changedSel = this.meshSelectedIdx !== hit.index;
          this.meshSelectedIdx = hit.index;
          const node = this.meshScene.nodes[hit.index];
          this.meshDrag = {
            kind: 'node',
            index: hit.index,
            offX: coords.x - node.x * this.width,
            offY: coords.y - node.y * this.height
          };
          if (changedSel) {
            this.renderOptionsBar();
            this.renderMeshOverlay(true);
          }
        } else if (hit.kind === 'arm') {
          this.meshDrag = { kind: 'arm', index: hit.index, side: hit.side };
        }
        return;
      }
      // Shift+Click on empty space adds a new circle node at cursor
      if (e.shiftKey && this.meshScene.nodes.length < 38) {
        const nn = eng.createNode('circle', coords.x / this.width, coords.y / this.height, this.primaryColor, 0.45);
        this.meshScene.nodes.push(nn);
        this.meshSelectedIdx = this.meshScene.nodes.length - 1;
        this.meshDirty = true;
        this.isDrawing = true;
        this.meshDrag = { kind: 'node', index: this.meshSelectedIdx, offX: 0, offY: 0 };
        this.renderOptionsBar();
        this.renderMeshOverlay(true);
      }
      return;
    }

    this.isDrawing = true;
    this.startX = coords.x;
    this.startY = coords.y;
    this.lastX = coords.x;
    this.lastY = coords.y;
    this.points = [coords];

    if (this.activeTool === 'brush' || this.activeTool === 'pixel' || this.activeTool === 'airbrush' || this.activeTool === 'highlighter' || this.activeTool === 'eraser') {
      this.drawBrushPoint(coords.x, coords.y);
    }
  }

  handlePointerMove(e) {
    if (!this.isOpen) return;

    if (this.isPanning) {
      this.panX = e.clientX - this.panStartX;
      this.panY = e.clientY - this.panStartY;
      this.applyArtboardTransform();
      return;
    }

    if (!this.isDrawing) return;

    const coords = this.getArtboardCoords(e);

    if (this.activeTool === 'brush' || this.activeTool === 'pixel' || this.activeTool === 'airbrush' || this.activeTool === 'highlighter' || this.activeTool === 'eraser') {
      this.drawBrushSegment(coords);
      this.lastX = coords.x;
      this.lastY = coords.y;
      this.points.push(coords);
      this.requestLiveSync();
    } else if (this.activeTool === 'line' || this.activeTool === 'rect' || this.activeTool === 'ellipse') {
      this.renderShapePreview(coords, e.shiftKey);
    } else if (this.activeTool === 'gradient') {
      this.renderGradientPreview(coords);
    } else if (this.activeTool === 'mesh' && this.meshDrag && window.__mmeshyEngine) {
      const eng = window.__mmeshyEngine;
      if (this.meshDrag.kind === 'node') {
        const node = this.meshScene.nodes[this.meshDrag.index];
        if (node) {
          node.x = Math.max(-0.15, Math.min(1.15, (coords.x - this.meshDrag.offX) / this.width));
          node.y = Math.max(-0.15, Math.min(1.15, (coords.y - this.meshDrag.offY) / this.height));
          this.meshDirty = true;
          this.renderMeshOverlay(true);
        }
      } else if (this.meshDrag.kind === 'arm') {
        const node = this.meshScene.nodes[this.meshDrag.index];
        if (node) {
          eng.applyArmDrag(node, this.meshDrag.side, coords.x, coords.y, this.width, this.height, !e.altKey);
          this.meshDirty = true;
          this.renderMeshOverlay(true);
        }
      } else if (this.meshDrag.kind === 'stroke') {
        this.meshDrag.rawPts.push([coords.x, coords.y]);
        this.renderMeshOverlay(true);
        const octx = this.overlayCtx;
        octx.save();
        octx.strokeStyle = this.primaryColor;
        octx.lineWidth = Math.max(2, 3 / Math.max(0.1, this.zoom));
        octx.beginPath();
        const pts = this.meshDrag.rawPts;
        octx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) octx.lineTo(pts[i][0], pts[i][1]);
        octx.stroke();
        octx.restore();
      }
    }
  }

  handlePointerUp(e) {
    if (!this.isOpen) return;

    if (this.isPanning) {
      this.isPanning = false;
      const vp = document.getElementById('ps-viewport');
      if (vp) vp.classList.remove('panning-active');
      return;
    }

    if (!this.isDrawing) return;
    this.isDrawing = false;

    const coords = this.getArtboardCoords(e);

    if (this.activeTool === 'line' || this.activeTool === 'rect' || this.activeTool === 'ellipse') {
      this.bakeShape(coords, e.shiftKey);
      this.overlayCtx.clearRect(0, 0, this.width, this.height);
      this.saveHistoryState();
      this.syncToGrainrad();
    } else if (this.activeTool === 'gradient') {
      this.bakeGradient(coords);
      this.overlayCtx.clearRect(0, 0, this.width, this.height);
      this.saveHistoryState();
      this.syncToGrainrad();
    } else if (this.activeTool === 'brush' || this.activeTool === 'pixel' || this.activeTool === 'airbrush' || this.activeTool === 'highlighter' || this.activeTool === 'eraser') {
      this.saveHistoryState();
      this.syncToGrainrad();
    } else if (this.activeTool === 'mesh' && this.meshDrag) {
      if (this.meshDrag.kind === 'stroke' && window.__mmeshyEngine && this.meshDrag.rawPts.length >= 2) {
        const sn = window.__mmeshyEngine.createStrokeNodeFromPoints(this.meshDrag.rawPts, this.width, this.height, this.primaryColor);
        if (sn && this.meshScene.nodes.length < 38) {
          this.meshScene.nodes.push(sn);
          this.meshSelectedIdx = this.meshScene.nodes.length - 1;
          this.meshDirty = true;
          this.renderOptionsBar();
        }
      }
      this.meshDrag = null;
      this.renderMeshOverlay(true);
    }

    this.points = [];
  }

  // ==========================================================================
  // 7. Brush & Painting Engine
  // ==========================================================================

  stampSoftDab(ctx, x, y, radius, alpha) {
    const r = Math.max(0.5, radius);
    const innerR = r * Math.max(0, Math.min(0.98, this.brushHardness));
    const grad = ctx.createRadialGradient(x, y, innerR, x, y, r);
    grad.addColorStop(0, this.hexToRgba(this.primaryColor, alpha));
    grad.addColorStop(1, this.hexToRgba(this.primaryColor, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  drawBrushPoint(x, y) {
    const ctx = this.docCtx;
    ctx.save();

    if (this.activeTool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = `rgba(0,0,0,${this.brushOpacity})`;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(0.5, this.brushSize / 2), 0, Math.PI * 2);
      ctx.fill();
    } else if (this.activeTool === 'pixel') {
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = this.hexToRgba(this.primaryColor, this.brushOpacity);
      const half = Math.floor(this.brushSize / 2);
      ctx.fillRect(x - half, y - half, this.brushSize, this.brushSize);
    } else if (this.activeTool === 'airbrush') {
      const grad = ctx.createRadialGradient(x, y, 0, x, y, this.brushSize);
      grad.addColorStop(0, this.hexToRgba(this.primaryColor, this.brushOpacity * 0.3));
      grad.addColorStop(1, this.hexToRgba(this.primaryColor, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, this.brushSize, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.activeTool === 'brush' && this.brushHardness < 0.99) {
      this.stampSoftDab(ctx, x, y, this.brushSize / 2, this.brushOpacity);
    } else {
      const alpha = this.activeTool === 'highlighter' ? 0.35 : this.brushOpacity;
      ctx.fillStyle = this.hexToRgba(this.primaryColor, alpha);
      ctx.beginPath();
      ctx.arc(x, y, Math.max(0.5, this.brushSize / 2), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    this.requestLiveSync();
  }

  drawBrushSegment(current) {
    const ctx = this.docCtx;
    ctx.save();

    if (this.activeTool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = `rgba(0,0,0,${this.brushOpacity})`;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = this.brushSize;
      ctx.beginPath();
      ctx.moveTo(this.lastX, this.lastY);
      ctx.lineTo(current.x, current.y);
      ctx.stroke();
    } else if (this.activeTool === 'pixel') {
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = this.hexToRgba(this.primaryColor, this.brushOpacity);
      const dx = current.x - this.lastX;
      const dy = current.y - this.lastY;
      const dist = Math.hypot(dx, dy);
      const step = Math.max(1, this.brushSize / 3);
      const count = Math.ceil(dist / step);
      const half = Math.floor(this.brushSize / 2);

      for (let i = 0; i <= count; i++) {
        const t = count === 0 ? 0 : i / count;
        const px = Math.round(this.lastX + dx * t);
        const py = Math.round(this.lastY + dy * t);
        ctx.fillRect(px - half, py - half, this.brushSize, this.brushSize);
      }
    } else if (this.activeTool === 'airbrush') {
      const dx = current.x - this.lastX;
      const dy = current.y - this.lastY;
      const dist = Math.hypot(dx, dy);
      const count = Math.max(1, Math.ceil(dist / 4));
      for (let i = 0; i <= count; i++) {
        const t = i / count;
        const px = this.lastX + dx * t;
        const py = this.lastY + dy * t;
        const grad = ctx.createRadialGradient(px, py, 0, px, py, this.brushSize);
        grad.addColorStop(0, this.hexToRgba(this.primaryColor, this.brushOpacity * 0.15));
        grad.addColorStop(1, this.hexToRgba(this.primaryColor, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, this.brushSize, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (this.activeTool === 'brush' && this.brushHardness < 0.99) {
      const dx = current.x - this.lastX;
      const dy = current.y - this.lastY;
      const dist = Math.hypot(dx, dy);
      const spacing = Math.max(1, this.brushSize * 0.18);
      const count = Math.max(1, Math.ceil(dist / spacing));
      const dabAlpha = Math.min(1, this.brushOpacity * 0.45);
      for (let i = 1; i <= count; i++) {
        const t = i / count;
        this.stampSoftDab(ctx, this.lastX + dx * t, this.lastY + dy * t, this.brushSize / 2, dabAlpha);
      }
    } else {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = this.brushSize;
      ctx.strokeStyle = this.hexToRgba(this.primaryColor, this.activeTool === 'highlighter' ? 0.35 : this.brushOpacity);

      ctx.beginPath();
      ctx.moveTo(this.lastX, this.lastY);
      const midX = (this.lastX + current.x) / 2;
      const midY = (this.lastY + current.y) / 2;
      ctx.quadraticCurveTo(this.lastX, this.lastY, midX, midY);
      ctx.lineTo(current.x, current.y);
      ctx.stroke();
    }

    ctx.restore();
  }

  // ==========================================================================
  // 8. Gradient & Shape Tools
  // ==========================================================================

  getGradientColors() {
    switch (this.gradientPreset) {
      case 'bw': return ['#000000', '#ffffff'];
      case 'spotify': return ['#000000', '#1ed760'];
      case 'yellow': return ['#0a0a0a', '#ffd60a'];
      case 'chrome': return ['#0f1115', '#ffffff'];
      case 'neon': return ['#00f0ff', '#ff007f'];
      case 'sunset': return ['#ff9500', '#ef4444'];
      case 'phosphor': return ['#00ff66', '#0a0a0a'];
      case 'fg_bg':
      default:
        return [this.primaryColor, this.secondaryColor];
    }
  }

  renderGradientPreview(current) {
    const ctx = this.overlayCtx;
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.save();

    const [c1, c2] = this.getGradientColors();
    let grad;
    if (this.gradientType === 'linear') {
      grad = ctx.createLinearGradient(this.startX, this.startY, current.x, current.y);
      grad.addColorStop(0, c1);
      grad.addColorStop(1, c2);
    } else if (this.gradientType === 'conic' && typeof ctx.createConicGradient === 'function') {
      const angle = Math.atan2(current.y - this.startY, current.x - this.startX);
      grad = ctx.createConicGradient(angle, this.startX, this.startY);
      grad.addColorStop(0, c1);
      grad.addColorStop(0.5, c2);
      grad.addColorStop(1, c1);
    } else {
      const radius = Math.max(1, Math.hypot(current.x - this.startX, current.y - this.startY));
      grad = ctx.createRadialGradient(this.startX, this.startY, 0, this.startX, this.startY, radius);
      grad.addColorStop(0, c1);
      grad.addColorStop(1, c2);
    }

    ctx.fillStyle = grad;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.globalAlpha = 1.0;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(this.startX, this.startY);
    ctx.lineTo(current.x, current.y);
    ctx.stroke();

    ctx.restore();
  }

  bakeGradient(current) {
    const ctx = this.docCtx;
    ctx.save();
    const [c1, c2] = this.getGradientColors();

    let grad;
    if (this.gradientType === 'linear') {
      const ex = (current.x === this.startX && current.y === this.startY) ? this.width : current.x;
      const ey = (current.x === this.startX && current.y === this.startY) ? this.height : current.y;
      grad = ctx.createLinearGradient(this.startX, this.startY, ex, ey);
      grad.addColorStop(0, c1);
      grad.addColorStop(1, c2);
    } else if (this.gradientType === 'conic' && typeof ctx.createConicGradient === 'function') {
      const angle = Math.atan2(current.y - this.startY, current.x - this.startX);
      grad = ctx.createConicGradient(angle, this.startX, this.startY);
      grad.addColorStop(0, c1);
      grad.addColorStop(0.5, c2);
      grad.addColorStop(1, c1);
    } else {
      const radius = Math.max(1, Math.hypot(current.x - this.startX, current.y - this.startY));
      grad = ctx.createRadialGradient(this.startX, this.startY, 0, this.startX, this.startY, radius);
      grad.addColorStop(0, c1);
      grad.addColorStop(1, c2);
    }

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.restore();
  }

  applyQuickGradient(x1, y1, x2, y2) {
    const ctx = this.docCtx;
    ctx.save();
    const [c1, c2] = this.getGradientColors();
    const grad = ctx.createLinearGradient(x1, y1, x2, y2);
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.restore();

    this.saveHistoryState();
    this.syncToGrainrad();
  }

  computeConstrainedEnd(sx, sy, ex, ey, shiftKey) {
    if (!shiftKey) return { ex, ey };
    if (this.activeTool === 'line') {
      const dist = Math.hypot(ex - sx, ey - sy);
      const angle = Math.round(Math.atan2(ey - sy, ex - sx) / (Math.PI / 4)) * (Math.PI / 4);
      return {
        ex: Math.round(sx + Math.cos(angle) * dist),
        ey: Math.round(sy + Math.sin(angle) * dist)
      };
    }
    if (this.activeTool === 'rect' || this.activeTool === 'ellipse') {
      const side = Math.max(Math.abs(ex - sx), Math.abs(ey - sy));
      return {
        ex: sx + (ex >= sx ? side : -side),
        ey: sy + (ey >= sy ? side : -side)
      };
    }
    return { ex, ey };
  }

  drawShapeOnContext(ctx, current, shiftKey) {
    ctx.save();
    const sx = this.startX;
    const sy = this.startY;
    const { ex, ey } = this.computeConstrainedEnd(sx, sy, current.x, current.y, shiftKey);

    ctx.lineWidth = this.shapeWidth;
    ctx.strokeStyle = this.primaryColor;
    ctx.fillStyle = this.primaryColor;

    if (this.activeTool === 'line') {
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    } else if (this.activeTool === 'rect') {
      const rx = Math.min(sx, ex);
      const ry = Math.min(sy, ey);
      const rw = Math.abs(ex - sx);
      const rh = Math.abs(ey - sy);
      if (this.shapeStyle === 'fill') ctx.fillRect(rx, ry, rw, rh);
      else ctx.strokeRect(rx, ry, rw, rh);
    } else if (this.activeTool === 'ellipse') {
      const cx = (sx + ex) / 2;
      const cy = (sy + ey) / 2;
      const rx = Math.abs(ex - sx) / 2;
      const ry = Math.abs(ey - sy) / 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
      if (this.shapeStyle === 'fill') ctx.fill();
      else ctx.stroke();
    }
    ctx.restore();
  }

  renderShapePreview(current, shiftKey) {
    this.overlayCtx.clearRect(0, 0, this.width, this.height);
    this.drawShapeOnContext(this.overlayCtx, current, shiftKey);
  }

  bakeShape(current, shiftKey) {
    this.drawShapeOnContext(this.docCtx, current, shiftKey);
  }

  // ==========================================================================
  // 9. Flood Fill, Eyedropper, Clear, Invert
  // ==========================================================================

  pickColorAt(x, y) {
    const p = this.docCtx.getImageData(x, y, 1, 1).data;
    const hex = '#' + ((1 << 24) + (p[0] << 16) + (p[1] << 8) + p[2]).toString(16).slice(1);
    this.setPrimaryColor(hex);
  }

  floodFill(startX, startY, fillHex) {
    const ctx = this.docCtx;
    const imgData = ctx.getImageData(0, 0, this.width, this.height);
    const data = imgData.data;

    const startPos = (startY * this.width + startX) * 4;
    const targetR = data[startPos];
    const targetG = data[startPos + 1];
    const targetB = data[startPos + 2];
    const targetA = data[startPos + 3];

    const rgb = this.hexToRgb(fillHex);
    if (rgb.r === targetR && rgb.g === targetG && rgb.b === targetB && targetA === 255) return;

    const queue = [startX, startY];
    const visited = new Uint8Array(this.width * this.height);

    while (queue.length > 0) {
      const cy = queue.pop();
      const cx = queue.pop();
      const idx = cy * this.width + cx;

      if (visited[idx]) continue;
      visited[idx] = 1;

      const pos = idx * 4;
      const match = Math.abs(data[pos] - targetR) < 18 &&
                    Math.abs(data[pos + 1] - targetG) < 18 &&
                    Math.abs(data[pos + 2] - targetB) < 18 &&
                    Math.abs(data[pos + 3] - targetA) < 18;

      if (!match) continue;

      data[pos] = rgb.r;
      data[pos + 1] = rgb.g;
      data[pos + 2] = rgb.b;
      data[pos + 3] = 255;

      if (cx > 0) queue.push(cx - 1, cy);
      if (cx < this.width - 1) queue.push(cx + 1, cy);
      if (cy > 0) queue.push(cx, cy - 1);
      if (cy < this.height - 1) queue.push(cx, cy + 1);
    }

    ctx.putImageData(imgData, 0, 0);
  }

  clearCanvas() {
    this.docCtx.clearRect(0, 0, this.width, this.height);
    if (this.bgType !== 'transparent') {
      this.docCtx.fillStyle = this.bgColor;
      this.docCtx.fillRect(0, 0, this.width, this.height);
    }
    this.saveHistoryState();
    this.syncToGrainrad();
  }

  invertCanvas() {
    const imgData = this.docCtx.getImageData(0, 0, this.width, this.height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = 255 - d[i];
      d[i + 1] = 255 - d[i + 1];
      d[i + 2] = 255 - d[i + 2];
    }
    this.docCtx.putImageData(imgData, 0, 0);
    this.saveHistoryState();
    this.syncToGrainrad();
  }

  // ==========================================================================
  // 10. History Stack (Undo / Redo)
  // ==========================================================================

  saveHistoryState() {
    if (this.historyIndex < this.history.length - 1) {
      this.history = this.history.slice(0, this.historyIndex + 1);
    }

    const snapshot = this.docCtx.getImageData(0, 0, this.width, this.height);
    this.history.push(snapshot);
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    } else {
      this.historyIndex++;
    }

    this.updateHistoryButtons();
  }

  saveMeshHistoryState() {
    if (!this.meshScene) return;
    if (!this.meshHistory) {
      this.meshHistory = [];
      this.meshHistoryIndex = -1;
    }
    if (this.meshHistoryIndex < this.meshHistory.length - 1) {
      this.meshHistory = this.meshHistory.slice(0, this.meshHistoryIndex + 1);
    }
    this.meshHistory.push(JSON.parse(JSON.stringify(this.meshScene)));
    if (this.meshHistory.length > this.maxHistory) {
      this.meshHistory.shift();
    } else {
      this.meshHistoryIndex++;
    }
    this.updateHistoryButtons();
  }

  undo() {
    if (this.activeTool === 'mesh' && this.meshHistory && this.meshHistoryIndex > 0) {
      this.meshHistoryIndex--;
      this.meshScene = JSON.parse(JSON.stringify(this.meshHistory[this.meshHistoryIndex]));
      this.meshDirty = true;
      this.renderMeshOverlay(true);
      this.updateHistoryButtons();
      this.syncToGrainrad();
      return;
    }
    if (this.historyIndex > 0) {
      this.historyIndex--;
      const snapshot = this.history[this.historyIndex];
      this.docCtx.putImageData(snapshot, 0, 0);
      this.updateHistoryButtons();
      this.syncToGrainrad();
    }
  }

  redo() {
    if (this.activeTool === 'mesh' && this.meshHistory && this.meshHistoryIndex < this.meshHistory.length - 1) {
      this.meshHistoryIndex++;
      this.meshScene = JSON.parse(JSON.stringify(this.meshHistory[this.meshHistoryIndex]));
      this.meshDirty = true;
      this.renderMeshOverlay(true);
      this.updateHistoryButtons();
      this.syncToGrainrad();
      return;
    }
    if (this.historyIndex < this.history.length - 1) {
      this.historyIndex++;
      const snapshot = this.history[this.historyIndex];
      this.docCtx.putImageData(snapshot, 0, 0);
      this.updateHistoryButtons();
      this.syncToGrainrad();
    }
  }

  updateHistoryButtons() {
    const uBtn = document.getElementById('ps-btn-undo');
    const rBtn = document.getElementById('ps-btn-redo');
    const tuBtn = document.getElementById('ps-tool-undo');
    const trBtn = document.getElementById('ps-tool-redo');
    const canUndo = this.historyIndex > 0 || (this.activeTool === 'mesh' && this.meshHistory && this.meshHistoryIndex > 0);
    const canRedo = this.historyIndex < this.history.length - 1 || (this.activeTool === 'mesh' && this.meshHistory && this.meshHistoryIndex < this.meshHistory.length - 1);
    if (uBtn) uBtn.disabled = !canUndo;
    if (rBtn) rBtn.disabled = !canRedo;
    if (tuBtn) tuBtn.disabled = !canUndo;
    if (trBtn) trBtn.disabled = !canRedo;
  }

  // ==========================================================================
  // 11. Colors & Brush Sizing
  // ==========================================================================

  setPrimaryColor(hex) {
    this.primaryColor = hex;
    const swatch = document.getElementById('ps-swatch-pri');
    if (swatch) swatch.style.background = hex;
    const hexInput = document.getElementById('ps-hex-input');
    if (hexInput) hexInput.value = hex;

    if (this.activeTool === 'mesh' && this.meshScene && this.meshScene.nodes[this.meshSelectedIdx]) {
      this.meshScene.nodes[this.meshSelectedIdx].color = hex.toLowerCase();
      const nc = document.getElementById('ps-mesh-node-color');
      if (nc) nc.value = hex.toLowerCase();
      this.meshDirty = true;
      this.renderMeshOverlay(true);
    }

    if (!this.recentColors.includes(hex)) {
      this.recentColors.unshift(hex);
      if (this.recentColors.length > 8) this.recentColors.pop();
      const rec = document.getElementById('ps-recent-swatches');
      if (rec) {
        rec.innerHTML = this.recentColors.map(c => `
          <div class="ps-palette-item" style="background: ${c}; width: 14px; height: 14px;" data-color="${c}" title="${c}"></div>
        `).join('');
        rec.querySelectorAll('.ps-palette-item').forEach(item => {
          item.onclick = () => this.setPrimaryColor(item.dataset.color);
        });
      }
    }
  }

  setSecondaryColor(hex) {
    this.secondaryColor = hex;
    const swatch = document.getElementById('ps-swatch-sec');
    if (swatch) swatch.style.background = hex;
  }

  swapColors() {
    const temp = this.primaryColor;
    this.primaryColor = this.secondaryColor;
    this.secondaryColor = temp;
    this.setPrimaryColor(this.primaryColor);
    this.setSecondaryColor(this.secondaryColor);
  }

  resetColors() {
    this.setPrimaryColor('#ffffff');
    this.setSecondaryColor('#000000');
  }

  adjustBrushSize(delta) {
    this.brushSize = Math.max(1, Math.min(250, this.brushSize + delta));
    const slider = document.getElementById('ps-slider-size');
    const text = document.getElementById('ps-val-size');
    if (slider) slider.value = this.brushSize;
    if (text) text.textContent = `${this.brushSize}px`;
  }

  // ==========================================================================
  // 12. Viewport Pan, Zoom & View Modes
  // ==========================================================================

  fitCanvasToViewport() {
    const pane = document.getElementById('ps-drawing-pane') || document.getElementById('ps-viewport');
    if (!pane || pane.clientWidth === 0 || pane.clientHeight === 0) return;
    const pad = 40;
    const availW = Math.max(40, pane.clientWidth - pad * 2);
    const availH = Math.max(40, pane.clientHeight - pad * 2);

    const scaleW = availW / this.width;
    const scaleH = availH / this.height;
    const bestZoom = Math.min(scaleW, scaleH, 1.0);

    this.zoom = Math.max(0.05, Math.min(5.0, bestZoom));
    this.panX = Math.round((pane.clientWidth - this.width * this.zoom) / 2);
    this.panY = Math.round((pane.clientHeight - this.height * this.zoom) / 2);

    this.applyArtboardTransform();
  }

  setZoom(newZoom) {
    const pane = document.getElementById('ps-drawing-pane') || document.getElementById('ps-viewport');
    if (!pane) return;
    const clamped = Math.max(0.05, Math.min(10.0, newZoom));
    const cx = pane.clientWidth / 2;
    const cy = pane.clientHeight / 2;

    this.panX = cx - (cx - this.panX) * (clamped / this.zoom);
    this.panY = cy - (cy - this.panY) * (clamped / this.zoom);
    this.zoom = clamped;

    this.applyArtboardTransform();
  }

  applyArtboardTransform() {
    const artboard = document.getElementById('ps-artboard');
    if (artboard) {
      artboard.style.width = `${this.width}px`;
      artboard.style.height = `${this.height}px`;
      artboard.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.zoom})`;
    }
    const zText = document.getElementById('ps-zoom-text');
    if (zText) zText.textContent = `${Math.round(this.zoom * 100)}%`;
    if (this.activeTool === 'mesh' && this.meshScene && this.isOpen) {
      this.renderMeshOverlay(true, true);
    }
  }

  restoreWebgpuCanvas() {
    const webgpuCanvas = document.querySelector('canvas.canvas-pixelated');
    if (webgpuCanvas && this.webgpuOriginalParent) {
      this.webgpuOriginalParent.appendChild(webgpuCanvas);
      this.webgpuOriginalParent = null;
    }
    this.docCanvas.style.display = 'block';
  }

  setViewMode(mode) {
    this.viewMode = mode;
    document.querySelectorAll('.ps-view-btn').forEach(b => b.classList.remove('active'));

    const splitRightPane = document.getElementById('ps-split-pane-right');
    const splitRenderArea = document.getElementById('ps-split-render-area');
    const artboard = document.getElementById('ps-artboard');
    const webgpuCanvas = document.querySelector('canvas.canvas-pixelated');

    if (webgpuCanvas && !this.webgpuOriginalParent) {
      this.webgpuOriginalParent = webgpuCanvas.parentElement;
    }

    if (mode === 'canvas_only') {
      document.getElementById('ps-vm-canvas')?.classList.add('active');
      if (splitRightPane) splitRightPane.style.display = 'none';
      this.restoreWebgpuCanvas();
      this.docCanvas.style.display = 'block';
      this.fitCanvasToViewport();
    } else if (mode === 'live') {
      document.getElementById('ps-vm-live')?.classList.add('active');
      if (splitRightPane) splitRightPane.style.display = 'none';

      if (webgpuCanvas && artboard) {
        artboard.insertBefore(webgpuCanvas, this.overlayCanvas);
        this.docCanvas.style.display = 'none';
      }
      this.fitCanvasToViewport();
      this.syncToGrainrad(true);
    } else if (mode === 'split') {
      document.getElementById('ps-vm-split')?.classList.add('active');
      if (splitRightPane) splitRightPane.style.display = 'flex';

      if (webgpuCanvas && splitRenderArea) {
        splitRenderArea.appendChild(webgpuCanvas);
        this.docCanvas.style.display = 'block';
      }

      const store = window.__grainrad_store ? window.__grainrad_store.getState() : null;
      if (store && store.effects) {
        const effTitle = document.getElementById('ps-split-eff-name');
        if (effTitle) { const actId = store.effects.active || 'EFFECT'; const amMeta = globalThis.__amEngine && globalThis.__amEngine.getEffectMeta ? globalThis.__amEngine.getEffectMeta(actId) : null; effTitle.textContent = (amMeta ? amMeta.name : actId).toUpperCase(); }
      }

      this.fitCanvasToViewport();
      this.syncToGrainrad(true);
    }
    if (this.activeTool === 'mesh') {
      this.renderMeshOverlay(true, true);
    }
  }

  // ==========================================================================
  // 12b. Mesh Gradient Engine Integration (mmeshy)
  // ==========================================================================

  ensureMeshScene() {
    const eng = window.__mmeshyEngine;
    if (!eng) return;
    if (!this.meshScene || !Array.isArray(this.meshScene.nodes) || this.meshScene.nodes.length === 0) {
      this.meshScene = eng.getPresetScene(this.meshPreset, this.width, this.height);
      this.meshSelectedIdx = 0;
    } else {
      this.meshScene.w = this.width;
      this.meshScene.h = this.height;
      if (this.meshSelectedIdx >= this.meshScene.nodes.length) {
        this.meshSelectedIdx = Math.max(0, this.meshScene.nodes.length - 1);
      }
    }
  }

  renderMeshOverlay(showHandles = true, skipSync = false) {
    const eng = window.__mmeshyEngine;
    if (!eng) return;
    this.ensureMeshScene();
    const glCanvas = eng.renderSceneToCanvas(this.meshScene, this.width, this.height);
    if (!glCanvas) return;

    const octx = this.overlayCtx;
    octx.clearRect(0, 0, this.width, this.height);
    if (this.viewMode !== 'live') {
      octx.save();
      octx.globalAlpha = this.meshOpacity;
      octx.drawImage(glCanvas, 0, 0, this.width, this.height);
      octx.restore();
    }
    if (showHandles) {
      eng.drawHandlesOverlay(octx, this.width, this.height, this.meshScene, this.meshSelectedIdx, this.zoom);
    }

    if (!skipSync && (this.viewMode === 'live' || this.viewMode === 'split')) {
      this.requestLiveSync();
    }
  }


  toggleMeshFlow() {
    this.meshFlowing = !this.meshFlowing;
    if (this.meshFlowing) {
      if (!this.meshBaseScene && window.__mmeshyEngine) {
        this.meshBaseScene = window.__mmeshyEngine.cloneScene(this.meshScene);
      }
      const loop = (now) => {
        if (!this.isOpen || !this.meshFlowing || this.activeTool !== 'mesh') {
          this.meshFlowing = false;
          this.meshFlowAnimId = null;
          this.renderOptionsBar();
          return;
        }
        if (window.__mmeshyEngine && this.meshBaseScene) {
          window.__mmeshyEngine.stepMeshFlow(this.meshScene, this.meshBaseScene, now / 1000, this.meshFlowSpeed);
          this.meshDirty = true;
          this.renderMeshOverlay(true);
          if (this.viewMode === 'live' || this.viewMode === 'split') {
            this.requestLiveSync();
          }
        }
        this.meshFlowAnimId = requestAnimationFrame(loop);
      };
      this.meshFlowAnimId = requestAnimationFrame(loop);
    } else {
      if (this.meshFlowAnimId) {
        cancelAnimationFrame(this.meshFlowAnimId);
        this.meshFlowAnimId = null;
      }
    }
    this.renderOptionsBar();
  }

  bakeMeshToCanvas() {
    const eng = window.__mmeshyEngine;
    if (!eng) return;
    this.ensureMeshScene();
    const glCanvas = eng.renderSceneToCanvas(this.meshScene, this.width, this.height);
    if (!glCanvas) return;

    this.docCtx.save();
    this.docCtx.globalAlpha = this.meshOpacity;
    this.docCtx.drawImage(glCanvas, 0, 0, this.width, this.height);
    this.docCtx.restore();

    this.meshDirty = false;
    this.saveHistoryState();
    this.renderMeshOverlay(this.activeTool === 'mesh', true);
    this.syncToGrainrad(true);
  }

  deleteSelectedMeshNode() {
    if (!this.meshScene || !Array.isArray(this.meshScene.nodes) || this.meshScene.nodes.length <= 1) return;
    this.meshScene.nodes.splice(this.meshSelectedIdx, 1);
    this.meshSelectedIdx = Math.max(0, Math.min(this.meshScene.nodes.length - 1, this.meshSelectedIdx));
    this.meshDirty = true;
    this.renderOptionsBar();
    this.renderMeshOverlay(true);
  }

  getEffectiveSourceCanvas() {
    if (this.isOpen && this.activeTool === 'mesh' && this.meshDirty && window.__mmeshyEngine && this.meshScene) {
      const glCanvas = window.__mmeshyEngine.renderSceneToCanvas(this.meshScene, this.width, this.height);
      if (glCanvas) {
        if (this.compositeCanvas.width !== this.width || this.compositeCanvas.height !== this.height) {
          this.compositeCanvas.width = this.width;
          this.compositeCanvas.height = this.height;
        }
        this.compositeCtx.clearRect(0, 0, this.width, this.height);
        this.compositeCtx.drawImage(this.docCanvas, 0, 0);
        this.compositeCtx.save();
        this.compositeCtx.globalAlpha = this.meshOpacity;
        this.compositeCtx.drawImage(glCanvas, 0, 0, this.width, this.height);
        this.compositeCtx.restore();
        return this.compositeCanvas;
      }
    }
    return this.docCanvas;
  }

  // ==========================================================================
  // 13. Grainrad Store Sync & Raw Export
  // ==========================================================================

  requestLiveSync() {
    if (this.syncScheduled) return;
    this.syncScheduled = true;
    requestAnimationFrame(() => {
      this.syncScheduled = false;
      this.syncToGrainrad(false);
    });
  }

  syncToGrainrad(forceUpdateMeta = false) {
    if (!window.__grainrad_store) return;
    try {
      const srcCanvas = this.getEffectiveSourceCanvas();
      srcCanvas.__psEpoch = (srcCanvas.__psEpoch || 1) + 1;
      this.docCanvas.__psEpoch = (this.docCanvas.__psEpoch || 1) + 1;

      const store = window.__grainrad_store.getState();
      const currentInput = store.input;

      if (currentInput.source !== srcCanvas || forceUpdateMeta) {
        store.setInputSource(srcCanvas);
        store.setInputType('image');
        store.setInputMetadata({
          width: this.width,
          height: this.height,
          fileName: `${this.docName.replace(/\s+/g, '_')}.png`,
          fileSize: 0
        });
        store.setInputStatus('IMAGE_LOADED');
      }

      const rnd = window.__grainrad_renderer || (window.__grainrad_getRenderer && window.__grainrad_getRenderer());
      if (rnd && rnd.isReady && rnd.isReady()) {
        const stg = store.settings;
        const eff = store.effects;
        rnd.render(srcCanvas, stg, 0, eff.active, eff);
      }
    } catch (e) {
      console.warn('[PaintStudio Sync]', e);
    }
  }

  exportRawPNG() {
    this.docCanvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const safeName = (this.docName || 'canvas').toLowerCase().replace(/[^a-z0-9-_]+/g, '-').replace(/^-|-$/g, '') || 'canvas';
      link.download = `${safeName}.png`;
      link.href = url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    }, 'image/png');
  }

  // ==========================================================================
  // 14. Color Helpers
  // ==========================================================================

  hexToRgb(hex) {
    let c = hex.replace('#', '');
    if (c.length === 3) c = c.split('').map(x => x + x).join('');
    const num = parseInt(c, 16);
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255
    };
  }

  hexToRgba(hex, alpha = 1.0) {
    const rgb = this.hexToRgb(hex);
    return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
  }
}

if (!window.__grainrad_paint_studio) {
  window.__grainrad_paint_studio = new GrainradPaintStudio();
}

export default GrainradPaintStudio;
