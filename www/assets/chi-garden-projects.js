/* ============================================================================
   chi-garden-projects.js
   1. Multi-Project Tabs (Open & switch between multiple .chi projects at once!)
   2. Footage Garden (Save & 1-click import reusable .chi Comps & FX Presets on disk!)
   ============================================================================ */
(function () {
  'use strict';

  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  let _pidSeq = 1;
  const newProjId = () => `proj_${Date.now().toString(36)}_${(_pidSeq++).toString(36)}`;

  function installGardenAndProjects() {
    const tl = window.__chi || window.__grainrad_timeline;
    if (!tl || tl.__chiGardenProjectsInstalled) return;
    tl.__chiGardenProjectsInstalled = true;

    // ========================================================================
    // 1. MULTI-PROJECT TABS ENGINE
    // ========================================================================
    const makeEmptySnapshot = () => JSON.stringify({
      format: 'chi-project-v1',
      app: 'chi',
      comp: { name: 'Comp 1', preset: 'original', width: 1920, height: 1080, fps: 30, duration: 20, bgColor: '#000000', workIn: 0, workOut: 20, loopWorkArea: false },
      mediaBin: [],
      tracks: [],
      clips: [],
      markers: [],
      preComps: [],
    });

    const isCurrentProjectBlank = () => {
      return !tl.projectPath && !tl.customProjectName && !tl.isDirty && (tl.clips?.length || 0) === 0 && (tl.mediaBin?.length || 0) === 0;
    };

    const labelForRec = (rec) => {
      if (rec.customName) return rec.customName.endsWith('.chi') ? rec.customName : `${rec.customName}.chi`;
      if (rec.path) return String(rec.path).split(/[\\/]/).pop() || 'Untitled.chi';
      return 'Untitled.chi';
    };

    const initialId = newProjId();
    tl.openProjects = [{
      id: initialId,
      path: tl.projectPath || null,
      customName: tl.customProjectName || null,
      dirty: !!tl.isDirty,
      json: null,
    }];
    tl.activeProjectId = initialId;

    const getActiveRec = () => tl.openProjects.find((p) => p.id === tl.activeProjectId) || tl.openProjects[0];

    const syncActiveRecMeta = () => {
      const rec = getActiveRec();
      if (!rec) return;
      rec.path = tl.projectPath || null;
      rec.customName = tl.customProjectName || null;
      rec.dirty = !!tl.isDirty;
    };

    const ensureCompactProjTabsCss = () => {
      if (document.getElementById('chi-proj-tabs-compact-css')) return;
      const st = document.createElement('style');
      st.id = 'chi-proj-tabs-compact-css';
      st.textContent = `
        .chi-proj-tabs {
          display: inline-flex !important;
          align-items: center !important;
          gap: 2px !important;
          height: 22px !important;
          padding: 0 4px 0 7px !important;
          margin-left: 4px !important;
          border-left: 1px solid var(--tl-border) !important;
          max-width: 360px !important;
          overflow-x: auto !important;
          overflow-y: hidden !important;
          scrollbar-width: none !important;
          flex-shrink: 1 !important;
          min-width: 0 !important;
        }
        .chi-proj-tabs::-webkit-scrollbar { display: none !important; }
        .chi-proj-tab {
          display: inline-flex !important;
          align-items: center !important;
          gap: 4px !important;
          height: 20px !important;
          padding: 0 7px !important;
          border-radius: 3px !important;
          background: transparent !important;
          border: 1px solid var(--tl-border) !important;
          color: var(--tl-text-dim) !important;
          font-family: 'Geist', sans-serif !important;
          font-size: 10px !important;
          font-weight: 500 !important;
          line-height: 1 !important;
          cursor: pointer !important;
          white-space: nowrap !important;
          flex-shrink: 0 !important;
          user-select: none !important;
          transition: background 0.1s, color 0.1s, border-color 0.1s !important;
        }
        .chi-proj-tab:hover {
          background: var(--tl-hover) !important;
          color: var(--tl-text-bright) !important;
          border-color: var(--tl-border-hi, var(--tl-border)) !important;
        }
        .chi-proj-tab.active {
          background: rgba(var(--chi-accent-rgb), 0.14) !important;
          border-color: var(--chi-accent) !important;
          color: var(--tl-text-bright) !important;
          font-weight: 600 !important;
        }
        body[data-chi-theme="white"] .chi-proj-tab {
          background: #f1f4f9 !important;
          border-color: #d6dde8 !important;
          color: #5b6472 !important;
        }
        body[data-chi-theme="white"] .chi-proj-tab:hover {
          background: #e8edf5 !important;
          color: #16181d !important;
        }
        body[data-chi-theme="white"] .chi-proj-tab.active {
          background: #ffffff !important;
          border-color: var(--chi-accent) !important;
          color: var(--chi-accent) !important;
        }
        .chi-proj-tab-name {
          max-width: 104px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .chi-proj-dot {
          width: 4.5px !important;
          height: 4.5px !important;
          border-radius: 50% !important;
          background: var(--chi-accent) !important;
          flex-shrink: 0 !important;
        }
        .chi-proj-tab-x {
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          width: 14px !important;
          height: 14px !important;
          margin-left: 1px !important;
          padding: 0 !important;
          border: none !important;
          border-radius: 2.5px !important;
          background: transparent !important;
          color: inherit !important;
          opacity: 0.55 !important;
          cursor: pointer !important;
          font-size: 9.5px !important;
          line-height: 1 !important;
        }
        .chi-proj-tab-x:hover {
          opacity: 1 !important;
          background: rgba(229, 72, 77, 0.16) !important;
          color: #e5484d !important;
        }
        .chi-proj-add {
          width: 20px !important;
          height: 20px !important;
          border: 1px solid transparent !important;
          border-radius: 3px !important;
          background: transparent !important;
          color: var(--tl-text-dim) !important;
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          font-size: 10.5px !important;
          cursor: pointer !important;
          flex-shrink: 0 !important;
        }
        .chi-proj-add:hover {
          background: var(--tl-hover) !important;
          border-color: var(--tl-border) !important;
          color: var(--tl-text-bright) !important;
        }
      `;
      document.head.appendChild(st);
    };

    const renderProjectTabs = () => {
      ensureCompactProjTabsCss();
      syncActiveRecMeta();
      const leftBar = document.querySelector('#tl-workspace .chi-wb-left');
      const oldTitle = document.getElementById('chi-title-project');
      if (!leftBar) return;

      let strip = document.getElementById('chi-proj-tabs');
      if (!strip) {
        strip = document.createElement('div');
        strip.id = 'chi-proj-tabs';
        strip.className = 'chi-proj-tabs titlebar-nodrag';
        if (oldTitle) {
          oldTitle.style.display = 'none';
          oldTitle.insertAdjacentElement('afterend', strip);
        } else {
          leftBar.appendChild(strip);
        }
      }
      if (!strip._chiWheelBound) {
        strip._chiWheelBound = true;
        strip.addEventListener('wheel', (e) => {
          if (strip.scrollWidth <= strip.clientWidth) return;
          const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
          if (Math.abs(delta) > 0) {
            e.preventDefault();
            strip.scrollLeft += delta * 0.85;
          }
        }, { passive: false });
      }

      const multi = tl.openProjects.length > 1;
      strip.innerHTML = `
        ${tl.openProjects.map((p) => {
          const active = p.id === tl.activeProjectId;
          const lbl = labelForRec(p);
          return `
            <div class="chi-proj-tab ${active ? 'active' : ''}" data-ptab="${esc(p.id)}" title="${esc(p.path || lbl)} · Double-click to rename · Right-click for options">
              <span class="chi-proj-tab-name">${esc(lbl)}</span>
              ${p.dirty ? '<span class="chi-proj-dot"></span>' : ''}
              ${multi ? `<button type="button" class="chi-proj-tab-x" data-pclose="${esc(p.id)}" title="Close Project"><i class="ph ph-x"></i></button>` : ''}
            </div>
          `;
        }).join('')}
        <button type="button" id="chi-proj-add-tab" class="chi-proj-add" title="New Project Tab"><i class="ph ph-plus"></i></button>
      `;

      const activeTabEl = strip.querySelector('.chi-proj-tab.active');
      if (activeTabEl && strip.scrollWidth > strip.clientWidth) {
        activeTabEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }

      strip.querySelectorAll('.chi-proj-tab').forEach((el) => {
        const pid = el.dataset.ptab;
        el.onclick = (e) => {
          if (e.target.closest('.chi-proj-tab-x')) return;
          if (pid !== tl.activeProjectId) tl.switchProjectTab(pid);
        };
        el.ondblclick = (e) => {
          if (e.target.closest('.chi-proj-tab-x')) return;
          if (pid !== tl.activeProjectId) return;
          const nameSpan = el.querySelector('.chi-proj-tab-name');
          if (!nameSpan) return;
          const cur = labelForRec(getActiveRec()).replace(/\.chi$/i, '');
          const inp = document.createElement('input');
          inp.type = 'text';
          inp.className = 'chi-title-rename';
          inp.value = cur;
          nameSpan.replaceWith(inp);
          inp.focus();
          inp.select();
          const commit = (ok) => {
            if (ok) {
              const next = inp.value.trim();
              if (next) tl.customProjectName = next.endsWith('.chi') ? next : `${next}.chi`;
            }
            renderProjectTabs();
          };
          inp.onkeydown = (ke) => {
            ke.stopPropagation();
            if (ke.key === 'Enter') { ke.preventDefault(); commit(true); }
            else if (ke.key === 'Escape') { ke.preventDefault(); commit(false); }
          };
          inp.onblur = () => commit(true);
        };
        el.oncontextmenu = (e) => {
          e.preventDefault();
          e.stopPropagation();
          document.getElementById('chi-proj-ctx')?.remove();
          const menu = document.createElement('div');
          menu.id = 'chi-proj-ctx';
          menu.className = 'tl-ctx-menu';
          menu.innerHTML = `
            <button type="button" class="tl-ctx-item" data-pa="save"><span>Save Project</span></button>
            <button type="button" class="tl-ctx-item" data-pa="new"><span>New Project Tab</span></button>
            <button type="button" class="tl-ctx-item" data-pa="open"><span>Open Project...</span></button>
            ${tl.openProjects.length > 1 ? `<div class="tl-ctx-sep"></div><button type="button" class="tl-ctx-item danger" data-pa="close"><span>Close Project</span></button>` : ''}
          `;
          document.body.appendChild(menu);
          const zoom = parseFloat(document.documentElement.style.zoom) || 1;
          const mr = menu.getBoundingClientRect();
          menu.style.left = `${clamp(Math.round(e.clientX / zoom), 6, window.innerWidth / zoom - mr.width - 8)}px`;
          menu.style.top = `${clamp(Math.round(e.clientY / zoom), 6, window.innerHeight / zoom - mr.height - 8)}px`;
          menu.querySelector('[data-pa="save"]')?.addEventListener('click', async () => { menu.remove(); if (pid !== tl.activeProjectId) await tl.switchProjectTab(pid); tl.saveProjectFile(false); });
          menu.querySelector('[data-pa="new"]')?.addEventListener('click', () => { menu.remove(); tl.createProjectTab(); });
          menu.querySelector('[data-pa="open"]')?.addEventListener('click', () => { menu.remove(); tl.openProjectFile(); });
          menu.querySelector('[data-pa="close"]')?.addEventListener('click', () => { menu.remove(); tl.closeProjectTab(pid); });
          const onOut = (ev) => { if (!menu.contains(ev.target)) { menu.remove(); window.removeEventListener('mousedown', onOut, true); } };
          setTimeout(() => window.addEventListener('mousedown', onOut, true), 0);
        };
      });

      strip.querySelectorAll('.chi-proj-tab-x').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          tl.closeProjectTab(btn.dataset.pclose);
        };
      });

      strip.querySelector('#chi-proj-add-tab')?.addEventListener('click', (e) => {
        e.stopPropagation();
        e.currentTarget.blur();
        tl.createProjectTab();
      });
    };

    tl.switchProjectTab = async function (targetId) {
      if (!targetId || targetId === tl.activeProjectId) return false;
      const target = tl.openProjects.find((p) => p.id === targetId);
      if (!target) return false;
      tl.pause();
      const cur = getActiveRec();
      if (cur) {
        syncActiveRecMeta();
        cur.json = tl.serializeProject();
      }
      tl.activeProjectId = target.id;
      tl.projectPath = target.path || null;
      tl.customProjectName = target.customName || null;
      await tl.loadProjectJson(target.json || makeEmptySnapshot());
      tl.isDirty = !!target.dirty;
      tl.updateProjectTitleUI();
      renderProjectTabs();
      return true;
    };

    tl.createProjectTab = async function (opts = {}) {
      tl.pause();
      const cur = getActiveRec();
      if (cur) {
        syncActiveRecMeta();
        cur.json = tl.serializeProject();
      }
      const rec = {
        id: newProjId(),
        path: opts.path || null,
        customName: opts.customName || null,
        dirty: false,
        json: opts.json || makeEmptySnapshot(),
      };
      tl.openProjects.push(rec);
      tl.activeProjectId = rec.id;
      tl.projectPath = rec.path;
      tl.customProjectName = rec.customName;
      await tl.loadProjectJson(rec.json);
      tl.isDirty = false;
      tl.updateProjectTitleUI();
      renderProjectTabs();
      return rec;
    };

    tl.closeProjectTab = async function (targetId) {
      if (tl.openProjects.length <= 1) return false;
      const idx = tl.openProjects.findIndex((p) => p.id === targetId);
      if (idx === -1) return false;
      const closingActive = targetId === tl.activeProjectId;
      tl.openProjects.splice(idx, 1);
      if (closingActive) {
        const nextRec = tl.openProjects[Math.max(0, idx - 1)] || tl.openProjects[0];
        tl.activeProjectId = nextRec.id;
        tl.projectPath = nextRec.path || null;
        tl.customProjectName = nextRec.customName || null;
        await tl.loadProjectJson(nextRec.json || makeEmptySnapshot());
        tl.isDirty = !!nextRec.dirty;
      }
      tl.updateProjectTitleUI();
      renderProjectTabs();
      return true;
    };

    // Hook updateProjectTitleUI so tab dirty dots & filenames stay 100% synced
    const origUpdateTitle = tl.updateProjectTitleUI?.bind(tl);
    tl.updateProjectTitleUI = function (...args) {
      origUpdateTitle?.(...args);
      renderProjectTabs();
    };

    // Hook newProject -> opens a new Project Tab if current project has work!
    const origNewProject = tl.newProject.bind(tl);
    tl.newProject = function () {
      if (!isCurrentProjectBlank()) {
        tl.createProjectTab();
        tl.showToast('New project tab');
        return;
      }
      origNewProject();
      renderProjectTabs();
    };

    // Hook openProjectFile & openProjectPath -> multi-file & multi-tab support!
    const openProjectEntries = async (entries) => {
      if (!Array.isArray(entries) || entries.length === 0) return;
      for (const entry of entries) {
        if (!entry || !entry.content) continue;
        // Already open in a tab? Just switch to it!
        const dup = entry.path ? tl.openProjects.find((p) => p.path && p.path.toLowerCase() === String(entry.path).toLowerCase()) : null;
        if (dup) {
          await tl.switchProjectTab(dup.id);
          continue;
        }
        if (isCurrentProjectBlank()) {
          tl.projectPath = entry.path || null;
          tl.customProjectName = null;
          await tl.loadProjectJson(entry.content);
          tl.isDirty = false;
          syncActiveRecMeta();
          if (entry.path) tl.recordRecentProject(entry.path);
          tl.updateProjectTitleUI();
        } else {
          await tl.createProjectTab({ path: entry.path || null, json: entry.content });
          if (entry.path) tl.recordRecentProject(entry.path);
        }
      }
      renderProjectTabs();
      tl.showToast(entries.length > 1 ? `Opened ${entries.length} projects` : `Opened ${tl.getProjectDisplayName()}`);
    };

    tl.openProjectFile = async function () {
      if (this.hasNativeBackend) {
        try {
          const res = await fetch('/api/project/open', { method: 'POST' });
          const data = await res.json();
          if (data && !data.cancelled) {
            const list = Array.isArray(data.files) && data.files.length
              ? data.files
              : (data.content ? [{ path: data.path, content: data.content }] : []);
            await openProjectEntries(list);
          }
          return;
        } catch {}
      }
      const inp = document.createElement('input');
      inp.type = 'file';
      inp.multiple = true;
      inp.accept = '.chi,.gproj,.json';
      inp.onchange = async (e) => {
        const entries = [];
        for (const f of Array.from(e.target.files || [])) {
          entries.push({ path: f.name, content: await f.text() });
        }
        await openProjectEntries(entries);
      };
      inp.click();
    };

    tl.openProjectPath = async function (filePath) {
      if (!filePath) return false;
      const dup = tl.openProjects.find((p) => p.path && p.path.toLowerCase() === String(filePath).toLowerCase());
      if (dup) {
        await tl.switchProjectTab(dup.id);
        return true;
      }
      try {
        const res = await fetch('/api/project/open-path', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ path: filePath }),
        });
        if (!res.ok) { this.showToast('Project file not found', 3000); return false; }
        const data = await res.json();
        if (data && data.ok && data.content) {
          await openProjectEntries([{ path: data.path, content: data.content }]);
          return true;
        }
      } catch (e) {
        this.showToast(`Open failed: ${e.message}`, 3200);
      }
      return false;
    };

    // ========================================================================
    // 2. FOOTAGE GARDEN (Persistent Disk .chi Comps & FX Presets Library)
    // ========================================================================
    const gardenState = {
      tab: 'comps', // 'comps' | 'presets'
      query: '',
      comps: [],
      presets: [],
      dir: '',
      loaded: false,
      savingInline: false,
    };

    const captureCompThumb = () => {
      try {
        const cv = tl.compCanvas;
        if (!cv || cv.width < 4 || cv.height < 4) return null;
        const tw = 320;
        const th = Math.max(90, Math.round((cv.height / cv.width) * tw));
        const tc = document.createElement('canvas');
        tc.width = tw;
        tc.height = th;
        const ctx = tc.getContext('2d');
        ctx.fillStyle = tl.comp?.bgColor || '#000000';
        ctx.fillRect(0, 0, tw, th);
        ctx.drawImage(cv, 0, 0, tw, th);
        return tc.toDataURL('image/png');
      } catch {
        return null;
      }
    };

    const fetchGardenList = async () => {
      try {
        const res = await fetch('/api/chi/garden/list');
        if (!res.ok) return;
        const data = await res.json();
        if (data && data.ok) {
          gardenState.comps = Array.isArray(data.comps) ? data.comps : [];
          gardenState.presets = Array.isArray(data.presets) ? data.presets : [];
          gardenState.dir = data.dir || '';
          gardenState.loaded = true;
        }
      } catch {}
    };

    tl.saveCompToGarden = async function (customName = null) {
      const name = String(customName || tl.comp?.name || 'Saved Comp').trim();
      const payload = JSON.parse(tl.serializeProject());
      payload.comp = { ...(payload.comp || {}), name };
      const thumb = captureCompThumb();
      try {
        const res = await fetch('/api/chi/garden/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kind: 'comp', name, payload, thumb }),
        });
        const data = await res.json();
        if (data && data.ok) {
          await fetchGardenList();
          tl.refreshGardenPanel?.();
          tl.showToast(`Saved "${name}" to Footage Garden`, 1600);
          return data;
        }
      } catch (e) {
        tl.showToast(`Garden save failed: ${e.message}`, 2800);
      }
      return null;
    };

    tl.saveSelectedFxPresetToGarden = async function (customName = null) {
      const clip = tl.getPrimarySelectedClip?.();
      if (!clip || !Array.isArray(clip.effects) || clip.effects.length === 0) {
        tl.showToast('Select a layer with effects first', 1800);
        return null;
      }
      const fxNames = clip.effects.map((f) => tl.getEffectDisplayName(f.effectId));
      const name = String(customName || fxNames.join(' + ').slice(0, 36) || 'FX Preset').trim();
      // Collect effect keyframes belonging to these effects
      const fxIds = new Set(clip.effects.map((f) => f.id));
      const fxKeyframes = {};
      for (const [k, v] of Object.entries(clip.keyframes || {})) {
        if (k.startsWith('fx:')) {
          const fid = k.split(':')[1];
          if (fxIds.has(fid)) fxKeyframes[k] = JSON.parse(JSON.stringify(v));
        }
      }
      const payload = {
        format: 'chi-fx-preset-v1',
        effects: JSON.parse(JSON.stringify(clip.effects)),
        fxKeyframes,
      };
      try {
        const res = await fetch('/api/chi/garden/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kind: 'preset', name, payload, fxNames }),
        });
        const data = await res.json();
        if (data && data.ok) {
          await fetchGardenList();
          tl.refreshGardenPanel?.();
          tl.showToast(`Saved preset "${name}"`, 1600);
          return data;
        }
      } catch (e) {
        tl.showToast(`Preset save failed: ${e.message}`, 2800);
      }
      return null;
    };

    tl.importGardenComp = async function (id, mode = 'insert') {
      try {
        const res = await fetch(`/api/chi/garden/get?kind=comp&id=${encodeURIComponent(id)}`);
        const data = await res.json();
        if (!data || !data.ok || !data.payload) return false;
        const p = data.payload;
        const name = p.gardenMeta?.name || p.comp?.name || 'Garden Comp';

        if (mode === 'open-tab') {
          await tl.createProjectTab({ customName: `${name}.chi`, json: JSON.stringify(p) });
          tl.showToast(`Opened "${name}" in new project tab`, 1600);
          return true;
        }

        // Import referenced media items into current project mediaBin cleanly
        const mediaIdMap = new Map();
        for (const m of (p.mediaBin || [])) {
          const existing = m.path ? tl.mediaBin.find((x) => x.path && x.path === m.path) : null;
          if (existing) {
            mediaIdMap.set(m.id, existing.id);
            continue;
          }
          let probed = null;
          if (m.path && tl.hasNativeBackend) {
            probed = await fetch('/api/probe', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ path: m.path }),
            }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
          }
          const newMid = `m_g_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
          tl.mediaBin.push({
            ...m,
            id: newMid,
            url: probed?.url || (m.path ? `/media?path=${encodeURIComponent(m.path)}` : m.url),
            width: probed?.width || m.width || 1920,
            height: probed?.height || m.height || 1080,
            fps: probed?.fps || m.fps || 30,
            duration: probed?.duration || m.duration || 10,
            hasAudio: probed?.hasAudio ?? m.hasAudio ?? false,
          });
          mediaIdMap.set(m.id, newMid);
        }

        // Remap track IDs, clip IDs, parent links, and mediaIds so there are ZERO collisions!
        const trkMap = new Map();
        const remappedTracks = (p.tracks || []).map((t) => {
          const nid = `trk_g_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
          trkMap.set(t.id, nid);
          return { ...JSON.parse(JSON.stringify(t)), id: nid };
        });
        const clipMap = new Map();
        const remappedClips = (p.clips || []).map((c) => {
          const nid = `clip_g_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
          clipMap.set(c.id, nid);
          const clone = JSON.parse(JSON.stringify(c));
          clone.id = nid;
          clone.trackId = trkMap.get(c.trackId) || remappedTracks[0]?.id || c.trackId;
          if (c.mediaId && mediaIdMap.has(c.mediaId)) clone.mediaId = mediaIdMap.get(c.mediaId);
          return clone;
        });
        for (const c of remappedClips) {
          if (c.parentId && clipMap.has(c.parentId)) c.parentId = clipMap.get(c.parentId);
        }

        // Register nested precomps (if any) + main comp as reusable Precomps with full .comp metadata!
        tl.pushUndo();
        tl.preComps = tl.preComps || [];
        const pcIdMap = new Map();
        const nestedSrcList = Array.isArray(p.preComps) ? p.preComps : [];
        for (const sub of nestedSrcList) {
          if (!sub || !sub.id) continue;
          const newSubId = `pc_g_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
          pcIdMap.set(sub.id, newSubId);
        }
        for (const sub of nestedSrcList) {
          if (!sub || !sub.id || !pcIdMap.has(sub.id)) continue;
          const subCopy = JSON.parse(JSON.stringify(sub));
          subCopy.id = pcIdMap.get(sub.id);
          const subDur = Math.max(0.5, Number(subCopy.comp?.duration || subCopy.duration) || 10);
          if (!subCopy.comp) {
            subCopy.comp = {
              name: subCopy.name || 'Pre-comp',
              width: subCopy.width || 1920,
              height: subCopy.height || 1080,
              fps: subCopy.fps || 30,
              duration: subDur,
              bgColor: subCopy.bgColor || '#000000',
              workIn: 0,
              workOut: subDur,
            };
          }
          for (const sc of (subCopy.clips || [])) {
            if (sc.mediaId && mediaIdMap.has(sc.mediaId)) sc.mediaId = mediaIdMap.get(sc.mediaId);
            if (sc.preCompId && pcIdMap.has(sc.preCompId)) sc.preCompId = pcIdMap.get(sc.preCompId);
          }
          tl.preComps.push(subCopy);
        }
        for (const c of remappedClips) {
          if (c.preCompId && pcIdMap.has(c.preCompId)) c.preCompId = pcIdMap.get(c.preCompId);
        }

        const pcId = `pc_g_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        const pcDur = Math.max(0.5, Number(p.comp?.duration) || 10);
        const pcComp = {
          name,
          width: p.comp?.width || 1920,
          height: p.comp?.height || 1080,
          fps: p.comp?.fps || 30,
          duration: pcDur,
          bgColor: p.comp?.bgColor || '#000000',
          workIn: 0,
          workOut: pcDur,
        };
        const pc = {
          id: pcId,
          name,
          width: pcComp.width,
          height: pcComp.height,
          fps: pcComp.fps,
          duration: pcComp.duration,
          bgColor: pcComp.bgColor,
          comp: pcComp,
          tracks: remappedTracks,
          clips: remappedClips,
          markers: p.markers || [],
        };
        tl.preComps.push(pc);

        if (mode === 'insert') {
          if (typeof tl.addPrecompClipToTimeline === 'function') {
            tl.addPrecompClipToTimeline(pcId, tl.playhead || 0);
          } else {
            const trk = tl.addTrack('video');
            const clip = {
              id: `clip_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
              trackId: trk.id,
              kind: 'precomp',
              preCompId: pcId,
              name,
              start: tl.playhead || 0,
              duration: pc.duration,
              trimIn: 0,
              sourceDuration: pc.duration,
              speed: 1,
              volume: 100,
              fadeIn: 0,
              fadeOut: 0,
              transform: { x: 0, y: 0, scale: 100, scaleX: 100, scaleY: 100, rotation: 0, opacity: 100, blendMode: 'source-over', flipH: false, flipV: false },
              keyframes: {},
              effects: [],
              selectedEffectIdx: 0,
              continuouslyRasterize: false,
            };
            tl.clips.push(clip);
            tl.selectSingleClip(clip.id);
          }
        }
        tl.renderAll();
        tl.requestCompRender();
        tl.showToast(mode === 'insert' ? `Imported & inserted "${name}"` : `Added "${name}" to Project Bin`, 1600);
        return true;
      } catch (e) {
        tl.showToast(`Import failed: ${e.message}`, 2800);
        return false;
      }
    };

    tl.applyGardenPreset = async function (id) {
      try {
        const res = await fetch(`/api/chi/garden/get?kind=preset&id=${encodeURIComponent(id)}`);
        const data = await res.json();
        if (!data || !data.ok || !data.payload) return false;
        const p = data.payload;
        const fxList = Array.isArray(p.effects) ? p.effects : [];
        if (fxList.length === 0) return false;

        let clip = tl.getPrimarySelectedClip?.();
        if (!clip || clip.kind === 'audio') {
          clip = tl.addAdjustmentClip?.(fxList[0].effectId);
          if (!clip) return false;
          clip.effects = [];
        } else {
          tl.pushUndo();
        }
        clip.effects = clip.effects || [];
        clip.keyframes = clip.keyframes || {};

        const idMap = new Map();
        for (const origFx of fxList) {
          const clone = JSON.parse(JSON.stringify(origFx));
          const nid = `fx_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
          idMap.set(origFx.id, nid);
          clone.id = nid;
          clip.effects.push(clone);
        }
        for (const [k, kfs] of Object.entries(p.fxKeyframes || {})) {
          const parts = k.split(':');
          if (parts[0] === 'fx' && idMap.has(parts[1])) {
            parts[1] = idMap.get(parts[1]);
            clip.keyframes[parts.join(':')] = JSON.parse(JSON.stringify(kfs));
          }
        }
        clip.selectedEffectIdx = clip.effects.length - 1;
        tl.renderTracks();
        tl.renderFxStrip?.();
        tl.renderFxDrawer();
        tl.requestCompRender();
        tl.showToast(`Applied "${p.gardenMeta?.name || 'Preset'}"`, 1400);
        return true;
      } catch (e) {
        tl.showToast(`Preset apply failed: ${e.message}`, 2600);
        return false;
      }
    };

    tl.deleteGardenItem = async function (kind, id) {
      try {
        await fetch('/api/chi/garden/delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kind, id }),
        });
        await fetchGardenList();
        tl.refreshGardenPanel?.();
      } catch {}
    };

    window.__chiRenderGardenPanel = function (studio, hostEl, forceReload = false) {
      if (!hostEl) return;
      if (!gardenState.loaded || forceReload) {
        fetchGardenList().then(() => {
          if (hostEl.isConnected) renderGardenDom(studio, hostEl);
        });
      }
      renderGardenDom(studio, hostEl);
    };

    const renderGardenDom = (studio, hostEl) => {
      const q = gardenState.query.trim().toLowerCase();
      const items = (gardenState.tab === 'presets' ? gardenState.presets : gardenState.comps).filter((it) => {
        if (!q) return true;
        return String(it.name || '').toLowerCase().includes(q) || (it.fxNames || []).some((n) => n.toLowerCase().includes(q));
      });

      hostEl.innerHTML = `
        <div class="chi-garden-wrap">
          <div class="chi-garden-bar">
            <div class="chi-garden-seg">
              <button type="button" class="chi-garden-seg-btn ${gardenState.tab === 'comps' ? 'active' : ''}" data-gtab="comps">Comps<span class="chi-garden-cnt">${gardenState.comps.length}</span></button>
              <button type="button" class="chi-garden-seg-btn ${gardenState.tab === 'presets' ? 'active' : ''}" data-gtab="presets">Presets<span class="chi-garden-cnt">${gardenState.presets.length}</span></button>
            </div>
            <div class="chi-garden-search-wrap">
              <i class="ph ph-magnifying-glass"></i>
              <input type="text" id="chi-garden-search" class="chi-garden-search" placeholder="Search..." value="${esc(gardenState.query)}">
            </div>
            <div class="chi-garden-actions">
              <div class="chi-garden-save-box" id="chi-garden-save-box" style="display:${gardenState.savingInline ? 'inline-flex' : 'none'};">
                <input type="text" id="chi-garden-name-inp" class="chi-garden-name-inp" placeholder="${gardenState.tab === 'presets' ? 'Preset name...' : 'Comp name...'}">
                <button type="button" id="chi-garden-name-ok" class="chi-garden-act-btn primary">Save</button>
                <button type="button" id="chi-garden-name-cancel" class="chi-garden-act-btn icon" title="Cancel"><i class="ph ph-x"></i></button>
              </div>
              <button type="button" id="chi-garden-save-btn" class="chi-garden-act-btn primary" style="display:${gardenState.savingInline ? 'none' : 'inline-flex'};" title="${gardenState.tab === 'presets' ? 'Save Selected Layer Effects as Preset' : 'Save Current Composition to Garden'}">
                <i class="ph ph-plus"></i><span>${gardenState.tab === 'presets' ? 'Save FX' : 'Save Comp'}</span>
              </button>
              <button type="button" id="chi-garden-folder-btn" class="chi-garden-act-btn icon" title="Open Garden Folder on Disk"><i class="ph ph-folder-open"></i></button>
            </div>
          </div>
          <div class="chi-garden-grid">
            ${items.length === 0 ? `
              <div class="chi-garden-empty">
                <i class="ph ph-plant" style="font-size:20px; opacity:0.45;"></i>
                <span>${gardenState.tab === 'presets' ? 'No saved FX presets yet' : 'No saved comps yet'}</span>
              </div>
            ` : items.map((it) => {
              if (it.kind === 'preset') {
                return `
                  <div class="chi-garden-card preset" data-gkind="preset" data-gid="${esc(it.id)}" title="Click to apply to selected layer · Right-click for options">
                    <div class="chi-garden-preset-ic"><i class="ph ph-sparkle"></i></div>
                    <div class="chi-garden-meta">
                      <div class="chi-garden-title">${esc(it.name)}</div>
                      <div class="chi-garden-sub">${esc((it.fxNames || []).join(' · ') || 'Effect Preset')}</div>
                    </div>
                  </div>
                `;
              }
              return `
                <div class="chi-garden-card comp" data-gkind="comp" data-gid="${esc(it.id)}" title="Click to import & insert into timeline · Right-click for options">
                  <div class="chi-garden-thumb">${it.thumb ? `<img src="${it.thumb}" alt="">` : '<i class="ph ph-film-strip"></i>'}</div>
                  <div class="chi-garden-meta">
                    <div class="chi-garden-title">${esc(it.name)}</div>
                    <div class="chi-garden-sub">${it.width || 1920}×${it.height || 1080} · ${(it.duration || 0).toFixed(1)}s · ${it.layerCount || 0}L</div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;

      hostEl.querySelectorAll('[data-gtab]').forEach((b) => {
        b.onclick = () => {
          gardenState.tab = b.dataset.gtab;
          gardenState.savingInline = false;
          renderGardenDom(studio, hostEl);
        };
      });

      const searchInp = hostEl.querySelector('#chi-garden-search');
      if (searchInp) {
        searchInp.oninput = () => {
          gardenState.query = searchInp.value;
          const pos = searchInp.selectionStart;
          renderGardenDom(studio, hostEl);
          const next = hostEl.querySelector('#chi-garden-search');
          if (next) { next.focus(); next.setSelectionRange(pos, pos); }
        };
      }

      hostEl.querySelector('#chi-garden-save-btn')?.addEventListener('click', () => {
        gardenState.savingInline = true;
        renderGardenDom(studio, hostEl);
        const ni = hostEl.querySelector('#chi-garden-name-inp');
        if (ni) {
          const clip = tl.getPrimarySelectedClip?.();
          ni.value = gardenState.tab === 'presets'
            ? (clip?.effects?.map((f) => tl.getEffectDisplayName(f.effectId)).join(' + ').slice(0, 32) || 'My Preset')
            : (tl.comp?.name || 'Comp 1');
          ni.focus();
          ni.select();
        }
      });

      const commitSave = async () => {
        const ni = hostEl.querySelector('#chi-garden-name-inp');
        const nm = ni?.value?.trim() || '';
        gardenState.savingInline = false;
        if (gardenState.tab === 'presets') await tl.saveSelectedFxPresetToGarden(nm);
        else await tl.saveCompToGarden(nm);
        renderGardenDom(studio, hostEl);
      };

      hostEl.querySelector('#chi-garden-name-ok')?.addEventListener('click', commitSave);
      hostEl.querySelector('#chi-garden-name-cancel')?.addEventListener('click', () => {
        gardenState.savingInline = false;
        renderGardenDom(studio, hostEl);
      });
      hostEl.querySelector('#chi-garden-name-inp')?.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') { e.preventDefault(); commitSave(); }
        else if (e.key === 'Escape') { e.preventDefault(); gardenState.savingInline = false; renderGardenDom(studio, hostEl); }
      });

      hostEl.querySelector('#chi-garden-folder-btn')?.addEventListener('click', () => {
        fetch('/api/chi/garden/open-folder', { method: 'POST' }).catch(() => {});
      });

      hostEl.querySelectorAll('.chi-garden-card').forEach((card) => {
        const kind = card.dataset.gkind;
        const gid = card.dataset.gid;
        card.onclick = () => {
          if (kind === 'preset') tl.applyGardenPreset(gid);
          else tl.importGardenComp(gid, 'insert');
        };
        card.oncontextmenu = (e) => {
          e.preventDefault();
          e.stopPropagation();
          document.getElementById('chi-garden-ctx')?.remove();
          const menu = document.createElement('div');
          menu.id = 'chi-garden-ctx';
          menu.className = 'tl-ctx-menu';
          menu.innerHTML = kind === 'preset' ? `
            <button type="button" class="tl-ctx-item" data-ga="apply"><span>Apply to Selected Layer</span></button>
            <div class="tl-ctx-sep"></div>
            <button type="button" class="tl-ctx-item danger" data-ga="del"><span>Delete Preset</span></button>
          ` : `
            <button type="button" class="tl-ctx-item" data-ga="insert"><span>Insert into Timeline</span></button>
            <button type="button" class="tl-ctx-item" data-ga="bin"><span>Import to Project Bin</span></button>
            <button type="button" class="tl-ctx-item" data-ga="tab"><span>Open in New Project Tab</span></button>
            <div class="tl-ctx-sep"></div>
            <button type="button" class="tl-ctx-item danger" data-ga="del"><span>Delete from Garden</span></button>
          `;
          document.body.appendChild(menu);
          const zoom = parseFloat(document.documentElement.style.zoom) || 1;
          const mr = menu.getBoundingClientRect();
          menu.style.left = `${clamp(Math.round(e.clientX / zoom), 6, window.innerWidth / zoom - mr.width - 8)}px`;
          menu.style.top = `${clamp(Math.round(e.clientY / zoom), 6, window.innerHeight / zoom - mr.height - 8)}px`;
          menu.querySelector('[data-ga="apply"]')?.addEventListener('click', () => { menu.remove(); tl.applyGardenPreset(gid); });
          menu.querySelector('[data-ga="insert"]')?.addEventListener('click', () => { menu.remove(); tl.importGardenComp(gid, 'insert'); });
          menu.querySelector('[data-ga="bin"]')?.addEventListener('click', () => { menu.remove(); tl.importGardenComp(gid, 'bin'); });
          menu.querySelector('[data-ga="tab"]')?.addEventListener('click', () => { menu.remove(); tl.importGardenComp(gid, 'open-tab'); });
          menu.querySelector('[data-ga="del"]')?.addEventListener('click', () => { menu.remove(); tl.deleteGardenItem(kind, gid); });
          const onOut = (ev) => { if (!menu.contains(ev.target)) { menu.remove(); window.removeEventListener('mousedown', onOut, true); } };
          setTimeout(() => window.addEventListener('mousedown', onOut, true), 0);
        };
      });
    };

    // Inject compact Plant button onto the Timeline toolbar so Footage Garden opens right in the Timeline pane!
    const injectTimelineGardenBtn = () => {
      if (document.getElementById('chi-tl-garden-btn')) return;
      const graphBtn = document.getElementById('tl-act-graph');
      if (!graphBtn || !graphBtn.parentElement) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'chi-tl-garden-btn';
      btn.className = 'tl-btn icon';
      btn.title = 'Footage Garden (Saved Comps & FX Presets)';
      btn.innerHTML = '<i class="ph ph-plant"></i>';
      btn.onclick = (e) => {
        e.stopPropagation();
        btn.blur();
        tl.openGardenInTimeline?.();
      };
      graphBtn.insertAdjacentElement('afterend', btn);
    };

    injectTimelineGardenBtn();
    setTimeout(injectTimelineGardenBtn, 300);
    renderProjectTabs();
    fetchGardenList();
  }

  function boot() {
    if (window.__chi || window.__grainrad_timeline) {
      installGardenAndProjects();
    } else {
      const iv = setInterval(() => {
        if (window.__chi || window.__grainrad_timeline) {
          clearInterval(iv);
          installGardenAndProjects();
        }
      }, 60);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
