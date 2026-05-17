// Markdown Viewer — frontend (no bundler, vanilla JS)
(function () {
  "use strict";

  const tauri = window.__TAURI__ || {};
  const invoke = tauri.core ? tauri.core.invoke : (tauri.invoke || null);
  const event = tauri.event || null;
  const dialog = tauri.dialog || null;
  const tauriWindow = tauri.window || null;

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
        } catch (_) { /* fall through */ }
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
  const state = {
    path: null,
    contents: '',
    dirty: false,
    mode: 'preview', // 'preview' | 'editor'
    saveTimer: null,
  };

  const $preview = document.getElementById('preview');
  const $editor  = document.getElementById('editor');
  const $filename = document.getElementById('filename');
  const $btnPreview = document.getElementById('btn-preview');
  const $btnEdit    = document.getElementById('btn-edit');
  const $btnOpen    = document.getElementById('btn-open');
  const $btnCopy    = document.getElementById('btn-copy');
  const $btnCopyCaret = document.getElementById('btn-copy-caret');
  const $copyMenu   = document.getElementById('copy-menu');
  const $copyLabel  = document.getElementById('copy-label');
  const $btnReload  = document.getElementById('btn-reload');
  const $btnMin     = document.getElementById('btn-min');
  const $btnMax     = document.getElementById('btn-max');
  const $btnClose   = document.getElementById('btn-close');
  const $toast      = document.getElementById('toast');
  const $dropOverlay = document.getElementById('drop-overlay');

  // -------- Rendering --------
  function render() {
    $preview.innerHTML = md.render(state.contents || '');
  }

  function setMode(mode) {
    state.mode = mode;
    if (mode === 'preview') {
      $preview.hidden = false;
      $editor.hidden = true;
      $btnPreview.classList.add('active');
      $btnEdit.classList.remove('active');
      render();
    } else {
      $preview.hidden = true;
      $editor.hidden = false;
      $editor.value = state.contents;
      $btnEdit.classList.add('active');
      $btnPreview.classList.remove('active');
      setTimeout(() => $editor.focus(), 0);
    }
  }

  function updateFilename() {
    if (!state.path) {
      $filename.textContent = state.dirty ? 'Untitled •' : 'Untitled';
      return;
    }
    const name = state.path.split(/[\\/]/).pop().replace(/\.(md|markdown)$/i, '');
    $filename.textContent = state.dirty ? name + ' •' : name;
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
        multiple: false,
        filters: [{ name: 'Markdown', extensions: ['md', 'markdown', 'mdown', 'mkd', 'txt'] }],
      });
      if (!selected) return;
      const path = Array.isArray(selected) ? selected[0] : selected;
      await loadPath(path);
    } catch (e) {
      console.error(e);
      showToast('Could not open file');
    }
  }

  async function loadPath(path) {
    try {
      const contents = await invoke('read_file', { path });
      state.path = path;
      state.contents = contents;
      state.dirty = false;
      updateFilename();
      if (state.mode === 'editor') $editor.value = contents;
      render();
    } catch (e) {
      console.error(e);
      showToast('Failed to read file');
    }
  }

  async function saveFile() {
    if (!state.path) return saveFileAs();
    try {
      await invoke('write_file', { path: state.path, contents: state.contents });
      state.dirty = false;
      updateFilename();
      showToast('Saved');
    } catch (e) {
      console.error(e);
      showToast('Save failed');
    }
  }

  async function saveFileAs() {
    if (!dialog) { showToast('Save dialog unavailable'); return; }
    try {
      const selected = await dialog.save({
        defaultPath: state.path || 'untitled.md',
        filters: [{ name: 'Markdown', extensions: ['md'] }],
      });
      if (!selected) return;
      await invoke('write_file', { path: selected, contents: state.contents });
      state.path = selected;
      state.dirty = false;
      updateFilename();
      showToast('Saved');
    } catch (e) {
      console.error(e);
      showToast('Save failed');
    }
  }

  function newFile() {
    state.path = null;
    state.contents = '';
    state.dirty = false;
    updateFilename();
    if (state.mode === 'editor') $editor.value = '';
    render();
  }

  function scheduleAutoSave() {
    if (!state.path) return;
    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(() => {
      if (state.dirty && state.path) saveFile();
    }, 500);
  }

  // -------- Copy --------
  async function copyMarkdown() {
    try {
      await navigator.clipboard.writeText(state.contents);
      showToast('Copied Markdown');
    } catch (_) { showToast('Copy failed'); }
  }
  async function copyHtml() {
    try {
      await navigator.clipboard.writeText(md.render(state.contents));
      showToast('Copied HTML');
    } catch (_) { showToast('Copy failed'); }
  }

  // -------- Wire up events --------
  $btnPreview.addEventListener('click', () => setMode('preview'));
  $btnEdit.addEventListener('click', () => setMode('editor'));
  $btnOpen.addEventListener('click', openFile);
  $btnReload.addEventListener('click', () => { if (state.path) loadPath(state.path); });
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
    state.contents = $editor.value;
    state.dirty = true;
    updateFilename();
    scheduleAutoSave();
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (!mod) return;
    const k = e.key.toLowerCase();
    if (k === 'o') { e.preventDefault(); openFile(); }
    else if (k === 's' && e.shiftKey) { e.preventDefault(); saveFileAs(); }
    else if (k === 's') { e.preventDefault(); saveFile(); }
    else if (k === 'n') { e.preventDefault(); newFile(); }
    else if (k === '1') { e.preventDefault(); setMode('preview'); }
    else if (k === '2') { e.preventDefault(); setMode('editor'); }
    else if (k === 'e') { e.preventDefault(); setMode(state.mode === 'preview' ? 'editor' : 'preview'); }
  });

  // Drag & drop — use Tauri event for file paths (HTML5 dragover for visual feedback)
  let dragCounter = 0;
  window.addEventListener('dragenter', (e) => {
    e.preventDefault();
    dragCounter++;
    $dropOverlay.hidden = false;
  });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('dragleave', () => {
    dragCounter = Math.max(0, dragCounter - 1);
    if (dragCounter === 0) $dropOverlay.hidden = true;
  });
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    dragCounter = 0;
    $dropOverlay.hidden = true;
  });

  // Tauri file-drop event (v2)
  if (event) {
    event.listen('tauri://drag-drop', async (e) => {
      $dropOverlay.hidden = true;
      const paths = (e && e.payload && e.payload.paths) || [];
      if (paths.length > 0) await loadPath(paths[0]);
    });
    event.listen('tauri://drag-over', () => { $dropOverlay.hidden = false; });
    event.listen('tauri://drag-leave', () => { $dropOverlay.hidden = true; });
    // Legacy v1 event names — harmless to also listen
    event.listen('tauri://file-drop', async (e) => {
      $dropOverlay.hidden = true;
      const paths = (e && e.payload) || [];
      const arr = Array.isArray(paths) ? paths : paths.paths || [];
      if (arr.length > 0) await loadPath(arr[0]);
    });
    event.listen('open-file', async (e) => {
      const p = e?.payload;
      if (p && p.path) {
        state.path = p.path;
        state.contents = p.contents || '';
        state.dirty = false;
        updateFilename();
        if (state.mode === 'editor') $editor.value = state.contents;
        render();
      }
    });
  }

  // -------- Initial state --------
  const welcome = [
    '# Markdown Viewer',
    '',
    'Open a `.md` file with **Ctrl+O**, drop one onto this window, or paste your own.',
    '',
    'Toggle the editor with the </> icon (or **Ctrl+2**).',
    '',
    '---',
    '',
    '> A reading surface for Markdown — cream, coral, and warm grays.',
  ].join('\n');

  state.contents = welcome;
  updateFilename();
  render();
})();
