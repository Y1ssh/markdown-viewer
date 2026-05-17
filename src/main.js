// Markdown Viewer — frontend (no bundler, vanilla JS)
(function () {
  "use strict";

  const tauri = window.__TAURI__ || {};
  const invoke = tauri.core ? tauri.core.invoke : (tauri.invoke || null);
  const event = tauri.event || null;
  const dialog = tauri.dialog || null;

  // -------- Markdown setup --------
  const md = window.markdownit({
    html: false,
    linkify: true,
    typographer: true,
    breaks: false,
    highlight(str, lang) {
      if (lang && window.hljs && window.hljs.getLanguage(lang)) {
        try {
          return '<pre class="hljs"><code>' +
            window.hljs.highlight(str, { language: lang, ignoreIllegals: true }).value +
            '</code></pre>';
        } catch (_) {}
      }
      try {
        return '<pre class="hljs"><code>' +
          window.hljs.highlightAuto(str).value +
          '</code></pre>';
      } catch (_) {
        return '<pre class="hljs"><code>' + md.utils.escapeHtml(str) + '</code></pre>';
      }
    },
  });

  if (window.markdownItAnchor) {
    md.use(window.markdownItAnchor, {
      permalink: window.markdownItAnchor.permalink.linkInsideHeader({
        symbol: '#',
        placement: 'after',
      }),
      slugify: (s) => String(s).trim().toLowerCase().replace(/[^\w一-龥]+/g, '-'),
    });
  }
  if (window.markdownitTaskLists) md.use(window.markdownitTaskLists, { enabled: true });
  if (window.markdownitFootnote) md.use(window.markdownitFootnote);

  // -------- State --------
  // tabs: [{ id, path, contents, dirty, mode, saveTimer }]
  const state = {
    tabs: [],
    activeId: null,
    nextId: 1,
  };
  const STORAGE_KEY = 'mdviewer.session.v1';

  const $preview = document.getElementById('preview');
  const $editor  = document.getElementById('editor');
  const $tabs    = document.getElementById('tabs');
  const $btnNewTab = document.getElementById('btn-new-tab');
  const $btnPreview = document.getElementById('btn-preview');
  const $btnEdit    = document.getElementById('btn-edit');
  const $btnOpen    = document.getElementById('btn-open');
  const $btnCopy    = document.getElementById('btn-copy');
  const $btnCopyCaret = document.getElementById('btn-copy-caret');
  const $copyMenu   = document.getElementById('copy-menu');
  const $btnReload  = document.getElementById('btn-reload');
  const $btnMin     = document.getElementById('btn-min');
  const $btnMax     = document.getElementById('btn-max');
  const $btnClose   = document.getElementById('btn-close');
  const $toast      = document.getElementById('toast');
  const $dropOverlay = document.getElementById('drop-overlay');

  // -------- Helpers --------
  function activeTab() {
    return state.tabs.find(t => t.id === state.activeId) || null;
  }

  function basename(path) {
    if (!path) return null;
    return path.split(/[\\/]/).pop().replace(/\.(md|markdown|mdown|mkd|txt)$/i, '');
  }

  function tabLabel(tab) {
    return basename(tab.path) || 'Untitled';
  }

  // -------- Rendering --------
  function renderActive() {
    const tab = activeTab();
    if (!tab) {
      $preview.innerHTML = '';
      $editor.value = '';
      return;
    }
    if (tab.mode === 'preview') {
      $preview.hidden = false;
      $editor.hidden = true;
      $preview.innerHTML = md.render(tab.contents || '');
      $btnPreview.classList.add('active');
      $btnEdit.classList.remove('active');
    } else {
      $preview.hidden = true;
      $editor.hidden = false;
      $editor.value = tab.contents || '';
      $btnEdit.classList.add('active');
      $btnPreview.classList.remove('active');
    }
  }

  function renderTabs() {
    $tabs.innerHTML = '';
    for (const tab of state.tabs) {
      const el = document.createElement('div');
      el.className = 'tab' + (tab.id === state.activeId ? ' active' : '');
      el.setAttribute('role', 'tab');
      el.setAttribute('aria-selected', tab.id === state.activeId ? 'true' : 'false');
      el.dataset.id = String(tab.id);

      const label = document.createElement('span');
      label.className = 'tab-label';
      label.textContent = tabLabel(tab) + (tab.dirty ? ' •' : '');
      label.title = tab.path || 'Untitled';

      const close = document.createElement('button');
      close.className = 'tab-close';
      close.setAttribute('aria-label', 'Close tab');
      close.innerHTML = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>';

      el.appendChild(label);
      el.appendChild(close);

      el.addEventListener('click', (e) => {
        if (e.target.closest('.tab-close')) return;
        if (e.button === 1) return; // handled below
        activate(tab.id);
      });
      el.addEventListener('auxclick', (e) => {
        if (e.button === 1) closeTab(tab.id);
      });
      close.addEventListener('click', (e) => {
        e.stopPropagation();
        closeTab(tab.id);
      });

      $tabs.appendChild(el);
    }
  }

  function renderAll() {
    renderTabs();
    renderActive();
    persistSession();
  }

  // -------- Tab ops --------
  function newTab({ path = null, contents = '', activate: doActivate = true } = {}) {
    const tab = {
      id: state.nextId++,
      path,
      contents,
      dirty: false,
      mode: 'preview',
      saveTimer: null,
    };
    state.tabs.push(tab);
    if (doActivate) state.activeId = tab.id;
    renderAll();
    return tab;
  }

  function activate(id) {
    if (state.activeId === id) return;
    state.activeId = id;
    renderAll();
  }

  function closeTab(id) {
    const idx = state.tabs.findIndex(t => t.id === id);
    if (idx < 0) return;
    const tab = state.tabs[idx];
    if (tab.dirty && tab.path) {
      // best-effort save before closing a tracked dirty tab
      invoke('write_file', { path: tab.path, contents: tab.contents }).catch(() => {});
    }
    state.tabs.splice(idx, 1);
    if (state.activeId === id) {
      const next = state.tabs[idx] || state.tabs[idx - 1] || null;
      state.activeId = next ? next.id : null;
    }
    if (state.tabs.length === 0) {
      newTab({ contents: welcomeText() });
      return;
    }
    renderAll();
  }

  function nextTab(dir) {
    if (state.tabs.length === 0) return;
    const idx = state.tabs.findIndex(t => t.id === state.activeId);
    const n = state.tabs.length;
    const target = state.tabs[((idx + dir) % n + n) % n];
    activate(target.id);
  }

  function jumpTo(index) {
    if (index < 1 || index > state.tabs.length) return;
    activate(state.tabs[index - 1].id);
  }

  function setMode(mode) {
    const tab = activeTab();
    if (!tab) return;
    tab.mode = mode;
    renderActive();
    if (mode === 'editor') setTimeout(() => $editor.focus(), 0);
  }

  function showToast(msg) {
    $toast.textContent = msg;
    $toast.hidden = false;
    requestAnimationFrame(() => $toast.classList.add('show'));
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      $toast.classList.remove('show');
      setTimeout(() => { $toast.hidden = true; }, 200);
    }, 1400);
  }

  // -------- File I/O --------
  async function openFile() {
    if (!dialog) { showToast('File dialog unavailable'); return; }
    try {
      const selected = await dialog.open({
        multiple: true,
        filters: [{ name: 'Markdown', extensions: ['md', 'markdown', 'mdown', 'mkd', 'txt'] }],
      });
      if (!selected) return;
      const paths = Array.isArray(selected) ? selected : [selected];
      for (const p of paths) await openPathInTab(p);
    } catch (e) {
      console.error(e);
      showToast('Could not open file');
    }
  }

  async function openPathInTab(path) {
    const existing = state.tabs.find(t => t.path === path);
    if (existing) { activate(existing.id); return; }
    try {
      const contents = await invoke('read_file', { path });
      const tab = activeTab();
      if (tab && !tab.path && !tab.dirty && state.tabs.length === 1) {
        // Reuse the empty starter tab
        tab.path = path;
        tab.contents = contents;
        tab.dirty = false;
        renderAll();
      } else {
        newTab({ path, contents });
      }
    } catch (e) {
      console.error(e);
      showToast('Failed to read file');
    }
  }

  async function saveActive() {
    const tab = activeTab();
    if (!tab) return;
    if (!tab.path) return saveActiveAs();
    try {
      await invoke('write_file', { path: tab.path, contents: tab.contents });
      tab.dirty = false;
      renderTabs();
      showToast('Saved');
    } catch (e) {
      console.error(e);
      showToast('Save failed');
    }
  }

  async function saveActiveAs() {
    const tab = activeTab();
    if (!tab || !dialog) return;
    try {
      const selected = await dialog.save({
        defaultPath: tab.path || (tabLabel(tab) + '.md'),
        filters: [{ name: 'Markdown', extensions: ['md'] }],
      });
      if (!selected) return;
      await invoke('write_file', { path: selected, contents: tab.contents });
      tab.path = selected;
      tab.dirty = false;
      renderAll();
      showToast('Saved');
    } catch (e) {
      console.error(e);
      showToast('Save failed');
    }
  }

  async function reloadActive() {
    const tab = activeTab();
    if (!tab || !tab.path) return;
    try {
      const contents = await invoke('read_file', { path: tab.path });
      tab.contents = contents;
      tab.dirty = false;
      renderAll();
    } catch (e) {
      showToast('Reload failed');
    }
  }

  function scheduleAutoSave(tab) {
    if (!tab.path) return;
    clearTimeout(tab.saveTimer);
    tab.saveTimer = setTimeout(() => {
      if (tab.dirty && tab.path) {
        invoke('write_file', { path: tab.path, contents: tab.contents })
          .then(() => { tab.dirty = false; renderTabs(); persistSession(); })
          .catch(() => {});
      }
    }, 500);
  }

  // -------- Copy --------
  async function copyMarkdown() {
    const tab = activeTab();
    try {
      await navigator.clipboard.writeText(tab ? tab.contents : '');
      showToast('Copied Markdown');
    } catch { showToast('Copy failed'); }
  }
  async function copyHtml() {
    const tab = activeTab();
    try {
      await navigator.clipboard.writeText(tab ? md.render(tab.contents) : '');
      showToast('Copied HTML');
    } catch { showToast('Copy failed'); }
  }

  // -------- Session persistence --------
  function persistSession() {
    try {
      const payload = {
        activeId: state.activeId,
        tabs: state.tabs.map(t => ({
          id: t.id, path: t.path, contents: t.path ? null : t.contents, mode: t.mode,
        })),
        nextId: state.nextId,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {}
  }

  async function restoreSession() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch {}
    if (!saved || !Array.isArray(saved.tabs) || saved.tabs.length === 0) return false;
    state.nextId = saved.nextId || 1;
    for (const t of saved.tabs) {
      if (t.path) {
        try {
          const contents = await invoke('read_file', { path: t.path });
          state.tabs.push({ id: t.id, path: t.path, contents, dirty: false, mode: t.mode || 'preview', saveTimer: null });
        } catch {}
      } else if (t.contents) {
        state.tabs.push({ id: t.id, path: null, contents: t.contents, dirty: false, mode: t.mode || 'preview', saveTimer: null });
      }
    }
    if (state.tabs.length === 0) return false;
    state.activeId = saved.activeId && state.tabs.find(x => x.id === saved.activeId)
      ? saved.activeId : state.tabs[0].id;
    renderAll();
    return true;
  }

  // -------- Welcome --------
  function welcomeText() {
    return [
      '# Markdown Viewer',
      '',
      'Open a `.md` file with **Ctrl+O**, drop one onto this window, or paste your own.',
      '',
      'Toggle the editor with the `</>` icon (or **Ctrl+E**). Open a new tab with **Ctrl+T**.',
      '',
      '---',
      '',
      '> A reading surface for Markdown — cream, coral, and warm grays.',
    ].join('\n');
  }

  // -------- Wire up --------
  $btnPreview.addEventListener('click', () => setMode('preview'));
  $btnEdit.addEventListener('click', () => setMode('editor'));
  $btnOpen.addEventListener('click', openFile);
  $btnReload.addEventListener('click', reloadActive);
  $btnNewTab.addEventListener('click', () => newTab({ contents: '' }));
  $btnCopy.addEventListener('click', copyMarkdown);
  $btnCopyCaret.addEventListener('click', (e) => {
    e.stopPropagation();
    $copyMenu.hidden = !$copyMenu.hidden;
  });
  $copyMenu.addEventListener('click', (e) => {
    const action = e.target.closest('button')?.dataset.action;
    if (action === 'copy-md') copyMarkdown();
    else if (action === 'copy-html') copyHtml();
    $copyMenu.hidden = true;
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.copy-group')) $copyMenu.hidden = true;
  });

  $btnMin.addEventListener('click', () => invoke && invoke('minimize_window'));
  $btnMax.addEventListener('click', () => invoke && invoke('toggle_maximize'));
  $btnClose.addEventListener('click', () => invoke && invoke('close_window'));

  $editor.addEventListener('input', () => {
    const tab = activeTab();
    if (!tab) return;
    tab.contents = $editor.value;
    tab.dirty = true;
    renderTabs();
    scheduleAutoSave(tab);
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (!mod) return;
    const k = e.key.toLowerCase();

    if (k === 'o') { e.preventDefault(); openFile(); }
    else if (k === 's' && e.shiftKey) { e.preventDefault(); saveActiveAs(); }
    else if (k === 's') { e.preventDefault(); saveActive(); }
    else if (k === 'n' || k === 't') { e.preventDefault(); newTab({ contents: '' }); }
    else if (k === 'w') { e.preventDefault(); if (activeTab()) closeTab(state.activeId); }
    else if (k === 'tab') { e.preventDefault(); nextTab(e.shiftKey ? -1 : 1); }
    else if (k === 'p' && e.shiftKey) { e.preventDefault(); setMode('preview'); }
    else if (k === 'e') { e.preventDefault(); const t = activeTab(); if (t) setMode(t.mode === 'preview' ? 'editor' : 'preview'); }
    else if (/^[1-9]$/.test(k)) { e.preventDefault(); jumpTo(parseInt(k, 10)); }
  });

  // Drag & drop overlay
  let dragCounter = 0;
  window.addEventListener('dragenter', (e) => { e.preventDefault(); dragCounter++; $dropOverlay.hidden = false; });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('dragleave', () => {
    dragCounter = Math.max(0, dragCounter - 1);
    if (dragCounter === 0) $dropOverlay.hidden = true;
  });
  window.addEventListener('drop', (e) => { e.preventDefault(); dragCounter = 0; $dropOverlay.hidden = true; });

  // Tauri file-drop event (v2)
  if (event) {
    event.listen('tauri://drag-drop', async (e) => {
      $dropOverlay.hidden = true;
      const paths = (e && e.payload && e.payload.paths) || [];
      for (const p of paths) await openPathInTab(p);
    });
    event.listen('tauri://drag-over', () => { $dropOverlay.hidden = false; });
    event.listen('tauri://drag-leave', () => { $dropOverlay.hidden = true; });
    event.listen('tauri://file-drop', async (e) => {
      $dropOverlay.hidden = true;
      const payload = (e && e.payload) || [];
      const arr = Array.isArray(payload) ? payload : payload.paths || [];
      for (const p of arr) await openPathInTab(p);
    });
    // Opened via command-line argument or file association
    event.listen('open-file', async (e) => {
      const p = e?.payload;
      if (p && p.path) await openPathInTab(p.path);
    });
  }

  // -------- Boot --------
  (async () => {
    const restored = await restoreSession();
    if (!restored) {
      newTab({ contents: welcomeText() });
    }
  })();
})();
