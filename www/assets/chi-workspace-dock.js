/* ============================================================================
   chi-workspace-dock.js — After Effects-Grade Binary Split-Tree Docking Engine
   - Recursive Split-Tree Layout (`row` / `col` / `group`) with live splitters
   - 5 Drop Zones per Pane (Left, Right, Top, Bottom, Center Tab) + Outer Edges
   - First-Class Dockable & Tear-Off Panels:
       * Project (`project`)
       * Composition (`comp`)
       * Timeline (`timeline`)
       * Inspector (`inspector`)
       * Character (`character`) — live Typography + Font Picker + VF Axes
       * Align & Distribute (`align`) — live Align/Distribute + Anchor
       * Effects & Presets (`effects_presets`) — live searchable FX catalog
       * Effect Controls (`effect_controls`) — live FX stack & sliders
       * Flow Graph (`graph`) — live Bezier easing curve editor
   - Tabbed Groups & AE Stacked Panel Groups (Click expand, Alt+Click Solo!)
   - Movable / Resizable Floating Windows with 1-click Dock Back
   - Workspace Presets (Default, Dual Inspector, Typography, Effects & Compositing,
     Motion & Graph, Custom Save, Reset) in View -> Workspaces & Topbar!
   ============================================================================ */
(function () {
  'use strict';

  const STORAGE_KEY = 'chi_split_workspace_v5';
  const CUSTOM_WS_KEY = 'chi_custom_workspaces_v3';
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const deepClone = (o) => JSON.parse(JSON.stringify(o));
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  let _gid = 1;
  const newGid = () => `g_${Date.now().toString(36)}_${(_gid++).toString(36)}`;

  const PANEL_DEFS = {
    project:         { id: 'project',         title: 'Project',         icon: 'ph-folder-open',              closable: true,  native: true },
    comp:            { id: 'comp',            title: 'Composition',     icon: 'ph-monitor-play',             closable: false, native: true },
    timeline:        { id: 'timeline',        title: 'Timeline',        icon: 'ph-sliders-horizontal',       closable: false, native: true },
    garden:          { id: 'garden',          title: 'Footage Garden',  icon: 'ph-plant',                    closable: true,  native: false },
    inspector:       { id: 'inspector',       title: 'Props',           icon: 'ph-faders',                   closable: true,  native: true },
    effects_presets: { id: 'effects_presets', title: 'Effects',         icon: 'ph-sparkle',                  closable: true,  native: false },
    graph:           { id: 'graph',           title: 'Graph',           icon: 'ph-bezier-curve',             closable: true,  native: false },
    character:       { id: 'character',       title: 'Character',       icon: 'ph-text-aa',                  closable: true,  native: false },
    align:           { id: 'align',           title: 'Align',           icon: 'ph-align-center-horizontal-simple', closable: true, native: false },
    effect_controls: { id: 'effect_controls', title: 'Effect Controls', icon: 'ph-sliders',                  closable: true,  native: false },
    audio_levels:    { id: 'audio_levels',    title: 'Audio',           icon: 'ph-speaker-high',             closable: true,  native: false },
    history:         { id: 'history',         title: 'History',         icon: 'ph-clock-counter-clockwise',  closable: true,  native: false },
  };
  const ALL_PANEL_IDS = Object.keys(PANEL_DEFS);

  const WORKSPACE_PRESETS = {
    default: {
      id: 'default',
      label: 'Default',
      build: () => ({
        preset: 'default',
        root: {
          type: 'split', dir: 'row', ratio: 0.785,
          a: {
            type: 'split', dir: 'col', ratio: 0.65,
            a: {
              type: 'split', dir: 'row', ratio: 0.215,
              a: { type: 'group', id: 'g_proj', mode: 'tabs', tabs: ['project'], active: 'project', openStacked: ['project'] },
              b: { type: 'group', id: 'g_comp', mode: 'tabs', tabs: ['comp'], active: 'comp', openStacked: ['comp'] },
            },
            b: { type: 'group', id: 'g_tl', mode: 'tabs', tabs: ['timeline'], active: 'timeline', openStacked: ['timeline'] },
          },
          b: { type: 'group', id: 'g_insp', mode: 'tabs', tabs: ['inspector', 'effects_presets', 'graph', 'effect_controls'], active: 'inspector', openStacked: ['inspector'] },
        },
        floating: [],
      }),
    },
    dual_inspector: {
      id: 'dual_inspector',
      label: 'Dual Inspector',
      build: () => ({
        preset: 'dual_inspector',
        root: {
          type: 'split', dir: 'col', ratio: 0.62,
          a: {
            type: 'split', dir: 'row', ratio: 0.15,
            a: { type: 'group', id: 'g_proj', mode: 'tabs', tabs: ['project'], active: 'project', openStacked: ['project'] },
            b: {
              type: 'split', dir: 'row', ratio: 0.60,
              a: { type: 'group', id: 'g_comp', mode: 'tabs', tabs: ['comp'], active: 'comp', openStacked: ['comp'] },
              b: {
                type: 'split', dir: 'row', ratio: 0.48,
                a: { type: 'group', id: 'g_side1', mode: 'stacked', tabs: ['character', 'align'], active: 'character', openStacked: ['character', 'align'] },
                b: { type: 'group', id: 'g_side2', mode: 'tabs', tabs: ['inspector', 'effects_presets'], active: 'inspector', openStacked: ['inspector'] },
              },
            },
          },
          b: { type: 'group', id: 'g_tl', mode: 'tabs', tabs: ['timeline'], active: 'timeline', openStacked: ['timeline'] },
        },
        floating: [],
      }),
    },
    typography: {
      id: 'typography',
      label: 'Typography',
      build: () => ({
        preset: 'typography',
        root: {
          type: 'split', dir: 'col', ratio: 0.62,
          a: {
            type: 'split', dir: 'row', ratio: 0.14,
            a: { type: 'group', id: 'g_proj', mode: 'tabs', tabs: ['project'], active: 'project', openStacked: ['project'] },
            b: {
              type: 'split', dir: 'row', ratio: 0.64,
              a: { type: 'group', id: 'g_comp', mode: 'tabs', tabs: ['comp'], active: 'comp', openStacked: ['comp'] },
              b: {
                type: 'split', dir: 'row', ratio: 0.52,
                a: { type: 'group', id: 'g_char', mode: 'tabs', tabs: ['character'], active: 'character', openStacked: ['character'] },
                b: { type: 'group', id: 'g_algr', mode: 'stacked', tabs: ['align', 'graph'], active: 'align', openStacked: ['align', 'graph'] },
              },
            },
          },
          b: { type: 'group', id: 'g_tl', mode: 'tabs', tabs: ['timeline'], active: 'timeline', openStacked: ['timeline'] },
        },
        floating: [],
      }),
    },
    effects_comp: {
      id: 'effects_comp',
      label: 'Effects & Compositing',
      build: () => ({
        preset: 'effects_comp',
        root: {
          type: 'split', dir: 'col', ratio: 0.62,
          a: {
            type: 'split', dir: 'row', ratio: 0.22,
            a: { type: 'group', id: 'g_ec', mode: 'tabs', tabs: ['effect_controls', 'project'], active: 'effect_controls', openStacked: ['effect_controls'] },
            b: {
              type: 'split', dir: 'row', ratio: 0.72,
              a: { type: 'group', id: 'g_comp', mode: 'tabs', tabs: ['comp'], active: 'comp', openStacked: ['comp'] },
              b: { type: 'group', id: 'g_fxp', mode: 'tabs', tabs: ['effects_presets', 'inspector'], active: 'effects_presets', openStacked: ['effects_presets'] },
            },
          },
          b: { type: 'group', id: 'g_tl', mode: 'tabs', tabs: ['timeline'], active: 'timeline', openStacked: ['timeline'] },
        },
        floating: [],
      }),
    },
    motion_graph: {
      id: 'motion_graph',
      label: 'Motion & Graph',
      build: () => ({
        preset: 'motion_graph',
        root: {
          type: 'split', dir: 'col', ratio: 0.58,
          a: {
            type: 'split', dir: 'row', ratio: 0.66,
            a: { type: 'group', id: 'g_comp', mode: 'tabs', tabs: ['comp'], active: 'comp', openStacked: ['comp'] },
            b: {
              type: 'split', dir: 'col', ratio: 0.52,
              a: { type: 'group', id: 'g_gr', mode: 'tabs', tabs: ['graph'], active: 'graph', openStacked: ['graph'] },
              b: { type: 'group', id: 'g_al', mode: 'tabs', tabs: ['align', 'inspector'], active: 'align', openStacked: ['align'] },
            },
          },
          b: { type: 'group', id: 'g_tl', mode: 'tabs', tabs: ['timeline'], active: 'timeline', openStacked: ['timeline'] },
        },
        floating: [],
      }),
    },
  };

  // --------------------------------------------------------------------------
  // Tree Utilities
  // --------------------------------------------------------------------------
  function collectPanels(node, set = new Set()) {
    if (!node) return set;
    if (node.type === 'group') {
      for (const t of (node.tabs || [])) if (PANEL_DEFS[t]) set.add(t);
    } else if (node.type === 'split') {
      collectPanels(node.a, set);
      collectPanels(node.b, set);
    }
    return set;
  }

  function findGroupById(node, gid) {
    if (!node) return null;
    if (node.type === 'group') return node.id === gid ? node : null;
    return findGroupById(node.a, gid) || findGroupById(node.b, gid);
  }

  function findGroupContainingPanel(node, panelId) {
    if (!node) return null;
    if (node.type === 'group') return (node.tabs || []).includes(panelId) ? node : null;
    return findGroupContainingPanel(node.a, panelId) || findGroupContainingPanel(node.b, panelId);
  }

  function removePanelFromTree(node, panelId) {
    if (!node) return null;
    if (node.type === 'group') {
      const nextTabs = (node.tabs || []).filter((t) => t !== panelId);
      if (nextTabs.length === 0) return null;
      node.tabs = nextTabs;
      if (!nextTabs.includes(node.active)) node.active = nextTabs[0];
      node.openStacked = (node.openStacked || []).filter((t) => nextTabs.includes(t));
      if (node.openStacked.length === 0) node.openStacked = [nextTabs[0]];
      return node;
    }
    if (node.type === 'split') {
      const na = removePanelFromTree(node.a, panelId);
      const nb = removePanelFromTree(node.b, panelId);
      if (!na && !nb) return null;
      if (!na) return nb;
      if (!nb) return na;
      node.a = na;
      node.b = nb;
      return node;
    }
    return node;
  }

  function splitGroupInTree(node, targetGid, panelId, zone) {
    if (!node) return node;
    if (node.type === 'group') {
      if (node.id !== targetGid) return node;
      if (zone === 'center') {
        if (!node.tabs.includes(panelId)) node.tabs.push(panelId);
        node.active = panelId;
        if (!node.openStacked) node.openStacked = [];
        if (!node.openStacked.includes(panelId)) node.openStacked.push(panelId);
        return node;
      }
      const newGrp = { type: 'group', id: newGid(), mode: 'tabs', tabs: [panelId], active: panelId, openStacked: [panelId] };
      const isRow = (zone === 'left' || zone === 'right');
      const putFirst = (zone === 'left' || zone === 'top');
      return {
        type: 'split',
        dir: isRow ? 'row' : 'col',
        ratio: putFirst ? 0.32 : 0.68,
        a: putFirst ? newGrp : node,
        b: putFirst ? node : newGrp,
      };
    }
    if (node.type === 'split') {
      node.a = splitGroupInTree(node.a, targetGid, panelId, zone);
      node.b = splitGroupInTree(node.b, targetGid, panelId, zone);
      return node;
    }
    return node;
  }

  function sanitizeTree(node) {
    if (!node || typeof node !== 'object') return null;
    if (node.type === 'group') {
      const tabs = Array.isArray(node.tabs) ? [...new Set(node.tabs.filter((t) => PANEL_DEFS[t]))] : [];
      if (tabs.length === 0) return null;
      const active = tabs.includes(node.active) ? node.active : tabs[0];
      const openStacked = Array.isArray(node.openStacked) ? node.openStacked.filter((t) => tabs.includes(t)) : [active];
      return {
        type: 'group',
        id: node.id || newGid(),
        mode: node.mode === 'stacked' ? 'stacked' : 'tabs',
        tabs,
        active,
        openStacked: openStacked.length ? openStacked : [active],
      };
    }
    if (node.type === 'split') {
      const a = sanitizeTree(node.a);
      const b = sanitizeTree(node.b);
      if (!a && !b) return null;
      if (!a) return b;
      if (!b) return a;
      return {
        type: 'split',
        dir: node.dir === 'col' ? 'col' : 'row',
        ratio: clamp(Number(node.ratio) || 0.5, 0.12, 0.88),
        a,
        b,
      };
    }
    return null;
  }

  function loadStoredLayout() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (raw && raw.root) {
        const root = sanitizeTree(raw.root);
        if (root) {
          const present = collectPanels(root);
          const floating = Array.isArray(raw.floating)
            ? raw.floating.filter((f) => f && PANEL_DEFS[f.panelId] && !present.has(f.panelId))
            : [];
          if (present.has('comp') && present.has('timeline')) {
            return { preset: raw.preset || 'custom', root, floating };
          }
        }
      }
    } catch {}
    return WORKSPACE_PRESETS.default.build();
  }

  function saveStoredLayout(l) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(l)); } catch {}
  }

  function loadCustomWorkspaces() {
    try {
      const arr = JSON.parse(localStorage.getItem(CUSTOM_WS_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  }

  function saveCustomWorkspaces(arr) {
    try { localStorage.setItem(CUSTOM_WS_KEY, JSON.stringify(arr)); } catch {}
  }

  // --------------------------------------------------------------------------
  // Standalone Sub-Panel Renderers (Character, Align, Effects & Presets,
  // Effect Controls, Flow Graph) — synced live with selected clip!
  // --------------------------------------------------------------------------
  const TEXT_SIZE_PRESETS = [12, 18, 24, 36, 48, 64, 72, 96, 128, 180, 240];

  function createSubPanelHost(panelId) {
    const el = document.createElement('div');
    el.className = `chi-subpanel chi-subpanel-${panelId}`;
    el.id = `chi-panel-${panelId}`;
    el.dataset.panelId = panelId;
    return el;
  }

  function renderCharacterSubPanel(tl, host) {
    const prevScroll = host.scrollTop;
    const clip = tl.getPrimarySelectedClip();
    if (!clip || clip.kind !== 'text') {
      host.innerHTML = `
        <div class="chi-sp-empty">
          <i class="ph ph-text-aa" style="font-size:22px; opacity:0.45;"></i>
          <div>Select a Text layer</div>
          <button type="button" id="chi-sp-new-txt" class="tl-btn primary" style="height:24px; font-size:10.5px; padding:0 10px; margin-top:4px;">+ New Text Layer</button>
        </div>
      `;
      host.querySelector('#chi-sp-new-txt')?.addEventListener('click', () => tl.addTextClip({ openEditor: true }));
      return;
    }

    const tp = clip.textProps || (clip.textProps = { text: 'New Text', fontFamily: 'Geist', fontSize: 96, fontWeight: '400', color: '#ffffff', align: 'center', lineHeight: 1.18, tracking: 0 });
    const curFont = (tp.fontFamily || 'Geist').split(',')[0].replace(/['"]/g, '').trim();
    const vfAxes = tl.getVariableFontAxes ? tl.getVariableFontAxes(curFont) : null;
    const hasVf = Array.isArray(vfAxes) && vfAxes.length > 0;
    const curVarAxes = tp.varAxes || {};
    const tSize = Math.round(tp.fontSize ?? 96);
    const tTrack = Math.round(tp.tracking ?? 0);
    const tLead = +Number(tp.lineHeight ?? 1.18).toFixed(2);
    const tColor = String(tp.color || '#ffffff');
    const tStrokeW = +Number(tp.strokeWidth ?? 0).toFixed(1);
    const tStrokeC = String(tp.strokeColor || '#000000');
    const tShadowB = Math.round(tp.shadowBlur ?? 0);
    const isHex = (v) => /^#[0-9a-f]{6}$/i.test(String(v || ''));

    host.innerHTML = `
      <div class="chi-sp-inner">
        <textarea class="tl-input chi-sp-txt-val" style="height:48px; padding:6px; resize:vertical;">${esc(tp.text || '')}</textarea>
        <div class="tl-prop-row">
          <span class="tl-prop-lbl">Font</span>
          <div style="display:flex; align-items:center; gap:4px; flex:1; justify-content:flex-end; min-width:0;">
            <button type="button" class="chi-font-picker-btn chi-sp-font-btn" title="Search & live-preview fonts">
              <span class="chi-font-picker-lbl" style="font-family:'${esc(curFont)}', sans-serif;">${esc(curFont)}</span>
              ${hasVf ? '<span class="chi-vf-badge">VF</span>' : ''}
              <i class="ph ph-caret-down" style="font-size:10px; opacity:0.65; flex-shrink:0;"></i>
            </button>
          </div>
        </div>
        ${hasVf ? `
          <div class="chi-vf-axes-box">
            <div class="chi-vf-axes-hdr">
              <span>Variable Axes</span>
              <button type="button" class="tl-btn chi-sp-vf-reset" style="height:17px; font-size:9px; padding:0 5px;">Reset</button>
            </div>
            ${vfAxes.map((ax) => {
              const val = curVarAxes[ax.tag] !== undefined ? Number(curVarAxes[ax.tag]) : ax.def;
              const step = (ax.max - ax.min) <= 5 ? 0.05 : ((ax.max - ax.min) <= 40 ? 0.5 : 1);
              return `
                <div class="chi-vf-axis-row" title="${esc(ax.name)} (${ax.tag}): ${ax.min} – ${ax.max}">
                  <div class="chi-vf-axis-head">
                    <span>${esc(ax.name)} <em style="opacity:0.5; font-style:normal;">${esc(ax.tag)}</em></span>
                    <input type="number" class="tl-input tl-num chi-sp-vf-num" data-vf-tag="${esc(ax.tag)}" min="${ax.min}" max="${ax.max}" step="${step}" value="${+Number(val).toFixed(2)}" style="width:52px; height:19px; font-size:10px;">
                  </div>
                  <input type="range" class="tl-fx-slider chi-sp-vf-rng" data-vf-tag="${esc(ax.tag)}" min="${ax.min}" max="${ax.max}" step="${step}" value="${clamp(val, ax.min, ax.max)}">
                </div>
              `;
            }).join('')}
          </div>
        ` : ''}
        <div class="tl-prop-row">
          <span class="tl-prop-lbl">Style</span>
          <div class="tl-prop-inputs">
            <select class="tl-select chi-sp-wt" style="width:76px;">
              ${[['300','Light'],['400','Regular'],['500','Medium'],['600','SemiBold'],['700','Bold'],['800','ExtraBold'],['900','Black']].map(([v,l]) => `<option value="${v}" ${(tp.fontWeight||'400')===v?'selected':''}>${l}</option>`).join('')}
            </select>
            <div class="tl-txt-btn-group">
              <button type="button" class="tl-txt-mini chi-sp-it ${tp.italic ? 'active' : ''}" style="font-style:italic;">I</button>
              <button type="button" class="tl-txt-mini chi-sp-caps ${tp.uppercase ? 'active' : ''}">AA</button>
            </div>
          </div>
        </div>
        <div class="tl-prop-row">
          <span class="tl-prop-lbl">Align</span>
          <div class="tl-txt-btn-group">
            ${['left','center','right'].map((a) => `<button type="button" class="tl-txt-mini ${(tp.align||'center')===a?'active':''}" data-sp-align="${a}">${a[0].toUpperCase()+a.slice(1)}</button>`).join('')}
          </div>
        </div>
        <div class="tl-prop-row">
          <span class="tl-prop-lbl">Kerning</span>
          <div class="tl-txt-btn-group">
            <button type="button" class="tl-txt-mini ${tp.kerningMode !== 'optical' ? 'active' : ''}" data-sp-kern="metrics">Metrics</button>
            <button type="button" class="tl-txt-mini ${tp.kerningMode === 'optical' ? 'active' : ''}" data-sp-kern="optical">Optical</button>
          </div>
        </div>
        <div class="tl-prop-row">
          <span class="tl-prop-lbl">Size</span>
          <div class="tl-prop-inputs" style="gap:4px;">
            <label class="tl-prop-field"><input class="chi-sp-sz" type="number" min="12" max="500" step="1" value="${tSize}" style="width:44px;"><span>px</span></label>
            <select class="tl-select chi-sp-szp" style="width:54px; height:22px; font-size:10px; padding:0 3px;">
              <option value="">Size</option>
              ${TEXT_SIZE_PRESETS.map((sz) => `<option value="${sz}" ${tSize===sz?'selected':''}>${sz}px</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="tl-prop-row">
          <span class="tl-prop-lbl">Tracking</span>
          <label class="tl-prop-field"><input class="chi-sp-trk" type="number" min="-30" max="180" step="1" value="${tTrack}"><span>px</span></label>
        </div>
        <div class="tl-prop-row">
          <span class="tl-prop-lbl">Leading</span>
          <label class="tl-prop-field"><input class="chi-sp-lead" type="number" min="0.6" max="2.5" step="0.05" value="${tLead}"><span>×</span></label>
        </div>
        <div class="tl-prop-row">
          <span class="tl-prop-lbl">Fill</span>
          <div class="tl-prop-inputs">
            <button type="button" class="tl-txt-mini chi-sp-fillon ${tp.fillEnabled !== false ? 'active' : ''}">${tp.fillEnabled !== false ? 'ON' : 'OFF'}</button>
            <input type="color" class="chi-color-swatch chi-sp-col" value="${esc(isHex(tColor) ? tColor : '#ffffff')}">
          </div>
        </div>
        <div class="tl-prop-row">
          <span class="tl-prop-lbl">Stroke</span>
          <div class="tl-prop-inputs">
            <label class="tl-prop-field"><input class="chi-sp-sw" type="number" min="0" max="40" step="0.5" value="${tStrokeW}" style="width:36px;"><span>px</span></label>
            <input type="color" class="chi-color-swatch chi-sp-sc" value="${esc(isHex(tStrokeC) ? tStrokeC : '#000000')}">
          </div>
        </div>
        <div class="tl-prop-row">
          <span class="tl-prop-lbl">Shadow</span>
          <div class="tl-prop-inputs">
            <label class="tl-prop-field"><input class="chi-sp-shb" type="number" min="0" max="80" step="1" value="${tShadowB}" style="width:36px;"><span>px</span></label>
            <input type="color" class="chi-color-swatch chi-sp-shc" value="${esc(isHex(tp.shadowColor) ? tp.shadowColor : '#000000')}">
          </div>
        </div>
        <div class="tl-prop-row">
          <span class="tl-prop-lbl">Box BG</span>
          <div class="tl-prop-inputs">
            <label class="tl-prop-field"><input class="chi-sp-bga" type="number" min="0" max="100" step="5" value="${Math.round((tp.bgAlpha || 0) * 100)}" style="width:36px;"><span>%</span></label>
            <input type="color" class="chi-color-swatch chi-sp-bgc" value="${esc(isHex(tp.bgColor) ? tp.bgColor : '#000000')}">
          </div>
        </div>
        <div class="chi-sp-type-presets-slot"></div>
      </div>
    `;

    const bindNum = (sel, fn) => {
      const el = host.querySelector(sel);
      if (!el) return;
      el.oninput = () => { const v = parseFloat(el.value); if (!Number.isNaN(v)) fn(v); };
      tl.bindScrubbyNumber?.(el);
    };
    const ta = host.querySelector('.chi-sp-txt-val');
    if (ta) ta.oninput = () => {
      tp.text = ta.value;
      clip.name = tp.text.split('\n')[0].slice(0, 22) || 'Text';
      tl.renderTracks();
      tl.requestCompRender();
    };
    const fBtn = host.querySelector('.chi-sp-font-btn');
    if (fBtn) fBtn.onclick = (e) => { e.stopPropagation(); tl.openFontPickerPopover?.(fBtn, clip); };
    host.querySelector('.chi-sp-vf-reset')?.addEventListener('click', () => {
      tl.pushUndo(); tp.varAxes = {}; tl.renderFxDrawer(); tl.requestCompRender();
    });
    host.querySelectorAll('.chi-sp-vf-rng, .chi-sp-vf-num').forEach((el) => {
      const tag = el.dataset.vfTag;
      el.oninput = () => {
        const v = parseFloat(el.value);
        if (Number.isNaN(v)) return;
        if (!tp.varAxes) tp.varAxes = {};
        tp.varAxes[tag] = v;
        if (tag === 'wght') tp.fontWeight = String(Math.round(v));
        host.querySelectorAll(`[data-vf-tag="${tag}"]`).forEach((o) => { if (o !== el && document.activeElement !== o) o.value = +v.toFixed(2); });
        tl.requestCompRender();
      };
      if (el.classList.contains('chi-sp-vf-num')) tl.bindScrubbyNumber?.(el);
    });
    host.querySelector('.chi-sp-wt')?.addEventListener('change', (e) => { tp.fontWeight = e.target.value; e.target.blur(); tl.requestCompRender(); });
    host.querySelector('.chi-sp-it')?.addEventListener('click', () => { tp.italic = !tp.italic; tl.renderFxDrawer(); tl.requestCompRender(); });
    host.querySelector('.chi-sp-caps')?.addEventListener('click', () => { tp.uppercase = !tp.uppercase; tl.renderFxDrawer(); tl.requestCompRender(); });
    host.querySelectorAll('[data-sp-align]').forEach((b) => { b.onclick = () => { tp.align = b.dataset.spAlign; tl.renderFxDrawer(); tl.requestCompRender(); }; });
    host.querySelectorAll('[data-sp-kern]').forEach((b) => { b.onclick = () => { tl.pushUndo(); tp.kerningMode = b.dataset.spKern; tl.renderFxDrawer(); tl.requestCompRender(); }; });
    host.querySelector('.chi-sp-fillon')?.addEventListener('click', () => { tp.fillEnabled = tp.fillEnabled === false; tl.renderFxDrawer(); tl.requestCompRender(); });
    host.querySelector('.chi-sp-szp')?.addEventListener('change', (e) => {
      const v = parseInt(e.target.value, 10);
      if (v > 0) { tl.pushUndo(); tl.setClipPropValue(clip, 'txt:fontSize', clamp(v, 12, 500)); tl.renderFxDrawer(); tl.updateMonitorGizmo(); }
    });
    bindNum('.chi-sp-sz', (v) => { tl.setClipPropValue(clip, 'txt:fontSize', clamp(v, 12, 500)); tl.updateMonitorGizmo(); });
    bindNum('.chi-sp-trk', (v) => tl.setClipPropValue(clip, 'txt:tracking', clamp(v, -30, 180)));
    bindNum('.chi-sp-lead', (v) => tl.setClipPropValue(clip, 'txt:lineHeight', clamp(v, 0.6, 2.5)));
    bindNum('.chi-sp-sw', (v) => tl.setClipPropValue(clip, 'txt:strokeWidth', clamp(v, 0, 40)));
    bindNum('.chi-sp-shb', (v) => tl.setClipPropValue(clip, 'txt:shadowBlur', clamp(v, 0, 80)));
    bindNum('.chi-sp-bga', (v) => { tp.bgAlpha = clamp(v / 100, 0, 1); tl.requestCompRender(); });
    host.querySelector('.chi-sp-col')?.addEventListener('input', (e) => tl.setClipPropValue(clip, 'txt:color', e.target.value));
    host.querySelector('.chi-sp-sc')?.addEventListener('input', (e) => tl.setClipPropValue(clip, 'txt:strokeColor', e.target.value));
    host.querySelector('.chi-sp-shc')?.addEventListener('input', (e) => { tp.shadowColor = e.target.value; tl.requestCompRender(); });
    host.querySelector('.chi-sp-bgc')?.addEventListener('input', (e) => { tp.bgColor = e.target.value; tl.requestCompRender(); });
    const tpSlot = host.querySelector('.chi-sp-type-presets-slot');
    if (tpSlot && typeof tl.renderTypePresetsSection === 'function') {
      tl.renderTypePresetsSection(tpSlot, clip);
    }
    host.scrollTop = prevScroll;
  }

  function renderAlignSubPanel(tl, host) {
    const selVisual = Array.from(tl.selectedClipIds || [])
      .map((id) => tl.clips.find((c) => c.id === id))
      .filter((c) => c && c.kind !== 'audio' && c.kind !== 'adjustment');
    const selCount = selVisual.length;
    const clip = selVisual[0] || tl.getPrimarySelectedClip();
    if (!tl._chiAlignTo) tl._chiAlignTo = 'auto';
    const alignRefMode = selCount >= 2 ? (tl._chiAlignTo === 'comp' ? 'comp' : 'selection') : 'comp';
    const distDisabled = selCount < 2;
    const tr = clip?.transform || {};
    const ax = Math.round(tr.anchorX ?? 0);
    const ay = Math.round(tr.anchorY ?? 0);

    host.innerHTML = `
      <div class="chi-sp-inner">
        <div class="chi-align-subhdr">
          <span>Align Layers To</span>
          ${selCount >= 2 ? `<select class="tl-select chi-sp-alref" style="height:19px; font-size:9.5px; padding:0 4px; width:88px;">
            <option value="selection" ${alignRefMode === 'selection' ? 'selected' : ''}>Selection</option>
            <option value="comp" ${alignRefMode === 'comp' ? 'selected' : ''}>Comp</option>
          </select>` : `<span style="opacity:0.65;">Composition</span>`}
        </div>
        <div class="chi-align-grid">
          <button type="button" class="chi-align-btn" data-align="left" ${selCount < 1 ? 'disabled' : ''} title="Align Left Edges"><i class="ph ph-align-left-simple"></i></button>
          <button type="button" class="chi-align-btn" data-align="hcenter" ${selCount < 1 ? 'disabled' : ''} title="Align Horizontal Centers"><i class="ph ph-align-center-horizontal-simple"></i></button>
          <button type="button" class="chi-align-btn" data-align="right" ${selCount < 1 ? 'disabled' : ''} title="Align Right Edges"><i class="ph ph-align-right-simple"></i></button>
          <button type="button" class="chi-align-btn" data-align="top" ${selCount < 1 ? 'disabled' : ''} title="Align Top Edges"><i class="ph ph-align-top-simple"></i></button>
          <button type="button" class="chi-align-btn" data-align="vcenter" ${selCount < 1 ? 'disabled' : ''} title="Align Vertical Centers"><i class="ph ph-align-center-vertical-simple"></i></button>
          <button type="button" class="chi-align-btn" data-align="bottom" ${selCount < 1 ? 'disabled' : ''} title="Align Bottom Edges"><i class="ph ph-align-bottom-simple"></i></button>
        </div>
        <div class="chi-align-subhdr" style="margin-top:8px;"><span>Distribute Layers</span></div>
        <div class="chi-align-grid">
          <button type="button" class="chi-align-btn" data-dist="left" ${distDisabled ? 'disabled' : ''} title="Distribute Left Edges"><i class="ph ph-align-left"></i></button>
          <button type="button" class="chi-align-btn" data-dist="hcenter" ${distDisabled ? 'disabled' : ''} title="Distribute Horizontally"><i class="ph ph-distribute-horizontal"></i></button>
          <button type="button" class="chi-align-btn" data-dist="right" ${distDisabled ? 'disabled' : ''} title="Distribute Right Edges"><i class="ph ph-align-right"></i></button>
          <button type="button" class="chi-align-btn" data-dist="top" ${distDisabled ? 'disabled' : ''} title="Distribute Top Edges"><i class="ph ph-align-top"></i></button>
          <button type="button" class="chi-align-btn" data-dist="vcenter" ${distDisabled ? 'disabled' : ''} title="Distribute Vertically"><i class="ph ph-distribute-vertical"></i></button>
          <button type="button" class="chi-align-btn" data-dist="bottom" ${distDisabled ? 'disabled' : ''} title="Distribute Bottom Edges"><i class="ph ph-align-bottom"></i></button>
        </div>
        ${clip && clip.kind !== 'audio' && clip.kind !== 'adjustment' ? `
          <div class="chi-align-subhdr" style="margin-top:10px;"><span>Anchor Point</span></div>
          <div class="tl-prop-row">
            <div class="tl-prop-pair" style="width:100%; justify-content:space-between;">
              <label class="tl-prop-field"><span>X</span><input class="chi-sp-ax" type="number" step="1" value="${ax}" style="width:52px;"></label>
              <label class="tl-prop-field"><span>Y</span><input class="chi-sp-ay" type="number" step="1" value="${ay}" style="width:52px;"></label>
              <button type="button" class="tl-btn icon chi-sp-anc-ctr" style="height:24px; width:24px;" title="Center Anchor Point"><i class="ph ph-crosshair"></i></button>
            </div>
          </div>
        ` : ''}
      </div>
    `;

    host.querySelector('.chi-sp-alref')?.addEventListener('change', (e) => { tl._chiAlignTo = e.target.value; });
    host.querySelectorAll('[data-align]').forEach((b) => {
      b.onclick = () => {
        b.blur();
        const mode = selCount >= 2 ? (tl._chiAlignTo === 'comp' ? 'comp' : 'selection') : 'comp';
        tl.alignSelectedClips?.(b.dataset.align, mode);
      };
    });
    host.querySelectorAll('[data-dist]').forEach((b) => {
      b.onclick = () => { b.blur(); tl.distributeSelectedClips?.(b.dataset.dist); };
    });
    const axEl = host.querySelector('.chi-sp-ax'), ayEl = host.querySelector('.chi-sp-ay');
    if (axEl) { axEl.oninput = () => { const v = parseFloat(axEl.value); if (!Number.isNaN(v)) tl.setClipTransformProp(clip, 'anchorX', v); }; tl.bindScrubbyNumber?.(axEl); }
    if (ayEl) { ayEl.oninput = () => { const v = parseFloat(ayEl.value); if (!Number.isNaN(v)) tl.setClipTransformProp(clip, 'anchorY', v); }; tl.bindScrubbyNumber?.(ayEl); }
    host.querySelector('.chi-sp-anc-ctr')?.addEventListener('click', () => tl.centerAnchorPoint?.(clip));
  }

  function renderEffectsPresetsSubPanel(tl, host) {
    // Render independent always-ready searchable Effects & Presets catalog!
    const prevScroll = host.querySelector('.tl-fx-browse-list')?.scrollTop || 0;
    const prevQuery = host.dataset.fxQuery || '';
    const isAeTab = host.dataset.fxTab === 'ae';
    const catalog = tl.getAllEffectsCatalog();
    const items = isAeTab ? (catalog.aeItems || []) : catalog.items;
    const tabs = isAeTab ? (catalog.aeTabs || []) : catalog.tabs;
    const categories = tabs.filter((t) => t.id !== 'all');
    if (!host._openFolders) host._openFolders = new Set(['core', 'blur', 'color']);

    host.innerHTML = `
      <div class="tl-fx-browse-wrap" style="padding:8px; height:100%; box-sizing:border-box;">
        <div class="chi-fx-cat-switch">
          <button type="button" class="chi-fx-cat-pill ${!isAeTab ? 'active' : ''}" data-sp-fxtab="studio">Studio</button>
          <button type="button" class="chi-fx-cat-pill ${isAeTab ? 'active' : ''}" data-sp-fxtab="ae">Standard</button>
        </div>
        <div style="display:flex; align-items:center; gap:6px;">
          <input type="text" class="tl-fx-picker-search chi-sp-fxsearch" style="height:26px;" placeholder="Search effect" value="${esc(prevQuery)}">
          <span class="tl-fx-picker-count chi-sp-fxcnt">${items.length}</span>
        </div>
        <div class="tl-fx-browse-list chi-sp-fxlist"></div>
      </div>
    `;
    const listEl = host.querySelector('.chi-sp-fxlist');
    const searchEl = host.querySelector('.chi-sp-fxsearch');
    const cntEl = host.querySelector('.chi-sp-fxcnt');

    const drawList = () => {
      const q = (host.dataset.fxQuery || '').trim().toLowerCase();
      const groups = [];
      let total = 0;
      for (const cat of categories) {
        const matched = items.filter((it) => it.category === cat.id && (!q || it.name.toLowerCase().includes(q) || it.categoryLabel.toLowerCase().includes(q)));
        if (matched.length === 0) continue;
        total += matched.length;
        groups.push({ id: cat.id, label: cat.label, items: matched });
      }
      cntEl.textContent = String(total);
      if (total === 0) {
        listEl.innerHTML = `<div style="padding:14px; text-align:center; opacity:0.55; font-size:10.5px;">No matching effects</div>`;
        return;
      }
      listEl.innerHTML = groups.map((g) => {
        const isOpen = !!q || host._openFolders.has(g.id);
        return `
          <div class="tl-fx-folder">
            <button type="button" class="tl-fx-folder-hdr ${isOpen ? 'open' : ''}" data-sp-fld="${esc(g.id)}">
              <span class="tl-fx-folder-left"><span class="tl-fx-folder-sign">${isOpen ? '−' : '+'}</span><span>${esc(g.label)}</span></span>
              <span class="tl-fx-folder-count">${g.items.length}</span>
            </button>
            ${isOpen ? `<div class="tl-fx-folder-body">${g.items.map((it) => `
              <button type="button" class="tl-fx-browse-row" data-sp-pickfx="${esc(it.id)}">
                <span class="tl-fx-browse-dot"></span><span>${esc(it.name)}</span>
              </button>`).join('')}</div>` : ''}
          </div>
        `;
      }).join('');
      listEl.querySelectorAll('[data-sp-fld]').forEach((b) => {
        b.onclick = () => {
          const cid = b.dataset.spFld;
          if (host._openFolders.has(cid)) host._openFolders.delete(cid);
          else host._openFolders.add(cid);
          drawList();
        };
      });
      listEl.querySelectorAll('[data-sp-pickfx]').forEach((b) => {
        b.onclick = () => {
          const eid = b.dataset.spPickfx;
          tl._lastFxPickScrollTop = listEl.scrollTop;
          tl._lastFxPickFromSubPanel = true;
          const curSel = tl.getPrimarySelectedClip();
          if (!curSel || curSel.kind === 'audio') tl.addAdjustmentClip(eid);
          else tl.assignEffectToSelectedClip(eid, true);
        };
      });
    };

    host.querySelectorAll('[data-sp-fxtab]').forEach((b) => {
      b.onclick = () => { host.dataset.fxTab = b.dataset.spFxtab; renderEffectsPresetsSubPanel(tl, host); };
    });
    searchEl.oninput = () => { host.dataset.fxQuery = searchEl.value; drawList(); };
    drawList();
    listEl.scrollTop = prevScroll;
  }

  function renderEffectControlsSubPanel(tl, host) {
    const clip = tl.getPrimarySelectedClip();
    const fx = (clip && clip.kind !== 'audio') ? tl.getActiveEffectEntry(clip) : null;
    if (!clip || clip.kind === 'audio' || !fx || !fx.effectId || fx.effectId === 'none') {
      host.innerHTML = `
        <div class="chi-sp-empty">
          <div>No effects on selected layer</div>
          <button type="button" class="tl-btn primary chi-sp-ec-add" style="height:24px; font-size:10.5px; padding:0 10px; margin-top:6px;">Add Effect</button>
        </div>
      `;
      host.querySelector('.chi-sp-ec-add')?.addEventListener('click', () => tl.openQuickFxConsole?.());
      return;
    }
    const savedBrowse = tl._fxInlineBrowseOpen;
    tl._fxInlineBrowseOpen = false;
    try {
      tl.renderFxControlsTab(host);
    } finally {
      tl._fxInlineBrowseOpen = savedBrowse;
    }
  }

  function renderGraphSubPanel(tl, host) {
    const prevScroll = host.scrollTop;
    tl.renderFlowGraphTab(host);
    host.scrollTop = prevScroll;
  }

  // --------------------------------------------------------------------------
  // Audio Levels Standalone Dockable Sub-Panel (Stereo L/R dB + Peak Hold + Master)
  // --------------------------------------------------------------------------
  function ensureDockPanelsCss() {
    if (document.getElementById('chi-dock-panels-v33-css')) return;
    const st = document.createElement('style');
    st.id = 'chi-dock-panels-v33-css';
    st.textContent = `
      /* Hide legacy inline VU meter in timeline toolbar (replaced by Audio panel) */
      #chi-vu-meter { display: none !important; }

      /* Audio Levels Panel */
      .chi-audio-panel {
        display: flex;
        flex-direction: column;
        height: 100%;
        padding: 10px;
        gap: 10px;
        box-sizing: border-box;
        user-select: none;
        font-family: 'Geist', sans-serif;
      }
      .chi-audio-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        font-size: 10px;
        color: var(--tl-text-dim);
      }
      .chi-audio-db-readout {
        font-family: 'Geist Mono', monospace;
        font-size: 10px;
        font-weight: 600;
        color: var(--tl-text-bright);
        letter-spacing: -0.02em;
      }
      .chi-audio-db-readout.clipping { color: #ef4444; }
      .chi-audio-meters-stage {
        flex: 1;
        min-height: 110px;
        max-height: 260px;
        display: flex;
        align-items: stretch;
        justify-content: center;
        gap: 10px;
        padding: 8px 10px;
        border-radius: 5px;
        background: var(--tl-bg);
        border: 1px solid var(--tl-border);
        cursor: pointer;
      }
      .chi-audio-scale {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        align-items: flex-end;
        padding: 2px 0 16px 0;
        font-family: 'Geist Mono', monospace;
        font-size: 8.5px;
        color: var(--tl-text-dim);
        opacity: 0.75;
        min-width: 20px;
      }
      .chi-audio-ch-col {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        flex: 0 0 18px;
      }
      .chi-audio-clip-led {
        width: 14px;
        height: 4px;
        border-radius: 1.5px;
        background: rgba(128, 128, 128, 0.22);
        transition: background 0.12s;
      }
      .chi-audio-clip-led.on {
        background: #ef4444;
        box-shadow: 0 0 6px rgba(239, 68, 68, 0.7);
      }
      .chi-audio-bar-track {
        position: relative;
        width: 14px;
        flex: 1;
        border-radius: 2.5px;
        background: rgba(128, 128, 128, 0.14);
        overflow: hidden;
      }
      .chi-audio-bar-fill {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        height: 0%;
        background: linear-gradient(to top, #22c55e 0%, #22c55e 68%, #eab308 82%, #ef4444 96%);
        transition: height 45ms linear;
        will-change: height;
      }
      .chi-audio-peak-hold {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0%;
        height: 2px;
        background: #ffffff;
        opacity: 0;
        transition: opacity 0.15s;
        pointer-events: none;
      }
      body[data-chi-theme="white"] .chi-audio-peak-hold {
        background: #0f172a;
      }
      .chi-audio-peak-hold.vis { opacity: 0.92; }
      .chi-audio-peak-hold.hot { background: #ef4444 !important; }
      .chi-audio-ch-lbl {
        font-family: 'Geist Mono', monospace;
        font-size: 9px;
        font-weight: 600;
        color: var(--tl-text-dim);
      }
      .chi-audio-master {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding-top: 6px;
        border-top: 1px solid var(--tl-border);
      }
      .chi-audio-master-row {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .chi-audio-mute-btn {
        width: 22px;
        height: 22px;
        padding: 0;
        border-radius: 4px;
        border: 1px solid var(--tl-border);
        background: transparent;
        color: var(--tl-text-bright);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        font-size: 12px;
      }
      .chi-audio-mute-btn:hover { background: var(--tl-hover); }
      .chi-audio-mute-btn.muted {
        color: #ef4444;
        border-color: rgba(239, 68, 68, 0.45);
        background: rgba(239, 68, 68, 0.1);
      }
      .chi-audio-vol-slider {
        flex: 1;
        min-width: 40px;
        height: 4px;
        accent-color: var(--chi-accent);
        cursor: pointer;
      }
      .chi-audio-vol-lbl {
        font-family: 'Geist Mono', monospace;
        font-size: 9.5px;
        color: var(--tl-text-dim);
        min-width: 34px;
        text-align: right;
        cursor: pointer;
      }

      /* History Panel */
      .chi-history-panel {
        display: flex;
        flex-direction: column;
        height: 100%;
        box-sizing: border-box;
        font-family: 'Geist', sans-serif;
        user-select: none;
      }
      .chi-history-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        padding: 6px 8px;
        border-bottom: 1px solid var(--tl-border);
        flex-shrink: 0;
      }
      .chi-history-meta {
        font-family: 'Geist Mono', monospace;
        font-size: 9.5px;
        color: var(--tl-text-dim);
      }
      .chi-history-acts {
        display: inline-flex;
        align-items: center;
        gap: 3px;
      }
      .chi-history-act {
        width: 22px;
        height: 22px;
        border: 1px solid transparent;
        border-radius: 3px;
        background: transparent;
        color: var(--tl-text-dim);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        font-size: 12px;
      }
      .chi-history-act:hover:not(:disabled) {
        background: var(--tl-hover);
        color: var(--tl-text-bright);
      }
      .chi-history-act:disabled {
        opacity: 0.35;
        cursor: default;
      }
      .chi-history-list {
        flex: 1;
        overflow-y: auto;
        padding: 4px;
        display: flex;
        flex-direction: column;
        gap: 1px;
      }
      .chi-history-item {
        display: flex;
        align-items: center;
        gap: 7px;
        width: 100%;
        height: 24px;
        padding: 0 8px;
        border: none;
        border-radius: 4px;
        background: transparent;
        color: var(--tl-text-bright);
        font-family: 'Geist', sans-serif;
        font-size: 11px;
        text-align: left;
        cursor: pointer;
        flex-shrink: 0;
        transition: background 0.08s, color 0.08s;
      }
      .chi-history-item:hover {
        background: var(--tl-hover);
      }
      .chi-history-item.active {
        background: rgba(var(--chi-accent-rgb), 0.14);
        color: var(--chi-accent);
        font-weight: 600;
      }
      .chi-history-item.future {
        color: var(--tl-text-dim);
        opacity: 0.56;
        font-style: italic;
      }
      .chi-history-item.future:hover {
        opacity: 0.88;
      }
      .chi-history-idx {
        font-family: 'Geist Mono', monospace;
        font-size: 9px;
        color: var(--tl-text-dim);
        min-width: 16px;
        text-align: right;
        opacity: 0.7;
      }
      .chi-history-item.active .chi-history-idx {
        color: var(--chi-accent);
        opacity: 1;
      }
      .chi-history-lbl {
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .chi-history-dot {
        width: 5px;
        height: 5px;
        border-radius: 50%;
        background: var(--chi-accent);
        flex-shrink: 0;
      }

      /* Custom Workspace Inline Rename & Actions */
      .chi-ws-row-acts {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        flex-shrink: 0;
      }
      .chi-ws-act-btn {
        border: none;
        background: transparent;
        color: var(--tl-text-dim);
        cursor: pointer;
        width: 18px;
        height: 18px;
        padding: 0;
        border-radius: 3px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        opacity: 0.72;
      }
      .chi-ws-act-btn:hover {
        opacity: 1;
        background: var(--tl-hover);
        color: var(--tl-text-bright);
      }
      .chi-ws-act-btn.danger:hover { color: #e5484d; }
      .chi-ws-inline-inp {
        flex: 1;
        min-width: 60px;
        height: 20px;
        padding: 0 5px;
        border-radius: 3px;
        border: 1px solid var(--chi-accent);
        background: var(--tl-bg);
        color: var(--tl-text-bright);
        font-family: 'Geist', sans-serif;
        font-size: 11px;
        outline: none;
      }
      .chi-ws-save-inline {
        display: flex;
        align-items: center;
        gap: 4px;
        width: 100%;
      }
      .chi-ctx-sub-acts {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        margin-left: 8px;
      }
    `;
    document.head.appendChild(st);
  }

  function ensureStereoAnalysers(tl) {
    const ctx = tl._audioCtx;
    const master = tl._audioMasterGain;
    if (!ctx || !master || ctx.state === 'closed') return null;
    if (tl._chiStereoSplitter && tl._chiStereoCtx === ctx) {
      return { aL: tl._chiAnalyserL, aR: tl._chiAnalyserR, bufL: tl._chiBufL, bufR: tl._chiBufR };
    }
    try {
      const splitter = ctx.createChannelSplitter(2);
      const aL = ctx.createAnalyser();
      const aR = ctx.createAnalyser();
      aL.fftSize = 256;
      aR.fftSize = 256;
      aL.smoothingTimeConstant = 0.55;
      aR.smoothingTimeConstant = 0.55;
      master.connect(splitter);
      splitter.connect(aL, 0);
      splitter.connect(aR, 1);
      tl._chiStereoSplitter = splitter;
      tl._chiStereoCtx = ctx;
      tl._chiAnalyserL = aL;
      tl._chiAnalyserR = aR;
      tl._chiBufL = new Float32Array(aL.fftSize);
      tl._chiBufR = new Float32Array(aR.fftSize);
      return { aL, aR, bufL: tl._chiBufL, bufR: tl._chiBufR };
    } catch {
      return null;
    }
  }

  function linToDb(amp) {
    if (!Number.isFinite(amp) || amp <= 1e-5) return -Infinity;
    return 20 * Math.log10(amp);
  }

  function dbToMeterPct(db) {
    if (!Number.isFinite(db) || db <= -60) return 0;
    if (db >= 0) return 100;
    // Perceptual dB scale: -60dB -> 0%, 0dB -> 100%
    return clamp(((db + 60) / 60) * 100, 0, 100);
  }

  function renderAudioLevelsSubPanel(tl, host) {
    if (host.dataset.audioMounted === '1') {
      syncAudioMasterUI(tl, host);
      return;
    }
    host.dataset.audioMounted = '1';
    if (typeof tl._masterVolume !== 'number') tl._masterVolume = 1.0;
    if (typeof tl._masterMuted !== 'boolean') tl._masterMuted = false;

    const pct = Math.round((tl._masterVolume ?? 1) * 100);
    host.innerHTML = `
      <div class="chi-audio-panel">
        <div class="chi-audio-head">
          <span>Stereo Output</span>
          <span class="chi-audio-db-readout" id="chi-al-db">-∞ dB</span>
        </div>
        <div class="chi-audio-meters-stage" id="chi-al-stage" title="Click to reset peak &amp; clip indicators">
          <div class="chi-audio-scale">
            <span>0</span>
            <span>-6</span>
            <span>-12</span>
            <span>-24</span>
            <span>-48</span>
          </div>
          <div class="chi-audio-ch-col">
            <div class="chi-audio-clip-led" id="chi-al-clip-l"></div>
            <div class="chi-audio-bar-track">
              <div class="chi-audio-bar-fill" id="chi-al-fill-l"></div>
              <div class="chi-audio-peak-hold" id="chi-al-peak-l"></div>
            </div>
            <span class="chi-audio-ch-lbl">L</span>
          </div>
          <div class="chi-audio-ch-col">
            <div class="chi-audio-clip-led" id="chi-al-clip-r"></div>
            <div class="chi-audio-bar-track">
              <div class="chi-audio-bar-fill" id="chi-al-fill-r"></div>
              <div class="chi-audio-peak-hold" id="chi-al-peak-r"></div>
            </div>
            <span class="chi-audio-ch-lbl">R</span>
          </div>
        </div>
        <div class="chi-audio-master">
          <div class="chi-audio-master-row">
            <button type="button" class="chi-audio-mute-btn ${tl._masterMuted ? 'muted' : ''}" id="chi-al-mute" title="Mute / Unmute Master">
              <i class="ph ${tl._masterMuted ? 'ph-speaker-slash' : 'ph-speaker-high'}"></i>
            </button>
            <input type="range" class="chi-audio-vol-slider" id="chi-al-vol" min="0" max="150" step="1" value="${pct}" title="Master Volume">
            <span class="chi-audio-vol-lbl" id="chi-al-vol-lbl" title="Double-click to reset to 100%">${pct}%</span>
          </div>
        </div>
      </div>
    `;

    host.querySelector('#chi-al-stage')?.addEventListener('click', () => {
      if (host._meterState) {
        host._meterState.peakL = -Infinity;
        host._meterState.peakR = -Infinity;
        host._meterState.clipL = false;
        host._meterState.clipR = false;
      }
    });

    host.querySelector('#chi-al-mute')?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      tl.toggleMasterMute?.();
      syncAudioMasterUI(tl, host);
    });

    const volEl = host.querySelector('#chi-al-vol');
    if (volEl) {
      volEl.oninput = () => {
        const v = clamp(parseFloat(volEl.value) / 100, 0, 1.5);
        tl.setMasterVolume?.(v);
        syncAudioMasterUI(tl, host);
      };
    }

    host.querySelector('#chi-al-vol-lbl')?.addEventListener('dblclick', () => {
      tl._masterMuted = false;
      tl.setMasterVolume?.(1.0);
      syncAudioMasterUI(tl, host);
    });
  }

  function syncAudioMasterUI(tl, host) {
    if (!host) return;
    const pct = Math.round((tl._masterVolume ?? 1) * 100);
    const muted = Boolean(tl._masterMuted);
    const muteBtn = host.querySelector('#chi-al-mute');
    if (muteBtn) {
      muteBtn.classList.toggle('muted', muted);
      muteBtn.innerHTML = `<i class="ph ${muted ? 'ph-speaker-slash' : 'ph-speaker-high'}"></i>`;
    }
    const volEl = host.querySelector('#chi-al-vol');
    if (volEl && document.activeElement !== volEl) volEl.value = String(pct);
    const lblEl = host.querySelector('#chi-al-vol-lbl');
    if (lblEl) lblEl.textContent = muted ? 'Mute' : `${pct}%`;
  }

  function renderHistorySubPanel(tl, host) {
    const prevScroll = host.querySelector('.chi-history-list')?.scrollTop ?? 0;
    const entries = typeof tl.getHistoryEntries === 'function'
      ? tl.getHistoryEntries()
      : buildFallbackHistoryEntries(tl);
    const limit = clamp(parseInt(localStorage.getItem('chi_history_limit'), 10) || 30, 10, 50);
    const curIdx = entries.findIndex((e) => e.isCurrent);
    const canUndo = (tl.undoStack?.length || 0) > 0;
    const canRedo = (tl.redoStack?.length || 0) > 0;

    host.innerHTML = `
      <div class="chi-history-panel">
        <div class="chi-history-bar">
          <span class="chi-history-meta">${Math.max(0, curIdx)} / ${Math.max(0, entries.length - 1)} · max ${limit}</span>
          <div class="chi-history-acts">
            <button type="button" class="chi-history-act" data-hact="undo" ${canUndo ? '' : 'disabled'} title="Undo (Ctrl+Z)"><i class="ph ph-arrow-u-up-left"></i></button>
            <button type="button" class="chi-history-act" data-hact="redo" ${canRedo ? '' : 'disabled'} title="Redo (Ctrl+Shift+Z)"><i class="ph ph-arrow-u-up-right"></i></button>
            <button type="button" class="chi-history-act" data-hact="clear" ${(canUndo || canRedo) ? '' : 'disabled'} title="Clear History"><i class="ph ph-trash"></i></button>
          </div>
        </div>
        <div class="chi-history-list">
          ${entries.map((item) => `
            <button type="button" class="chi-history-item ${item.isCurrent ? 'active' : ''} ${item.isFuture ? 'future' : ''}" data-hidx="${item.index}" title="Click to jump to: ${esc(item.label)}">
              <span class="chi-history-idx">${item.index}</span>
              <span class="chi-history-lbl">${esc(item.label)}</span>
              ${item.isCurrent ? '<span class="chi-history-dot"></span>' : ''}
            </button>
          `).join('')}
        </div>
      </div>
    `;

    host.querySelector('[data-hact="undo"]')?.addEventListener('click', (e) => { e.currentTarget.blur(); tl.undo?.(); });
    host.querySelector('[data-hact="redo"]')?.addEventListener('click', (e) => { e.currentTarget.blur(); tl.redo?.(); });
    host.querySelector('[data-hact="clear"]')?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      if (typeof tl.clearHistory === 'function') tl.clearHistory();
      else {
        tl.undoStack = [];
        tl.redoStack = [];
        tl.updateUndoButtons?.();
        renderHistorySubPanel(tl, host);
      }
    });
    host.querySelectorAll('[data-hidx]').forEach((btn) => {
      btn.onclick = () => {
        const idx = parseInt(btn.dataset.hidx, 10);
        if (!Number.isNaN(idx)) tl.jumpToHistory?.(idx);
      };
    });

    const listEl = host.querySelector('.chi-history-list');
    if (listEl) {
      listEl.scrollTop = prevScroll;
      const activeEl = listEl.querySelector('.chi-history-item.active');
      if (activeEl) {
        const lr = listEl.getBoundingClientRect();
        const ar = activeEl.getBoundingClientRect();
        if (ar.bottom > lr.bottom || ar.top < lr.top) {
          activeEl.scrollIntoView({ block: 'nearest' });
        }
      }
    }
  }

  function buildFallbackHistoryEntries(tl) {
    const undo = Array.isArray(tl.undoStack) ? tl.undoStack : [];
    const redo = Array.isArray(tl.redoStack) ? tl.redoStack : [];
    const list = [{ index: 0, label: 'Initial State', isCurrent: undo.length === 0, isFuture: false }];
    for (let i = 0; i < undo.length; i++) {
      const e = undo[i];
      const lbl = (e && typeof e === 'object' && e.label) ? e.label : `Edit ${i + 1}`;
      list.push({ index: i + 1, label: lbl, isCurrent: i === undo.length - 1, isFuture: false });
    }
    for (let j = redo.length - 1, step = 1; j >= 0; j--, step++) {
      const e = redo[j];
      const lbl = (e && typeof e === 'object' && e.label) ? e.label : `Redo ${step}`;
      list.push({ index: undo.length + step, label: lbl, isCurrent: false, isFuture: true });
    }
    return list;
  }

  // --------------------------------------------------------------------------
  // Main Binary Split-Tree Workspace Installer
  // --------------------------------------------------------------------------
  function installWorkspaceDock() {
    const tl = window.__chi || window.__grainrad_timeline;
    if (!tl || tl._chiWorkspaceDockInstalled) return;
    const ws = document.getElementById('tl-workspace');
    const stage = document.getElementById('tl-stage-row');
    const bin = document.getElementById('tl-bin');
    const binRes = document.getElementById('chi-bin-resizer');
    const monCol = stage?.querySelector('.tl-monitor-col');
    const drawer = document.getElementById('tl-fx-drawer');
    const drawerRes = document.getElementById('chi-drawer-resizer');
    const tlResizer = document.getElementById('tl-resizer');
    const dock = document.getElementById('tl-dock');
    if (!ws || !stage || !bin || !monCol || !drawer || !dock) return;

    tl._chiWorkspaceDockInstalled = true;
    ensureDockPanelsCss();
    let layout = loadStoredLayout();
    tl.workspaceLayout = layout;

    // Master Volume & Mute controls synced to Web Audio master gain
    if (typeof tl._masterVolume !== 'number') tl._masterVolume = 1.0;
    if (typeof tl._masterMuted !== 'boolean') tl._masterMuted = false;
    const applyMasterGain = () => {
      if (tl._audioMasterGain && tl.isPlaying) {
        try {
          tl._audioMasterGain.gain.value = tl._masterMuted ? 0 : clamp(tl._masterVolume ?? 1.0, 0, 1.5);
        } catch {}
      }
    };
    tl.setMasterVolume = function (val) {
      this._masterVolume = clamp(Number(val) || 0, 0, 1.5);
      if (this._masterVolume > 0 && this._masterMuted) this._masterMuted = false;
      applyMasterGain();
    };
    tl.toggleMasterMute = function () {
      this._masterMuted = !this._masterMuted;
      applyMasterGain();
    };
    if (typeof tl.play === 'function' && !tl._chiAudioPlayWrapped) {
      tl._chiAudioPlayWrapped = true;
      const origPlay = tl.play.bind(tl);
      tl.play = function (...args) {
        const res = origPlay(...args);
        applyMasterGain();
        return res;
      };
    }

    // Hide legacy static wrappers/resizers (replaced cleanly by recursive split-tree container!)
    stage.style.display = 'none';
    if (binRes) binRes.style.display = 'none';
    if (drawerRes) drawerRes.style.display = 'none';
    if (tlResizer) tlResizer.style.display = 'none';

    // Create Split-Tree Workspace Root inside #tl-workspace (right below titlebar / context bar)
    let splitRoot = document.getElementById('chi-dock-root');
    if (!splitRoot) {
      splitRoot = document.createElement('div');
      splitRoot.id = 'chi-dock-root';
      splitRoot.className = 'chi-dock-root';
      ws.insertBefore(splitRoot, stage);
    }

    // Hidden parking lot for closed native panels so their DOM IDs NEVER get lost!
    let parkEl = document.getElementById('chi-dock-park');
    if (!parkEl) {
      parkEl = document.createElement('div');
      parkEl.id = 'chi-dock-park';
      parkEl.style.display = 'none';
      ws.appendChild(parkEl);
    }

    // Translucent AE-style Drop Zone Preview Overlay
    let dropOverlay = document.getElementById('chi-dock-drop-overlay');
    if (!dropOverlay) {
      dropOverlay = document.createElement('div');
      dropOverlay.id = 'chi-dock-drop-overlay';
      dropOverlay.className = 'chi-dock-drop-overlay';
      dropOverlay.style.display = 'none';
      ws.appendChild(dropOverlay);
    }

    // Floating Windows Layer
    let floatLayer = document.getElementById('chi-dock-float-layer');
    if (!floatLayer) {
      floatLayer = document.createElement('div');
      floatLayer.id = 'chi-dock-float-layer';
      floatLayer.className = 'chi-dock-float-layer';
      ws.appendChild(floatLayer);
    }

    // Map of persistent panel content DOM elements
    const panelEls = {
      project: bin,
      comp: monCol,
      timeline: dock,
      garden: createSubPanelHost('garden'),
      inspector: drawer,
      character: createSubPanelHost('character'),
      align: createSubPanelHost('align'),
      effects_presets: createSubPanelHost('effects_presets'),
      effect_controls: createSubPanelHost('effect_controls'),
      graph: createSubPanelHost('graph'),
      audio_levels: createSubPanelHost('audio_levels'),
      history: createSubPanelHost('history'),
    };

    // Strip old fixed-width inline styles on native panels so they fill their split panes cleanly
    const prepNativePanel = (el) => {
      el.classList.remove('collapsed', 'chi-floating-panel');
      el.classList.add('chi-docked-native');
      el.style.width = '';
      el.style.height = '';
      el.style.flex = '';
      el.style.borderLeft = '';
      el.style.borderRight = '';
      el.style.left = '';
      el.style.top = '';
      el.style.zIndex = '';
    };

    // Sync any currently visible independent sub-panels
    const isPanelVisible = (pid) => {
      const grp = findGroupContainingPanel(layout.root, pid);
      if (grp) {
        if (grp.mode === 'stacked') return (grp.openStacked || []).includes(pid);
        return grp.active === pid;
      }
      return (layout.floating || []).some((f) => f.panelId === pid);
    };

    const isPanelInWorkspace = (pid) => {
      return Boolean(findGroupContainingPanel(layout.root, pid) || (layout.floating || []).some((f) => f.panelId === pid));
    };

    const refreshSubPanels = () => {
      const ae = document.activeElement;
      if (isPanelVisible('character') && !(ae && panelEls.character.contains(ae))) {
        renderCharacterSubPanel(tl, panelEls.character);
      }
      if (isPanelVisible('align') && !(ae && panelEls.align.contains(ae))) {
        renderAlignSubPanel(tl, panelEls.align);
      }
      if (isPanelVisible('effects_presets') && !panelEls.effects_presets.dataset.mountedOnce) {
        panelEls.effects_presets.dataset.mountedOnce = '1';
        renderEffectsPresetsSubPanel(tl, panelEls.effects_presets);
      }
      if (isPanelVisible('effect_controls') && !(ae && panelEls.effect_controls.contains(ae))) {
        renderEffectControlsSubPanel(tl, panelEls.effect_controls);
      }
      if (isPanelVisible('graph') && !window.__chiFlowDragging && !(ae && panelEls.graph.contains(ae))) {
        renderGraphSubPanel(tl, panelEls.graph);
      }
      if (isPanelVisible('garden') && typeof window.__chiRenderGardenPanel === 'function' && !(ae && panelEls.garden.contains(ae))) {
        window.__chiRenderGardenPanel(tl, panelEls.garden);
      }
      if (isPanelVisible('audio_levels')) {
        renderAudioLevelsSubPanel(tl, panelEls.audio_levels);
        ensureAudioMeterLoop();
      }
      if (isPanelVisible('history') && !(ae && panelEls.history.contains(ae))) {
        renderHistorySubPanel(tl, panelEls.history);
      }
    };
    tl.refreshHistoryPanel = () => {
      if (isPanelVisible('history')) {
        renderHistorySubPanel(tl, panelEls.history);
      }
    };
    const prevOnHistoryChange = tl.onHistoryChange;
    tl.onHistoryChange = () => {
      prevOnHistoryChange?.();
      tl.refreshHistoryPanel?.();
    };
    tl.onUndoPreserveEffectsTab = (savedScroll) => {
      const fxGrp = findGroupContainingPanel(layout.root, 'effects_presets');
      if (fxGrp && fxGrp.active !== 'effects_presets') {
        fxGrp.active = 'effects_presets';
        saveStoredLayout(layout);
        renderLayout();
      }
      const listEl = panelEls.effects_presets?.querySelector('.chi-sp-fxlist');
      const targetScroll = typeof savedScroll === 'number' ? savedScroll : (tl._lastFxPickScrollTop || 0);
      if (listEl && targetScroll > 0) {
        listEl.scrollTop = targetScroll;
        requestAnimationFrame(() => { if (listEl) listEl.scrollTop = targetScroll; });
      }
    };

    // Live Stereo Audio Levels rAF Loop (only ticks while Audio panel is visible!)
    let _audioMeterRaf = 0;
    const evalAudioVolKf = (basePct, kfs, lt) => {
      if (!Array.isArray(kfs) || kfs.length === 0) return basePct;
      if (lt <= kfs[0].t) return Number(kfs[0].v) || 0;
      if (lt >= kfs[kfs.length - 1].t) return Number(kfs[kfs.length - 1].v) || 0;
      for (let i = 0; i < kfs.length - 1; i++) {
        const a = kfs[i], b = kfs[i + 1];
        if (lt >= a.t && lt <= b.t) {
          if (a.ease === 'hold') return Number(a.v) || 0;
          const f = clamp((lt - a.t) / Math.max(1e-5, b.t - a.t), 0, 1);
          return (Number(a.v) || 0) + ((Number(b.v) || 0) - (Number(a.v) || 0)) * f;
        }
      }
      return Number(kfs[kfs.length - 1].v) || 0;
    };
    const ensureAudioMeterLoop = () => {
      if (_audioMeterRaf) return;
      const host = panelEls.audio_levels;
      if (!host._meterState) {
        host._meterState = {
          smL: 0, smR: 0,
          peakL: -Infinity, peakR: -Infinity,
          peakHoldMsL: 0, peakHoldMsR: 0,
          clipL: false, clipR: false,
        };
      }
      const tick = (nowMs) => {
        if (!isPanelVisible('audio_levels')) {
          _audioMeterRaf = 0;
          return;
        }
        const st = host._meterState;
        const fillL = host.querySelector('#chi-al-fill-l');
        const fillR = host.querySelector('#chi-al-fill-r');
        const peakElL = host.querySelector('#chi-al-peak-l');
        const peakElR = host.querySelector('#chi-al-peak-r');
        const clipElL = host.querySelector('#chi-al-clip-l');
        const clipElR = host.querySelector('#chi-al-clip-r');
        const dbEl = host.querySelector('#chi-al-db');

        let ampL = 0, ampR = 0;
        const masterScale = tl._masterMuted ? 0 : clamp(tl._masterVolume ?? 1.0, 0, 1.5);
        if (tl.isPlaying && !tl._aeCachingPass) {
          // Keep live master gain synced while playing
          if (tl._audioMasterGain) {
            try {
              if (Math.abs(tl._audioMasterGain.gain.value - masterScale) > 0.005) {
                tl._audioMasterGain.gain.value = masterScale;
              }
            } catch {}
          }
          const webActive = Array.isArray(tl._webAudioSources) && tl._webAudioSources.length > 0 && tl._audioCtx?.state === 'running';
          const stereo = webActive ? ensureStereoAnalysers(tl) : null;
          if (stereo) {
            stereo.aL.getFloatTimeDomainData(stereo.bufL);
            stereo.aR.getFloatTimeDomainData(stereo.bufR);
            let sumL = 0, sumR = 0, maxL = 0, maxR = 0;
            for (let i = 0; i < stereo.bufL.length; i++) {
              const sL = stereo.bufL[i];
              const sR = stereo.bufR[i];
              sumL += sL * sL;
              sumR += sR * sR;
              const aL = Math.abs(sL);
              const aR = Math.abs(sR);
              if (aL > maxL) maxL = aL;
              if (aR > maxR) maxR = aR;
            }
            ampL = Math.max(Math.sqrt(sumL / stereo.bufL.length) * 1.35, maxL * 0.85);
            ampR = Math.max(Math.sqrt(sumR / stereo.bufR.length) * 1.35, maxR * 0.85);
          } else if (webActive && tl._audioAnalyser && tl._audioAnalyserBuf) {
            tl._audioAnalyser.getFloatTimeDomainData(tl._audioAnalyserBuf);
            let sum = 0;
            for (let i = 0; i < tl._audioAnalyserBuf.length; i++) sum += tl._audioAnalyserBuf[i] * tl._audioAnalyserBuf[i];
            ampL = Math.sqrt(sum / tl._audioAnalyserBuf.length) * 1.4;
            ampR = ampL;
          } else if (masterScale > 0.001) {
            const hasSolo = tl.tracks.some((t) => t.solo);
            for (const c of tl.clips) {
              if ((c.kind === 'audio' || c.kind === 'video') && !c.audioDetached && tl.playhead >= c.start && tl.playhead < c.start + c.duration) {
                const trk = tl.tracks.find((t) => t.id === c.trackId);
                if (trk && !trk.muted && (!hasSolo || trk.solo) && (c.kind === 'audio' || trk.visible)) {
                  const localT = clamp(tl.playhead - c.start, 0, c.duration);
                  const basePct = (c.volume ?? 1) * 100;
                  let vol = clamp(evalAudioVolKf(basePct, c.keyframes?.volume, localT) / 100, 0, 2) * masterScale;
                  if (c.fadeIn > 0.005 && localT < c.fadeIn) vol *= clamp(localT / c.fadeIn, 0, 1);
                  if (c.fadeOut > 0.005 && localT > c.duration - c.fadeOut) vol *= clamp((c.duration - localT) / c.fadeOut, 0, 1);
                  if (vol <= 0.001) continue;
                  const med = tl.mediaBin.find((m) => m.id === c.mediaId);
                  if (med?.hasAudio !== false || c.kind === 'audio') {
                    const peaks = med?.waveformPeaks;
                    if (Array.isArray(peaks) && peaks.length > 0) {
                      const srcDur = Math.max(0.1, med?.duration || c.sourceDuration || c.duration);
                      const frac = clamp(((c.trimIn || 0) + localT * (c.speed || 1)) / srcDur, 0, 0.999);
                      const idx = Math.floor(frac * peaks.length);
                      const pL = (peaks[idx] || 0) * vol;
                      const pR = (peaks[Math.min(peaks.length - 1, idx + 1)] ?? peaks[idx] ?? 0) * vol;
                      ampL = Math.max(ampL, pL);
                      ampR = Math.max(ampR, pR);
                    }
                  }
                }
              }
            }
          }
        }

        // Smooth release for natural ballistic meter feel
        st.smL = ampL >= st.smL ? ampL : st.smL * 0.84;
        st.smR = ampR >= st.smR ? ampR : st.smR * 0.84;
        if (st.smL < 0.0005) st.smL = 0;
        if (st.smR < 0.0005) st.smR = 0;

        const dbL = linToDb(st.smL);
        const dbR = linToDb(st.smR);
        const pctL = dbToMeterPct(dbL);
        const pctR = dbToMeterPct(dbR);

        // Peak hold with 1.1s hold time + smooth decay
        if (dbL >= st.peakL) { st.peakL = dbL; st.peakHoldMsL = nowMs; }
        else if (nowMs - st.peakHoldMsL > 1100) { st.peakL = Math.max(-65, st.peakL - 0.65); }
        if (dbR >= st.peakR) { st.peakR = dbR; st.peakHoldMsR = nowMs; }
        else if (nowMs - st.peakHoldMsR > 1100) { st.peakR = Math.max(-65, st.peakR - 0.65); }

        if (dbL >= -0.4) st.clipL = true;
        if (dbR >= -0.4) st.clipR = true;

        if (fillL) fillL.style.height = `${pctL.toFixed(1)}%`;
        if (fillR) fillR.style.height = `${pctR.toFixed(1)}%`;

        const pPctL = dbToMeterPct(st.peakL);
        const pPctR = dbToMeterPct(st.peakR);
        if (peakElL) {
          peakElL.style.bottom = `${clamp(pPctL, 0, 98).toFixed(1)}%`;
          peakElL.classList.toggle('vis', pPctL > 1);
          peakElL.classList.toggle('hot', st.peakL >= -3);
        }
        if (peakElR) {
          peakElR.style.bottom = `${clamp(pPctR, 0, 98).toFixed(1)}%`;
          peakElR.classList.toggle('vis', pPctR > 1);
          peakElR.classList.toggle('hot', st.peakR >= -3);
        }
        if (clipElL) clipElL.classList.toggle('on', st.clipL);
        if (clipElR) clipElR.classList.toggle('on', st.clipR);
        if (dbEl) {
          const maxDb = Math.max(dbL, dbR);
          dbEl.textContent = Number.isFinite(maxDb) && maxDb > -60 ? `${maxDb.toFixed(1)} dB` : '-∞ dB';
          dbEl.classList.toggle('clipping', st.clipL || st.clipR);
        }

        _audioMeterRaf = requestAnimationFrame(tick);
      };
      _audioMeterRaf = requestAnimationFrame(tick);
    };
    tl.refreshFlowGraphPanel = () => {
      if (!window.__chiFlowDragging && isPanelVisible('graph')) {
        renderGraphSubPanel(tl, panelEls.graph);
      }
    };
    tl.refreshGardenPanel = () => {
      if (isPanelVisible('garden') && typeof window.__chiRenderGardenPanel === 'function') {
        window.__chiRenderGardenPanel(tl, panelEls.garden, true);
      }
    };
    tl.openGardenInTimeline = () => {
      const tlGrp = findGroupContainingPanel(layout.root, 'timeline');
      const existing = findGroupContainingPanel(layout.root, 'garden');
      if (existing) {
        if (existing.active === 'garden' && existing === tlGrp) {
          existing.active = 'timeline';
        } else {
          existing.active = 'garden';
        }
        saveStoredLayout(layout);
        renderLayout();
        return;
      }
      openPanel('garden', 'bottom', tlGrp?.id || null);
    };

    // Keep topbar toggle icons synced with panel presence
    const syncTopbarButtons = () => {
      const hasProj = isPanelInWorkspace('project');
      const hasInsp = isPanelInWorkspace('inspector');
      tl.binOpen = hasProj;
      tl.fxDrawerOpen = hasInsp;
      document.getElementById('tl-btn-bin')?.classList.toggle('active', hasProj);
      document.getElementById('tl-btn-props')?.classList.toggle('active', hasInsp);
    };

    // Notify Monitor & Timeline whenever any pane resizes
    let _resizeRaf = 0;
    const scheduleGeometrySync = () => {
      if (_resizeRaf) return;
      _resizeRaf = requestAnimationFrame(() => {
        _resizeRaf = 0;
        tl.applyMonitorTransform?.();
        tl.drawRuler?.();
        tl.updateMonitorGizmo?.();
        if (tl.aeGraph?.open) tl.aeGraph.render?.();
      });
    };

    // Inject compact Workspace Presets + Add Window button into topbar right group!
    const topRight = ws.querySelector('.chi-wb-right');
    if (topRight && !document.getElementById('chi-btn-workspace')) {
      const wsBtn = document.createElement('button');
      wsBtn.type = 'button';
      wsBtn.id = 'chi-btn-workspace';
      wsBtn.className = 'tl-btn icon';
      wsBtn.title = 'Workspaces & Panels (Add Side-by-Side Windows)';
      wsBtn.innerHTML = '<i class="ph ph-squares-four"></i>';
      wsBtn.onclick = (e) => {
        e.stopPropagation();
        wsBtn.blur();
        openWorkspacePopover(wsBtn);
      };
      const propsBtn = document.getElementById('tl-btn-props');
      if (propsBtn && propsBtn.parentElement === topRight) {
        propsBtn.insertAdjacentElement('afterend', wsBtn);
      } else {
        topRight.insertBefore(wsBtn, topRight.firstChild);
      }
    }

    // ------------------------------------------------------------------------
    // Panel Operations (Open, Close, Float, Dock Back, Toggle Stacked Mode)
    // ------------------------------------------------------------------------
    // Remember each closed panel's home tab group + position so reopening restores it right back!
    const lastGroupMemory = {};

    const openPanel = (panelId, targetZone = 'right', preferredGid = null) => {
      if (!PANEL_DEFS[panelId]) return;
      const existingGrp = findGroupContainingPanel(layout.root, panelId);
      if (existingGrp) {
        existingGrp.active = panelId;
        if (existingGrp.mode === 'stacked' && !existingGrp.openStacked.includes(panelId)) {
          existingGrp.openStacked.push(panelId);
        }
        saveStoredLayout(layout);
        renderLayout();
        return;
      }
      const existingFloat = (layout.floating || []).find((f) => f.panelId === panelId);
      if (existingFloat) {
        bringFloatFront(panelId);
        return;
      }

      // 1. Restore back into its previous tab group (or explicit preferredGid) if that group still exists!
      const mem = lastGroupMemory[panelId];
      const targetHomeGid = preferredGid || mem?.gid || null;
      const homeGrp = targetHomeGid ? findGroupById(layout.root, targetHomeGid) : null;
      if (homeGrp) {
        const idx = typeof mem?.idx === 'number' ? clamp(mem.idx, 0, homeGrp.tabs.length) : homeGrp.tabs.length;
        if (!homeGrp.tabs.includes(panelId)) homeGrp.tabs.splice(idx, 0, panelId);
        homeGrp.active = panelId;
        if (!homeGrp.openStacked) homeGrp.openStacked = [];
        if (!homeGrp.openStacked.includes(panelId)) homeGrp.openStacked.push(panelId);
        saveStoredLayout(layout);
        renderLayout();
        return;
      }

      // 2. Fallback: smart side-by-side placement relative to Composition
      const compGrp = findGroupContainingPanel(layout.root, 'comp');
      if (compGrp) {
        const zone = panelId === 'project' ? 'left' : targetZone;
        layout.root = splitGroupInTree(layout.root, compGrp.id, panelId, zone);
      } else {
        layout.root = {
          type: 'split',
          dir: 'row',
          ratio: 0.72,
          a: layout.root,
          b: { type: 'group', id: newGid(), mode: 'tabs', tabs: [panelId], active: panelId, openStacked: [panelId] },
        };
      }
      layout.preset = 'custom';
      saveStoredLayout(layout);
      renderLayout();
    };

    const closePanel = (panelId) => {
      if (!PANEL_DEFS[panelId] || !PANEL_DEFS[panelId].closable) return;
      const grp = findGroupContainingPanel(layout.root, panelId);
      if (grp && grp.tabs.length > 1) {
        lastGroupMemory[panelId] = { gid: grp.id, idx: grp.tabs.indexOf(panelId) };
      }
      layout.root = removePanelFromTree(layout.root, panelId) || WORKSPACE_PRESETS.default.build().root;
      layout.floating = (layout.floating || []).filter((f) => f.panelId !== panelId);
      layout.preset = 'custom';
      saveStoredLayout(layout);
      renderLayout();
    };

    const togglePanel = (panelId) => {
      if (isPanelInWorkspace(panelId)) closePanel(panelId);
      else openPanel(panelId, panelId === 'project' ? 'left' : 'right');
    };

    const floatPanel = (panelId, rectOverride = null) => {
      if (!PANEL_DEFS[panelId] || !PANEL_DEFS[panelId].closable) return;
      const el = panelEls[panelId];
      const r = el?.getBoundingClientRect?.();
      layout.root = removePanelFromTree(layout.root, panelId) || layout.root;
      layout.floating = (layout.floating || []).filter((f) => f.panelId !== panelId);
      layout.floating.push({
        panelId,
        left: rectOverride?.left ?? clamp(Math.round((r?.left || 140) + 18), 24, Math.max(40, window.innerWidth - 320)),
        top: rectOverride?.top ?? clamp(Math.round((r?.top || 72) + 18), 42, Math.max(60, window.innerHeight - 280)),
        width: rectOverride?.width ?? clamp(Math.round(r?.width || 290), 230, 520),
        height: rectOverride?.height ?? clamp(Math.round(Math.min(r?.height || 460, window.innerHeight - 120)), 220, 680),
      });
      layout.preset = 'custom';
      saveStoredLayout(layout);
      renderLayout();
    };

    const dockFloatingPanel = (panelId, targetGid = null, zone = 'right') => {
      layout.floating = (layout.floating || []).filter((f) => f.panelId !== panelId);
      if (targetGid && findGroupById(layout.root, targetGid)) {
        layout.root = splitGroupInTree(layout.root, targetGid, panelId, zone);
      } else {
        openPanel(panelId, panelId === 'project' ? 'left' : 'right');
        return;
      }
      layout.preset = 'custom';
      saveStoredLayout(layout);
      renderLayout();
    };

    const movePanelToGroup = (panelId, targetGid, zone, insertIdx = null) => {
      if (!PANEL_DEFS[panelId]) return;
      const srcGrp = findGroupContainingPanel(layout.root, panelId);

      // Reorder tab left/right cleanly within the SAME tab group!
      if (zone === 'tabbar' && srcGrp && srcGrp.id === targetGid) {
        const oldIdx = srcGrp.tabs.indexOf(panelId);
        if (oldIdx === -1) return;
        const nextTabs = srcGrp.tabs.filter((t) => t !== panelId);
        let toIdx = typeof insertIdx === 'number' ? insertIdx : nextTabs.length;
        if (oldIdx < toIdx) toIdx -= 1;
        toIdx = clamp(toIdx, 0, nextTabs.length);
        nextTabs.splice(toIdx, 0, panelId);
        srcGrp.tabs = nextTabs;
        srcGrp.active = panelId;
        layout.preset = 'custom';
        saveStoredLayout(layout);
        renderLayout();
        return;
      }

      // Dropping the sole tab of a group back onto itself does nothing
      if (srcGrp && srcGrp.id === targetGid && srcGrp.tabs.length === 1) return;

      // Remove from floating or tree first
      layout.floating = (layout.floating || []).filter((f) => f.panelId !== panelId);
      layout.root = removePanelFromTree(layout.root, panelId);
      if (!layout.root) {
        layout.root = { type: 'group', id: newGid(), mode: 'tabs', tabs: [panelId], active: panelId, openStacked: [panelId] };
      } else if (targetGid === '__root__') {
        const newGrp = { type: 'group', id: newGid(), mode: 'tabs', tabs: [panelId], active: panelId, openStacked: [panelId] };
        const isRow = (zone === 'left' || zone === 'right');
        const putFirst = (zone === 'left' || zone === 'top');
        layout.root = {
          type: 'split',
          dir: isRow ? 'row' : 'col',
          ratio: putFirst ? 0.24 : 0.76,
          a: putFirst ? newGrp : layout.root,
          b: putFirst ? layout.root : newGrp,
        };
      } else if (zone === 'tabbar') {
        const tgtGrp = findGroupById(layout.root, targetGid);
        if (tgtGrp) {
          const nextTabs = tgtGrp.tabs.filter((t) => t !== panelId);
          const toIdx = clamp(typeof insertIdx === 'number' ? insertIdx : nextTabs.length, 0, nextTabs.length);
          nextTabs.splice(toIdx, 0, panelId);
          tgtGrp.tabs = nextTabs;
          tgtGrp.active = panelId;
          if (!tgtGrp.openStacked) tgtGrp.openStacked = [];
          if (!tgtGrp.openStacked.includes(panelId)) tgtGrp.openStacked.push(panelId);
        }
      } else if (findGroupById(layout.root, targetGid)) {
        layout.root = splitGroupInTree(layout.root, targetGid, panelId, zone);
      } else {
        // Fallback if target group collapsed when removing
        const compGrp = findGroupContainingPanel(layout.root, 'comp');
        if (compGrp) layout.root = splitGroupInTree(layout.root, compGrp.id, panelId, zone === 'center' ? 'right' : zone);
      }
      layout.preset = 'custom';
      saveStoredLayout(layout);
      renderLayout();
    };

    let _floatZ = 95;
    const bringFloatFront = (panelId) => {
      const win = floatLayer.querySelector(`.chi-float-win[data-float-panel="${panelId}"]`);
      if (win) win.style.zIndex = String(++_floatZ);
    };

    // ------------------------------------------------------------------------
    // Drag-to-Dock Engine (Live Block Tab Sliding + Clean Dock Zones, No Gray!)
    // ------------------------------------------------------------------------
    const startPanelDrag = (e, panelId, fromFloat = false) => {
      if (e.button !== 0) return;
      if (e.target.closest('button, input, select, a, .chi-pane-act, .chi-tab-close')) return;
      const sx = e.clientX, sy = e.clientY;
      let dragging = false;
      let mode = 'none'; // 'inline-slide' | 'dock'
      let dropTarget = null;
      let didInlineSwap = false;

      const srcTabEl = !fromFloat ? e.target.closest('.chi-pane-tab') : null;
      const srcTabBar = srcTabEl ? srcTabEl.closest('.chi-pane-tabbar') : null;
      const srcPane = srcTabBar ? srcTabBar.closest('.chi-dock-pane[data-gid]') : null;
      const srcGid = srcPane ? srcPane.dataset.gid : null;
      const srcGrp = srcGid ? findGroupById(layout.root, srcGid) : null;
      const srcTabBarRect = srcTabBar ? srcTabBar.getBoundingClientRect() : null;
      let slideAnchorX = sx;

      const floatWin = fromFloat ? floatLayer.querySelector(`.chi-float-win[data-float-panel="${panelId}"]`) : null;
      const floatRec = fromFloat ? (layout.floating || []).find((f) => f.panelId === panelId) : null;
      const startFloatRect = floatWin?.getBoundingClientRect();

      const computeDropTarget = (mx, my) => {
        const rootR = splitRoot.getBoundingClientRect();
        const wsR = ws.getBoundingClientRect();
        const panes = splitRoot.querySelectorAll('.chi-dock-pane[data-gid]');

        // 1. Hovering another pane's tabbar -> show a subtle tab block ghost right in that tabbar!
        for (const pane of panes) {
          const tb = pane.querySelector(':scope > .chi-pane-tabbar');
          if (!tb) continue;
          const tr = tb.getBoundingClientRect();
          if (mx >= tr.left && mx <= tr.right && my >= tr.top - 4 && my <= tr.bottom + 8) {
            const gid = pane.dataset.gid;
            const tabEls = [...tb.querySelectorAll(':scope > .chi-pane-tab')];
            let insertIdx = tabEls.length;
            let gx = tabEls.length ? tabEls[tabEls.length - 1].getBoundingClientRect().right + 2 : tr.left + 4;
            for (let i = 0; i < tabEls.length; i++) {
              const r = tabEls[i].getBoundingClientRect();
              if (mx < r.left + r.width * 0.5) {
                insertIdx = i;
                gx = r.left;
                break;
              }
            }
            const ghostW = Math.min(86, Math.max(48, (srcTabEl?.getBoundingClientRect().width || 62)));
            return {
              gid,
              zone: 'tabbar',
              insertIdx,
              isTabBar: true,
              rect: { left: Math.round(clamp(gx, tr.left + 2, tr.right - ghostW - 2) - wsR.left), top: Math.round(tr.top - wsR.top + 3), width: Math.round(ghostW), height: Math.max(18, Math.round(tr.height - 6)) },
            };
          }
        }

        // 2. Outer workspace Left / Right / Bottom edges
        const edge = 12;
        if (mx >= rootR.left && mx <= rootR.left + edge && my >= rootR.top + 28 && my <= rootR.bottom) {
          return { gid: '__root__', zone: 'left', label: 'Dock Far Left', rect: { left: rootR.left - wsR.left, top: rootR.top - wsR.top, width: Math.round(rootR.width * 0.22), height: rootR.height } };
        }
        if (mx >= rootR.right - edge && mx <= rootR.right && my >= rootR.top + 28 && my <= rootR.bottom) {
          const w = Math.round(rootR.width * 0.22);
          return { gid: '__root__', zone: 'right', label: 'Dock Far Right', rect: { left: rootR.right - wsR.left - w, top: rootR.top - wsR.top, width: w, height: rootR.height } };
        }
        if (my >= rootR.bottom - edge && my <= rootR.bottom && mx >= rootR.left && mx <= rootR.right) {
          const h = Math.round(rootR.height * 0.26);
          return { gid: '__root__', zone: 'bottom', label: 'Dock Full Bottom', rect: { left: rootR.left - wsR.left, top: rootR.bottom - wsR.top - h, width: rootR.width, height: h } };
        }

        // 3. Pane BODY (below tabbar) -> 5 dock zones (Left / Right / Top / Bottom / Center Tab)
        for (const pane of panes) {
          const r = pane.getBoundingClientRect();
          if (mx < r.left || mx > r.right || my < r.top || my > r.bottom) continue;
          const gid = pane.dataset.gid;
          const tb = pane.querySelector(':scope > .chi-pane-tabbar');
          const bodyTop = tb ? tb.getBoundingClientRect().bottom : r.top;
          const bodyH = Math.max(1, r.bottom - bodyTop);
          const fx = (mx - r.left) / Math.max(1, r.width);
          const fy = (my - bodyTop) / bodyH;
          const ox = r.left - wsR.left;
          const oy = r.top - wsR.top;
          if (fx < 0.20) return { gid, zone: 'left', label: 'Split Left', rect: { left: ox, top: oy, width: Math.round(r.width * 0.44), height: r.height } };
          if (fx > 0.80) return { gid, zone: 'right', label: 'Split Right', rect: { left: ox + Math.round(r.width * 0.56), top: oy, width: Math.round(r.width * 0.44), height: r.height } };
          if (fy < 0.20) return { gid, zone: 'top', label: 'Split Top', rect: { left: ox, top: oy, width: r.width, height: Math.round(r.height * 0.44) } };
          if (fy > 0.80) return { gid, zone: 'bottom', label: 'Split Bottom', rect: { left: ox, top: oy + Math.round(r.height * 0.56), width: r.width, height: Math.round(r.height * 0.44) } };
          return { gid, zone: 'center', label: 'Add Tab', rect: { left: ox + 4, top: oy + 4, width: Math.max(20, r.width - 8), height: Math.max(20, r.height - 8) } };
        }
        return null;
      };

      const renderPreview = (tgt) => {
        if (!tgt) {
          dropOverlay.style.display = 'none';
          dropOverlay.innerHTML = '';
          return;
        }
        dropOverlay.style.display = 'block';
        if (tgt.isTabBar) {
          dropOverlay.innerHTML = `
            <div class="chi-dock-tab-ghost" style="left:${tgt.rect.left}px; top:${tgt.rect.top}px; width:${tgt.rect.width}px; height:${tgt.rect.height}px;">${esc(PANEL_DEFS[panelId]?.title || panelId)}</div>
          `;
        } else {
          dropOverlay.innerHTML = `
            <div class="chi-dock-zone active" style="left:${tgt.rect.left}px; top:${tgt.rect.top}px; width:${tgt.rect.width}px; height:${tgt.rect.height}px;">
              <span>${esc(PANEL_DEFS[panelId]?.title || panelId)} · ${esc(tgt.label)}</span>
            </div>
          `;
        }
      };

      const clearInlineLift = () => {
        if (srcTabEl) {
          srcTabEl.classList.remove('chi-tab-lifting');
          srcTabEl.style.transform = '';
        }
      };

      const onMove = (me) => {
        const dist = Math.hypot(me.clientX - sx, me.clientY - sy);
        if (!dragging) {
          // Fast 5px threshold for smooth horizontal block-sliding within the same tabbar; 14px for tearing out!
          const canSlide = Boolean(srcTabEl && srcGrp && srcGrp.tabs.length > 1 && srcTabBarRect);
          if (canSlide && Math.abs(me.clientX - sx) >= 5 && Math.abs(me.clientY - sy) < 20) {
            dragging = true;
            mode = 'inline-slide';
            slideAnchorX = sx;
            document.body.classList.add('chi-dock-dragging');
            srcTabEl.classList.add('chi-tab-lifting');
          } else if (dist >= 14) {
            dragging = true;
            mode = 'dock';
            document.body.classList.add('chi-dock-dragging');
          } else {
            return;
          }
        }

        if (fromFloat && floatWin && floatRec && startFloatRect) {
          const nl = clamp(Math.round(startFloatRect.left + (me.clientX - sx)), 8, Math.max(20, window.innerWidth - 180));
          const nt = clamp(Math.round(startFloatRect.top + (me.clientY - sy)), 34, Math.max(40, window.innerHeight - 100));
          floatWin.style.left = `${nl}px`;
          floatWin.style.top = `${nt}px`;
          floatRec.left = nl;
          floatRec.top = nt;
          const nearEdge = me.shiftKey || me.clientX < 64 || me.clientX > window.innerWidth - 64 || me.clientY < 64 || me.clientY > window.innerHeight - 64;
          dropTarget = nearEdge ? computeDropTarget(me.clientX, me.clientY) : null;
          renderPreview(dropTarget);
          return;
        }

        // Check if user is still inside their own tabbar -> LIVE-SLIDE the actual tab block left/right!
        if (srcTabEl && srcTabBar && srcGrp && srcGrp.tabs.length > 1 && srcTabBarRect) {
          const insideOwnBar =
            me.clientY >= srcTabBarRect.top - 18 &&
            me.clientY <= srcTabBarRect.bottom + 20 &&
            me.clientX >= srcTabBarRect.left - 16 &&
            me.clientX <= srcTabBarRect.right + 16;

          if (insideOwnBar) {
            if (mode !== 'inline-slide') {
              mode = 'inline-slide';
              dropTarget = null;
              renderPreview(null);
              srcTabEl.classList.add('chi-tab-lifting');
              slideAnchorX = me.clientX;
            }
            const dx = me.clientX - slideAnchorX;
            srcTabEl.style.transform = `translateX(${Math.round(dx)}px)`;

            // Live-swap with left or right neighbor as the dragged block crosses their midpoint!
            const tabs = [...srcTabBar.querySelectorAll(':scope > .chi-pane-tab')];
            const myIdx = tabs.indexOf(srcTabEl);
            const myRect = srcTabEl.getBoundingClientRect();
            const myMid = myRect.left + myRect.width * 0.5;
            if (myIdx > 0) {
              const prevEl = tabs[myIdx - 1];
              const pr = prevEl.getBoundingClientRect();
              if (myMid < pr.left + pr.width * 0.5) {
                srcTabBar.insertBefore(srcTabEl, prevEl);
                const prevPid = prevEl.dataset.tabPid;
                const a = srcGrp.tabs.indexOf(panelId);
                const b = srcGrp.tabs.indexOf(prevPid);
                if (a !== -1 && b !== -1) {
                  srcGrp.tabs[a] = prevPid;
                  srcGrp.tabs[b] = panelId;
                }
                slideAnchorX = me.clientX;
                srcTabEl.style.transform = 'translateX(0px)';
                didInlineSwap = true;
              }
            }
            if (myIdx >= 0 && myIdx < tabs.length - 1) {
              const nextEl = tabs[myIdx + 1];
              const nr = nextEl.getBoundingClientRect();
              if (myMid > nr.left + nr.width * 0.5) {
                srcTabBar.insertBefore(nextEl, srcTabEl);
                const nextPid = nextEl.dataset.tabPid;
                const a = srcGrp.tabs.indexOf(panelId);
                const b = srcGrp.tabs.indexOf(nextPid);
                if (a !== -1 && b !== -1) {
                  srcGrp.tabs[a] = nextPid;
                  srcGrp.tabs[b] = panelId;
                }
                slideAnchorX = me.clientX;
                srcTabEl.style.transform = 'translateX(0px)';
                didInlineSwap = true;
              }
            }
            return;
          }
        }

        // Pulled outside own tabbar -> clean cross-pane docking!
        if (mode !== 'dock') {
          mode = 'dock';
          clearInlineLift();
        }
        dropTarget = computeDropTarget(me.clientX, me.clientY);
        renderPreview(dropTarget);
      };

      const onUp = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        document.body.classList.remove('chi-dock-dragging');
        clearInlineLift();
        dropOverlay.style.display = 'none';
        dropOverlay.innerHTML = '';
        if (!dragging) return;
        if (mode === 'inline-slide') {
          if (didInlineSwap && srcGrp) {
            srcGrp.active = panelId;
            layout.preset = 'custom';
            saveStoredLayout(layout);
            renderLayout();
          }
          return;
        }
        if (dropTarget) {
          movePanelToGroup(panelId, dropTarget.gid, dropTarget.zone, dropTarget.insertIdx);
        } else if (fromFloat) {
          saveStoredLayout(layout);
        }
      };

      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    };

    // ------------------------------------------------------------------------
    // Right-Click Panel Context Menu (Close, Float, Split, Stacked, Add Panel)
    // ------------------------------------------------------------------------
    const openPanelContextMenu = (ev, panelId, targetGid, fromFloat = false) => {
      ev.preventDefault();
      ev.stopPropagation();
      document.getElementById('chi-pane-ctx-menu')?.remove();
      const menu = document.createElement('div');
      menu.id = 'chi-pane-ctx-menu';
      menu.className = 'tl-ctx-menu';
      const def = panelId ? PANEL_DEFS[panelId] : null;
      const grp = targetGid ? findGroupById(layout.root, targetGid) : null;
      const canSplitOut = Boolean(panelId && grp && grp.tabs.length > 1);
      const canToggleStack = Boolean(grp && grp.tabs.length > 1);
      const addable = ALL_PANEL_IDS.filter((id) => id !== 'comp' && id !== 'timeline' && !(grp && grp.tabs.includes(id)));

      let html = '';
      if (def && def.closable) {
        html += `<button type="button" class="tl-ctx-item" data-act="close"><span style="display:inline-flex;align-items:center;gap:6px;"><i class="ph ph-x"></i>Close ${esc(def.title)}</span></button>`;
        if (fromFloat) {
          html += `<button type="button" class="tl-ctx-item" data-act="dock"><span style="display:inline-flex;align-items:center;gap:6px;"><i class="ph ph-arrows-in"></i>Dock Back</span></button>`;
        } else {
          html += `<button type="button" class="tl-ctx-item" data-act="float"><span style="display:inline-flex;align-items:center;gap:6px;"><i class="ph ph-browsers"></i>Float Window</span></button>`;
        }
      }
      if (canSplitOut) {
        html += `<div class="tl-ctx-sep"></div>`;
        html += `<button type="button" class="tl-ctx-item" data-act="split-left"><span style="display:inline-flex;align-items:center;gap:6px;"><i class="ph ph-columns"></i>Split Left</span></button>`;
        html += `<button type="button" class="tl-ctx-item" data-act="split-right"><span style="display:inline-flex;align-items:center;gap:6px;"><i class="ph ph-columns"></i>Split Right</span></button>`;
        html += `<button type="button" class="tl-ctx-item" data-act="split-bottom"><span style="display:inline-flex;align-items:center;gap:6px;"><i class="ph ph-rows"></i>Split Below</span></button>`;
      }
      if (canToggleStack) {
        html += `<div class="tl-ctx-sep"></div>`;
        const toStacked = grp.mode !== 'stacked';
        html += `<button type="button" class="tl-ctx-item" data-act="toggle-mode"><span style="display:inline-flex;align-items:center;gap:6px;"><i class="ph ${toStacked ? 'ph-rows' : 'ph-tabs'}"></i>${toStacked ? 'Stacked Panel Group' : 'Tabbed Panel Group'}</span></button>`;
      }
      if (grp && addable.length) {
        html += `<div class="tl-ctx-sep"></div><div class="tl-ctx-label">Add Panel</div>`;
        html += addable.map((id) => {
          const d = PANEL_DEFS[id];
          const inWs = isPanelInWorkspace(id);
          return `<button type="button" class="tl-ctx-item" data-add-pid="${id}">
            <span style="display:inline-flex;align-items:center;gap:6px;"><i class="ph ${d.icon}"></i>${esc(d.title)}</span>
            ${inWs ? '<span class="tl-ctx-hint">●</span>' : ''}
          </button>`;
        }).join('');
      }
      html += `<div class="tl-ctx-sep"></div><button type="button" class="tl-ctx-item" data-act="reset"><span style="display:inline-flex;align-items:center;gap:6px;"><i class="ph ph-arrow-counter-clockwise"></i>Reset Workspace</span></button>`;

      menu.innerHTML = html;
      document.body.appendChild(menu);
      const zoom = parseFloat(document.documentElement.style.zoom) || 1;
      const vw = window.innerWidth / zoom;
      const vh = window.innerHeight / zoom;
      const mr = menu.getBoundingClientRect();
      menu.style.left = `${clamp(Math.round(ev.clientX / zoom), 6, Math.max(6, vw - mr.width - 8))}px`;
      menu.style.top = `${clamp(Math.round(ev.clientY / zoom), 6, Math.max(6, vh - mr.height - 8))}px`;

      menu.querySelector('[data-act="close"]')?.addEventListener('click', () => { menu.remove(); closePanel(panelId); });
      menu.querySelector('[data-act="float"]')?.addEventListener('click', () => { menu.remove(); floatPanel(panelId); });
      menu.querySelector('[data-act="dock"]')?.addEventListener('click', () => { menu.remove(); dockFloatingPanel(panelId); });
      menu.querySelector('[data-act="split-left"]')?.addEventListener('click', () => { menu.remove(); movePanelToGroup(panelId, targetGid, 'left'); });
      menu.querySelector('[data-act="split-right"]')?.addEventListener('click', () => { menu.remove(); movePanelToGroup(panelId, targetGid, 'right'); });
      menu.querySelector('[data-act="split-bottom"]')?.addEventListener('click', () => { menu.remove(); movePanelToGroup(panelId, targetGid, 'bottom'); });
      menu.querySelector('[data-act="toggle-mode"]')?.addEventListener('click', () => {
        menu.remove();
        if (!grp) return;
        grp.mode = grp.mode === 'stacked' ? 'tabs' : 'stacked';
        if (grp.mode === 'stacked') grp.openStacked = [...grp.tabs];
        saveStoredLayout(layout);
        renderLayout();
      });
      menu.querySelector('[data-act="reset"]')?.addEventListener('click', () => { menu.remove(); tl.resetWorkspaceLayout(); });
      menu.querySelectorAll('[data-add-pid]').forEach((b) => {
        b.onclick = () => { menu.remove(); movePanelToGroup(b.dataset.addPid, targetGid, 'center'); };
      });
      const onOut = (e2) => { if (!menu.contains(e2.target)) { menu.remove(); window.removeEventListener('mousedown', onOut, true); } };
      setTimeout(() => window.addEventListener('mousedown', onOut, true), 0);
    };

    const buildNodeDom = (node) => {
      if (node.type === 'split') {
        const wrap = document.createElement('div');
        wrap.className = `chi-split-node dir-${node.dir}`;
        const domA = buildNodeDom(node.a);
        const domB = buildNodeDom(node.b);
        domA.style.flex = `${node.ratio} 1 0px`;
        domB.style.flex = `${1 - node.ratio} 1 0px`;

        const bar = document.createElement('div');
        bar.className = `chi-split-bar dir-${node.dir}`;
        bar.title = node.dir === 'row' ? 'Drag to resize columns' : 'Drag to resize rows';
        bar.onmousedown = (e) => {
          e.preventDefault();
          e.stopPropagation();
          bar.classList.add('dragging');
          const r = wrap.getBoundingClientRect();
          const total = node.dir === 'row' ? r.width : r.height;
          const startPos = node.dir === 'row' ? e.clientX : e.clientY;
          const startRatio = node.ratio;
          const onMove = (me) => {
            const cur = node.dir === 'row' ? me.clientX : me.clientY;
            const nextR = clamp(startRatio + (cur - startPos) / Math.max(100, total), 0.10, 0.90);
            node.ratio = +nextR.toFixed(4);
            domA.style.flex = `${node.ratio} 1 0px`;
            domB.style.flex = `${1 - node.ratio} 1 0px`;
            scheduleGeometrySync();
          };
          const onUp = () => {
            bar.classList.remove('dragging');
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
            saveStoredLayout(layout);
            scheduleGeometrySync();
          };
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
        };

        wrap.append(domA, bar, domB);
        return wrap;
      }

      // Group Node (Tabbed OR Stacked Panel Group!)
      const pane = document.createElement('div');
      pane.className = `chi-dock-pane mode-${node.mode}`;
      pane.dataset.gid = node.id;

      const isSingleChromeLess = node.mode === 'tabs' && node.tabs.length === 1 && (node.tabs[0] === 'comp' || node.tabs[0] === 'timeline');

      if (node.mode === 'stacked') {
        // AE Stacked Panel Group: Click header to toggle, Alt+Click to Solo, Right-Click for options!
        const stackBody = document.createElement('div');
        stackBody.className = 'chi-stack-list';
        for (const pid of node.tabs) {
          const def = PANEL_DEFS[pid];
          if (!def) continue;
          const isOpen = (node.openStacked || []).includes(pid);
          const item = document.createElement('div');
          item.className = `chi-stack-item ${isOpen ? 'open' : 'collapsed'}`;

          const hdr = document.createElement('div');
          hdr.className = 'chi-stack-hdr';
          hdr.title = 'Click to expand/collapse · Alt+Click to Solo · Drag to dock · Right-click for options';
          hdr.innerHTML = `
            <i class="ph ${isOpen ? 'ph-caret-down' : 'ph-caret-right'}" style="font-size:10px; opacity:0.7;"></i>
            <span class="chi-stack-title">${esc(def.title)}</span>
          `;
          hdr.onmousedown = (e) => startPanelDrag(e, pid, false);
          hdr.oncontextmenu = (e) => openPanelContextMenu(e, pid, node.id, false);
          hdr.onclick = (e) => {
            if (e.altKey) {
              node.openStacked = [pid];
              node.active = pid;
            } else {
              if (node.openStacked.includes(pid)) {
                if (node.openStacked.length > 1) node.openStacked = node.openStacked.filter((x) => x !== pid);
              } else {
                node.openStacked.push(pid);
                node.active = pid;
              }
            }
            saveStoredLayout(layout);
            renderLayout();
          };

          item.appendChild(hdr);
          if (isOpen) {
            const slot = document.createElement('div');
            slot.className = 'chi-pane-slot';
            const el = panelEls[pid];
            if (def.native) prepNativePanel(el);
            slot.appendChild(el);
            item.appendChild(slot);
          }
          stackBody.appendChild(item);
        }
        pane.appendChild(stackBody);
        return pane;
      }

      // Clean Minimal Tabbed Panel Group — Drag to rearrange, Right-Click to close/float/stack/add!
      if (!isSingleChromeLess) {
        const tabBar = document.createElement('div');
        tabBar.className = 'chi-pane-tabbar';
        tabBar.oncontextmenu = (e) => {
          if (!e.target.closest('.chi-pane-tab')) openPanelContextMenu(e, node.active, node.id, false);
        };
        for (const pid of node.tabs) {
          const def = PANEL_DEFS[pid];
          if (!def) continue;
          const tab = document.createElement('div');
          tab.className = `chi-pane-tab ${node.active === pid ? 'active' : ''}`;
          tab.dataset.tabPid = pid;
          tab.title = 'Drag to rearrange · Right-click for options';
          tab.innerHTML = `<span>${esc(def.title)}</span>`;
          tab.onmousedown = (e) => startPanelDrag(e, pid, false);
          tab.oncontextmenu = (e) => openPanelContextMenu(e, pid, node.id, false);
          tab.onclick = () => {
            if (node.active !== pid) {
              node.active = pid;
              saveStoredLayout(layout);
              renderLayout();
            }
          };
          tabBar.appendChild(tab);
        }
        pane.appendChild(tabBar);
      }

      const body = document.createElement('div');
      body.className = 'chi-pane-slot';
      const activePid = node.active;
      const el = panelEls[activePid];
      if (el) {
        if (PANEL_DEFS[activePid]?.native) prepNativePanel(el);
        body.appendChild(el);
      }
      pane.appendChild(body);

      // Timeline toolbar acts as drag handle even when chromeless
      if (activePid === 'timeline') {
        const tb = dock.querySelector('.tl-toolbar');
        if (tb && !tb._chiSplitDragBound) {
          tb._chiSplitDragBound = true;
          tb.classList.add('chi-dock-handle');
          tb.addEventListener('mousedown', (e) => startPanelDrag(e, 'timeline', false));
        }
      }

      return pane;
    };

    const renderFloatingWindows = () => {
      floatLayer.innerHTML = '';
      for (const f of (layout.floating || [])) {
        const def = PANEL_DEFS[f.panelId];
        if (!def) continue;
        const win = document.createElement('div');
        win.className = 'chi-float-win';
        win.dataset.floatPanel = f.panelId;
        win.style.left = `${clamp(f.left, 12, Math.max(24, window.innerWidth - 220))}px`;
        win.style.top = `${clamp(f.top, 36, Math.max(48, window.innerHeight - 160))}px`;
        win.style.width = `${clamp(f.width, 220, Math.max(300, window.innerWidth - 40))}px`;
        win.style.height = `${clamp(f.height, 200, Math.max(260, window.innerHeight - 60))}px`;
        win.style.zIndex = String(++_floatZ);
        win.onmousedown = () => bringFloatFront(f.panelId);

        const hdr = document.createElement('div');
        hdr.className = 'chi-float-hdr';
        hdr.title = 'Drag to move · Hold Shift or drag to screen edge to Dock · Right-click for options';
        hdr.innerHTML = `<span>${esc(def.title)}</span>`;
        hdr.onmousedown = (e) => startPanelDrag(e, f.panelId, true);
        hdr.oncontextmenu = (e) => openPanelContextMenu(e, f.panelId, null, true);

        const slot = document.createElement('div');
        slot.className = 'chi-pane-slot';
        const el = panelEls[f.panelId];
        if (def.native) prepNativePanel(el);
        slot.appendChild(el);

        const grip = document.createElement('div');
        grip.className = 'chi-float-resize-grip';
        grip.onmousedown = (e) => {
          e.preventDefault();
          e.stopPropagation();
          const sx = e.clientX, sy = e.clientY;
          const r = win.getBoundingClientRect();
          const onMove = (me) => {
            f.width = clamp(Math.round(r.width + (me.clientX - sx)), 220, Math.max(320, window.innerWidth - 40));
            f.height = clamp(Math.round(r.height + (me.clientY - sy)), 200, Math.max(260, window.innerHeight - 60));
            win.style.width = `${f.width}px`;
            win.style.height = `${f.height}px`;
          };
          const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
            saveStoredLayout(layout);
          };
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
        };

        win.append(hdr, slot, grip);
        floatLayer.appendChild(win);
      }
    };

    let maximizedPanelId = null;
    let lastFocusedPanelId = 'comp';
    const trackPanelFromEl = (target) => {
      if (!target || typeof target.closest !== 'function') return null;
      const tab = target.closest('.chi-pane-tab[data-tab-pid]');
      if (tab?.dataset?.tabPid) return tab.dataset.tabPid;
      const stack = target.closest('.chi-stack-item');
      const slot = stack?.querySelector('.chi-subpanel[data-panel-id]');
      if (slot?.dataset?.panelId) return slot.dataset.panelId;
      const fw = target.closest('.chi-float-win[data-float-panel]');
      if (fw?.dataset?.floatPanel) return fw.dataset.floatPanel;
      const pane = target.closest('.chi-dock-pane[data-gid]');
      if (pane?.dataset?.gid) {
        const g = findGroupById(layout.root, pane.dataset.gid);
        if (g?.active) return g.active;
      }
      return null;
    };
    ws.addEventListener('pointerover', (e) => {
      const pid = trackPanelFromEl(e.target);
      if (pid && PANEL_DEFS[pid]) lastFocusedPanelId = pid;
    }, { passive: true });
    ws.addEventListener('mousedown', (e) => {
      const pid = trackPanelFromEl(e.target);
      if (pid && PANEL_DEFS[pid]) lastFocusedPanelId = pid;
    }, { passive: true });

    const toggleMaximizePanel = (pid = null) => {
      const target = pid || lastFocusedPanelId || 'comp';
      if (maximizedPanelId) {
        maximizedPanelId = null;
        renderLayout();
        tl.resizeCompCanvas?.(false);
        tl.requestCompRender?.();
        tl.showToast?.('Restored workspace', 1100);
        return false;
      }
      if (!PANEL_DEFS[target] || !isPanelInWorkspace(target)) return false;
      maximizedPanelId = target;
      renderLayout();
      tl.resizeCompCanvas?.(false);
      tl.requestCompRender?.();
      tl.showToast?.(`Maximized ${PANEL_DEFS[target].title} (Alt+M)`, 1200);
      return true;
    };
    tl.toggleMaximizeActivePanel = toggleMaximizePanel;
    window.addEventListener('keydown', (e) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.code !== 'KeyM' && (e.key || '').toLowerCase() !== 'm') return;
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) return;
      if (!tl.isOpen || document.querySelector('.tl-modal-backdrop')) return;
      e.preventDefault();
      e.stopPropagation();
      toggleMaximizePanel();
    }, true);

    const renderLayout = () => {
      // Park all panel elements safely before rebuilding split DOM so no event listeners/children are destroyed!
      for (const pid of ALL_PANEL_IDS) {
        parkEl.appendChild(panelEls[pid]);
      }
      splitRoot.innerHTML = '';
      if (maximizedPanelId && PANEL_DEFS[maximizedPanelId] && isPanelInWorkspace(maximizedPanelId)) {
        splitRoot.appendChild(buildNodeDom({
          type: 'group',
          id: '__maximized__',
          mode: 'tabs',
          tabs: [maximizedPanelId],
          active: maximizedPanelId,
          openStacked: [maximizedPanelId],
        }));
        floatLayer.innerHTML = '';
      } else {
        maximizedPanelId = null;
        splitRoot.appendChild(buildNodeDom(layout.root));
        renderFloatingWindows();
      }
      syncTopbarButtons();
      refreshSubPanels();
      if (isPanelVisible('inspector')) tl.renderFxDrawer?.();
      scheduleGeometrySync();
    };

    // ------------------------------------------------------------------------
    // Workspaces & Panels Quick Popover (Topbar + View Menu)
    // ------------------------------------------------------------------------
    const openWorkspacePopover = (anchorBtn, opts = {}) => {
      document.getElementById('chi-ws-popover')?.remove();
      const customList = loadCustomWorkspaces();
      const renamingId = opts.renamingId || null;
      const savingNew = Boolean(opts.savingNew);
      const pop = document.createElement('div');
      pop.id = 'chi-ws-popover';
      pop.className = 'chi-ws-popover';
      pop.innerHTML = `
        <div class="chi-ws-pop-sec">Workspaces</div>
        <div class="chi-ws-pop-list">
          ${Object.values(WORKSPACE_PRESETS).map((p) => `
            <button type="button" class="chi-ws-pop-row ${layout.preset === p.id ? 'active' : ''}" data-ws-preset="${p.id}">
              <span>${esc(p.label)}</span>
              ${layout.preset === p.id ? '<i class="ph ph-check"></i>' : ''}
            </button>
          `).join('')}
          ${customList.map((cw) => {
            if (renamingId === cw.id) {
              return `
                <div class="chi-ws-pop-row active" data-ws-renaming="${esc(cw.id)}">
                  <input type="text" class="chi-ws-inline-inp" id="chi-ws-rename-inp" value="${esc(cw.label)}" maxlength="40">
                  <div class="chi-ws-row-acts">
                    <button type="button" class="chi-ws-act-btn" id="chi-ws-rename-ok" title="Save Name"><i class="ph ph-check"></i></button>
                    <button type="button" class="chi-ws-act-btn" id="chi-ws-rename-cancel" title="Cancel"><i class="ph ph-x"></i></button>
                  </div>
                </div>
              `;
            }
            return `
              <div class="chi-ws-pop-row ${layout.preset === cw.id ? 'active' : ''}" data-ws-custom="${esc(cw.id)}">
                <span style="flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${esc(cw.label)}</span>
                <div class="chi-ws-row-acts">
                  <button type="button" class="chi-ws-act-btn" data-ren-cw="${esc(cw.id)}" title="Rename Workspace"><i class="ph ph-pencil-simple"></i></button>
                  <button type="button" class="chi-ws-act-btn danger" data-del-cw="${esc(cw.id)}" title="Delete Custom Workspace"><i class="ph ph-x"></i></button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
        <div class="chi-ws-pop-sep"></div>
        <div class="chi-ws-pop-sec">Windows / Panels</div>
        <div class="chi-ws-pop-list">
          ${ALL_PANEL_IDS.filter((id) => id !== 'comp' && id !== 'timeline').map((id) => {
            const def = PANEL_DEFS[id];
            const active = isPanelInWorkspace(id);
            return `
              <button type="button" class="chi-ws-pop-row ${active ? 'active' : ''}" data-ws-panel="${id}">
                <span style="display:inline-flex; align-items:center; gap:6px;"><i class="ph ${def.icon}"></i>${esc(def.title)}</span>
                ${active ? '<i class="ph ph-check"></i>' : ''}
              </button>
            `;
          }).join('')}
        </div>
        <div class="chi-ws-pop-sep"></div>
        <div class="chi-ws-pop-foot">
          ${savingNew ? `
            <div class="chi-ws-save-inline">
              <input type="text" class="chi-ws-inline-inp" id="chi-ws-save-inp" value="Custom ${customList.length + 1}" placeholder="Workspace name" maxlength="40">
              <button type="button" id="chi-ws-save-ok" class="tl-btn primary" style="height:22px; font-size:10px; padding:0 8px;">Save</button>
            </div>
          ` : `
            <button type="button" id="chi-ws-save-btn" class="tl-btn" style="flex:1; height:22px; font-size:10px;">Save Layout</button>
            <button type="button" id="chi-ws-reset-btn" class="tl-btn" style="flex:1; height:22px; font-size:10px;">Reset</button>
          `}
        </div>
      `;
      document.body.appendChild(pop);
      const r = anchorBtn.getBoundingClientRect();
      const pr = pop.getBoundingClientRect();
      pop.style.left = `${clamp(Math.round(r.right - pr.width), 8, window.innerWidth - pr.width - 8)}px`;
      pop.style.top = `${clamp(Math.round(r.bottom + 4), 8, window.innerHeight - pr.height - 8)}px`;

      pop.querySelectorAll('[data-ws-preset]').forEach((b) => {
        b.onclick = () => { pop.remove(); tl.applyWorkspacePreset(b.dataset.wsPreset); };
      });
      pop.querySelectorAll('[data-ws-custom]').forEach((row) => {
        row.onclick = (e) => {
          if (e.target.closest('[data-del-cw], [data-ren-cw]')) return;
          pop.remove();
          tl.applyWorkspacePreset(row.dataset.wsCustom);
        };
      });
      pop.querySelectorAll('[data-ren-cw]').forEach((b) => {
        b.onclick = (e) => {
          e.stopPropagation();
          openWorkspacePopover(anchorBtn, { renamingId: b.dataset.renCw });
        };
      });
      pop.querySelectorAll('[data-del-cw]').forEach((b) => {
        b.onclick = (e) => {
          e.stopPropagation();
          tl.deleteCustomWorkspace(b.dataset.delCw);
          openWorkspacePopover(anchorBtn);
        };
      });
      if (renamingId) {
        const inp = pop.querySelector('#chi-ws-rename-inp');
        const commitRen = (ok) => {
          if (ok && inp) tl.renameCustomWorkspace(renamingId, inp.value);
          openWorkspacePopover(anchorBtn);
        };
        pop.querySelector('#chi-ws-rename-ok')?.addEventListener('click', (e) => { e.stopPropagation(); commitRen(true); });
        pop.querySelector('#chi-ws-rename-cancel')?.addEventListener('click', (e) => { e.stopPropagation(); commitRen(false); });
        if (inp) {
          inp.focus();
          inp.select();
          inp.onkeydown = (ke) => {
            ke.stopPropagation();
            if (ke.key === 'Enter') { ke.preventDefault(); commitRen(true); }
            else if (ke.key === 'Escape') { ke.preventDefault(); commitRen(false); }
          };
        }
      }
      if (savingNew) {
        const sinp = pop.querySelector('#chi-ws-save-inp');
        const commitSave = () => {
          const nm = sinp?.value?.trim() || '';
          tl.saveCustomWorkspace(nm || null);
          openWorkspacePopover(anchorBtn);
        };
        pop.querySelector('#chi-ws-save-ok')?.addEventListener('click', (e) => { e.stopPropagation(); commitSave(); });
        if (sinp) {
          sinp.focus();
          sinp.select();
          sinp.onkeydown = (ke) => {
            ke.stopPropagation();
            if (ke.key === 'Enter') { ke.preventDefault(); commitSave(); }
            else if (ke.key === 'Escape') { ke.preventDefault(); openWorkspacePopover(anchorBtn); }
          };
        }
      }
      pop.querySelectorAll('[data-ws-panel]').forEach((b) => {
        b.onclick = () => {
          togglePanel(b.dataset.wsPanel);
          openWorkspacePopover(anchorBtn);
        };
      });
      pop.querySelector('#chi-ws-save-btn')?.addEventListener('click', () => {
        openWorkspacePopover(anchorBtn, { savingNew: true });
      });
      pop.querySelector('#chi-ws-reset-btn')?.addEventListener('click', () => {
        pop.remove();
        tl.resetWorkspaceLayout();
      });
      const onOut = (ev) => {
        if (!pop.contains(ev.target) && ev.target !== anchorBtn && !anchorBtn.contains(ev.target)) {
          pop.remove();
          window.removeEventListener('mousedown', onOut, true);
        }
      };
      setTimeout(() => window.addEventListener('mousedown', onOut, true), 0);
    };

    // ------------------------------------------------------------------------
    // Hook Native TimelineStudio Methods so Existing Buttons/Shortcuts Sync 100%!
    // ------------------------------------------------------------------------
    const origToggleFxDrawer = tl.toggleFxDrawer.bind(tl);
    tl.toggleFxDrawer = function (forceOpen, tab = null) {
      const wantOpen = typeof forceOpen === 'boolean' ? forceOpen : !isPanelInWorkspace('inspector');
      if (wantOpen) {
        if (tab === 'browse') {
          openPanel('effects_presets', 'right');
          refreshSubPanels();
          return;
        }
        if (tab === 'graph') {
          openPanel('graph', 'right');
          refreshSubPanels();
          return;
        }
        if (tab === 'controls') {
          // Open / focus Effect Controls cleanly (into Props' group if not already open elsewhere!)
          if (isPanelVisible('effect_controls')) {
            refreshSubPanels();
            return;
          }
          const inspGrp = findGroupContainingPanel(layout.root, 'inspector');
          openPanel('effect_controls', 'right', inspGrp?.id || null);
          refreshSubPanels();
          return;
        }
        // Native Props panel ALWAYS shows Layer Properties ('props' tab), NEVER the effects browse catalog!
        openPanel('inspector', 'right');
        origToggleFxDrawer(true, 'props');
        prepNativePanel(drawer);
      } else {
        origToggleFxDrawer(false, 'props');
        closePanel('inspector');
      }
      refreshSubPanels();
    };

    const origRenderFxDrawer = tl.renderFxDrawer.bind(tl);
    tl.renderFxDrawer = function (...args) {
      // Always keep native Props panel locked on 'props' (Layer Properties + Footage Effects list!)
      tl.fxDrawerTab = 'props';
      origRenderFxDrawer(...args);
      refreshSubPanels();
    };

    const origSelectSingle = tl.selectSingleClip.bind(tl);
    tl.selectSingleClip = function (...args) {
      origSelectSingle(...args);
      refreshSubPanels();
    };

    // Re-wire Project Bin topbar button cleanly to toggle `project` in the split tree
    const binBtn = document.getElementById('tl-btn-bin');
    if (binBtn) {
      binBtn.onclick = (e) => { e.currentTarget.blur(); togglePanel('project'); };
    }

    // Public Workspace API (used by View -> Workspaces & View -> Panels!)
    tl.getWorkspacePresets = () => [
      ...Object.values(WORKSPACE_PRESETS).map((p) => ({ id: p.id, label: p.label, custom: false })),
      ...loadCustomWorkspaces().map((c) => ({ id: c.id, label: c.label, custom: true })),
    ];
    tl.getDockablePanels = () => ALL_PANEL_IDS.filter((id) => id !== 'comp' && id !== 'timeline').map((id) => ({
      ...PANEL_DEFS[id],
      open: isPanelInWorkspace(id),
    }));
    tl.toggleWorkspacePanel = (pid) => togglePanel(pid);
    tl.openWorkspacePanel = (pid, zone = 'right') => openPanel(pid, zone);
    tl.floatWorkspacePanel = (pid) => floatPanel(pid);
    tl.moveWorkspacePanel = (pid, targetGid, zone, insertIdx) => movePanelToGroup(pid, targetGid, zone, insertIdx);

    tl.applyWorkspacePreset = function (presetId) {
      if (WORKSPACE_PRESETS[presetId]) {
        layout = WORKSPACE_PRESETS[presetId].build();
      } else {
        const custom = loadCustomWorkspaces().find((x) => x.id === presetId);
        if (!custom) return;
        layout = { preset: custom.id, root: sanitizeTree(deepClone(custom.root)) || WORKSPACE_PRESETS.default.build().root, floating: deepClone(custom.floating || []) };
      }
      tl.workspaceLayout = layout;
      saveStoredLayout(layout);
      renderLayout();
      const lbl = WORKSPACE_PRESETS[presetId]?.label || loadCustomWorkspaces().find((x) => x.id === presetId)?.label || presetId;
      this.showToast(`Workspace: ${lbl}`, 1400);
    };

    tl.saveCustomWorkspace = function (nameOverride = null) {
      const list = loadCustomWorkspaces();
      const name = (nameOverride || `Custom ${list.length + 1}`).trim();
      const id = `custom_${Date.now().toString(36)}`;
      list.push({ id, label: name, root: deepClone(layout.root), floating: deepClone(layout.floating || []) });
      saveCustomWorkspaces(list);
      layout.preset = id;
      saveStoredLayout(layout);
      this.showToast(`Saved workspace "${name}"`, 1500);
      return id;
    };

    tl.renameCustomWorkspace = function (workspaceId, newName) {
      const trimmed = String(newName || '').trim();
      if (!trimmed) return false;
      const list = loadCustomWorkspaces();
      const rec = list.find((x) => x.id === workspaceId);
      if (!rec) return false;
      rec.label = trimmed;
      saveCustomWorkspaces(list);
      this.showToast(`Renamed workspace to "${trimmed}"`, 1400);
      return true;
    };

    tl.deleteCustomWorkspace = function (workspaceId) {
      const list = loadCustomWorkspaces();
      const next = list.filter((x) => x.id !== workspaceId);
      if (next.length === list.length) return false;
      saveCustomWorkspaces(next);
      if (layout.preset === workspaceId) {
        layout.preset = 'custom';
        saveStoredLayout(layout);
      }
      this.showToast('Deleted custom workspace', 1300);
      return true;
    };

    tl.openRenameWorkspaceModal = function (workspaceId) {
      const list = loadCustomWorkspaces();
      const rec = list.find((x) => x.id === workspaceId);
      if (!rec) return;
      document.getElementById('chi-ren-ws-bg')?.remove();
      const bg = document.createElement('div');
      bg.id = 'chi-ren-ws-bg';
      bg.className = 'tl-modal-backdrop';
      bg.innerHTML = `
        <div class="tl-modal" style="width:320px;">
          <div class="tl-modal-header">
            <span>Rename Workspace</span>
            <button type="button" id="chi-rws-x" class="tl-btn icon"><i class="ph ph-x"></i></button>
          </div>
          <div class="tl-modal-body" style="padding:14px;">
            <input id="chi-rws-inp" class="tl-input" type="text" value="${esc(rec.label)}" maxlength="40" style="width:100%;">
          </div>
          <div class="tl-modal-footer">
            <button type="button" id="chi-rws-cancel" class="tl-btn">Cancel</button>
            <button type="button" id="chi-rws-ok" class="tl-btn primary">Rename</button>
          </div>
        </div>
      `;
      document.body.appendChild(bg);
      const inp = bg.querySelector('#chi-rws-inp');
      const close = () => bg.remove();
      const commit = () => {
        if (inp && inp.value.trim()) this.renameCustomWorkspace(workspaceId, inp.value.trim());
        close();
      };
      bg.onclick = (e) => { if (e.target === bg) close(); };
      bg.querySelector('#chi-rws-x').onclick = close;
      bg.querySelector('#chi-rws-cancel').onclick = close;
      bg.querySelector('#chi-rws-ok').onclick = commit;
      if (inp) {
        inp.focus();
        inp.select();
        inp.onkeydown = (ke) => {
          ke.stopPropagation();
          if (ke.key === 'Enter') { ke.preventDefault(); commit(); }
          else if (ke.key === 'Escape') { ke.preventDefault(); close(); }
        };
      }
    };

    // Enhance View -> Workspaces submenu so custom workspaces have inline Rename & Delete buttons!
    if (typeof tl.openContextSubmenu === 'function' && !tl._chiWsSubmenuWrapped) {
      tl._chiWsSubmenuWrapped = true;
      const origOpenSub = tl.openContextSubmenu.bind(tl);
      tl.openContextSubmenu = function (parentBtn, subItems, ...rest) {
        origOpenSub(parentBtn, subItems, ...rest);
        const level = typeof rest[0] === 'number' ? rest[0] : 0;
        const subEl = (Array.isArray(this._ctxSubmenus) ? this._ctxSubmenus[level] : null) || this._ctxSubmenuEl;
        if (!subEl) return;
        const parentLbl = (parentBtn?.textContent || '').trim();
        if (!parentLbl.startsWith('Workspaces')) return;
        const customList = loadCustomWorkspaces();
        if (customList.length === 0) return;
        const rows = [...subEl.querySelectorAll('.tl-ctx-item')];
        for (const cw of customList) {
          const match = rows.find((b) => {
            const txt = (b.textContent || '').replace(/^[\s✓]+/, '').trim();
            return txt === cw.label;
          });
          if (!match || match.querySelector('.chi-ctx-sub-acts')) continue;
          const acts = document.createElement('span');
          acts.className = 'chi-ctx-sub-acts';
          acts.innerHTML = `
            <button type="button" class="chi-ws-act-btn" title="Rename Workspace"><i class="ph ph-pencil-simple"></i></button>
            <button type="button" class="chi-ws-act-btn danger" title="Delete Workspace"><i class="ph ph-x"></i></button>
          `;
          const [renBtn, delBtn] = acts.querySelectorAll('button');
          renBtn.onclick = (ev) => {
            ev.stopPropagation();
            this.closeContextMenu?.();
            this.openRenameWorkspaceModal(cw.id);
          };
          delBtn.onclick = (ev) => {
            ev.stopPropagation();
            this.closeContextMenu?.();
            this.deleteCustomWorkspace(cw.id);
          };
          match.appendChild(acts);
        }
      };
    }

    tl.resetWorkspaceLayout = function () {
      layout = WORKSPACE_PRESETS.default.build();
      tl.workspaceLayout = layout;
      saveStoredLayout(layout);
      renderLayout();
      this.showToast('Workspace reset to Default', 1400);
    };

    // Observe window & split-root resizes cleanly
    window.addEventListener('resize', scheduleGeometrySync);

    // Initial render!
    renderLayout();
  }

  function boot() {
    if (window.__chi || window.__grainrad_timeline) {
      installWorkspaceDock();
    } else {
      const iv = setInterval(() => {
        if (window.__chi || window.__grainrad_timeline) {
          clearInterval(iv);
          installWorkspaceDock();
        }
      }, 60);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
