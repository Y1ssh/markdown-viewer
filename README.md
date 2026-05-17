# Markdown Viewer

A lightweight Markdown viewer/editor for Windows built with Tauri 2.x. Mimics
Claude.ai's reading surface: cream canvas, coral accent, EB Garamond serif
headings, Inter body, JetBrains Mono code. No bundler, no telemetry, no
network calls.

## Features

- Open `.md` via drag-drop, **Ctrl+O**, or the folder icon
- Toggle between rendered preview (eye icon, **Ctrl+1**) and raw editor (`</>` icon, **Ctrl+2**)
- Auto-save 500 ms after typing stops; **Ctrl+S** to save now
- **Ctrl+Shift+S** for save-as, **Ctrl+N** for new file
- Copy as Markdown or HTML
- Custom 32 px–style titlebar matching the canvas color
- Optional file association so `.md` files open with this app

## Tech stack (all permissively licensed)

- [Tauri 2.x](https://tauri.app) — Rust + system WebView2 (Windows)
- [markdown-it](https://github.com/markdown-it/markdown-it) (MIT) + `task-lists`, `anchor`, `footnote` plugins
- [highlight.js](https://github.com/highlightjs/highlight.js) (BSD-3) with the GitHub light theme
- Fonts: **EB Garamond** (OFL), **Inter** (OFL), **JetBrains Mono** (OFL) — bundled as `.woff2`

## Prerequisites

- **Rust** stable (1.77+): https://rustup.rs/
- **Node.js** 18+ (only required for the `@tauri-apps/cli` runner — there is no JS bundler step)
- **Windows 10/11** with WebView2 runtime (preinstalled on Windows 11; auto-installed by the bundler on 10)
- On Linux dev hosts: standard Tauri prereqs (`libwebkit2gtk-4.1-dev`, etc.)

## Run in development

```bash
# Install the Tauri CLI once
cargo install tauri-cli --version "^2.0" --locked

# Start the app (hot-reloads frontend changes)
cargo tauri dev
```

The frontend is plain HTML/CSS/JS in `src/` — no bundler. The `devUrl` in
`tauri.conf.json` is set to `http://localhost:1430` but is never actually
fetched because we ship `frontendDist: ../src`. Tauri serves files directly
from `src/`, so just refresh the window after edits.

## Pre-built binaries

This repo ships pre-built x64 Windows binaries (unsigned, ~3.5 MB):

- **`MarkdownViewer.exe`** — standalone executable, double-click to run, no install needed.
- **`MarkdownViewer-Setup.exe`** — NSIS installer with Start Menu shortcut and `.md` file association.

Both are listed in `.gitignore` (binaries don't belong in git history). They're produced by the build commands below and delivered out-of-band.

If Windows SmartScreen warns on first run, click **More info → Run anyway** — expected for an unsigned personal build.

## Build a release binary

### On Windows

```bash
cargo tauri build
```

Output:

- `src-tauri/target/release/markdown-viewer.exe` — standalone executable
- `src-tauri/target/release/bundle/nsis/*.exe` — NSIS installer

The NSIS installer registers `.md` as a default handler when run
(`fileAssociations` in `tauri.conf.json`).

### Cross-compiling from Linux (cargo-xwin)

This works reliably with `cargo-xwin`, which downloads the Microsoft Windows
SDK headers and uses LLVM's `lld-link` as the linker. Tested on Ubuntu 24.04.

```bash
# One-time setup
sudo apt install -y clang lld llvm nsis           # nsis is only needed for the installer bundle
rustup target add x86_64-pc-windows-msvc
cargo install cargo-xwin --locked
cargo install tauri-cli --version "^2.0" --locked

# Standalone exe only (fastest)
cd src-tauri && cargo xwin build --release --target x86_64-pc-windows-msvc
# → src-tauri/target/x86_64-pc-windows-msvc/release/markdown-viewer.exe

# Full bundle including NSIS installer
cargo tauri build --runner cargo-xwin --target x86_64-pc-windows-msvc
# → src-tauri/target/x86_64-pc-windows-msvc/release/bundle/nsis/*.exe
```

First run downloads ~700 MB of Windows SDK headers (cached under
`~/.cache/cargo-xwin`). Subsequent builds finish in ~80 s.

Tauri prints a "Cross-platform compilation is experimental" warning. The
resulting binary is a valid PE32+ x86-64 GUI executable. Test on a real
Windows host before shipping — the cross-compile can't smoke-test the UI.

## Project layout

```
markdown-viewer/
├── MarkdownViewer.exe            # pre-built standalone (gitignored)
├── MarkdownViewer-Setup.exe      # pre-built NSIS installer (gitignored)
├── src/                          # frontend (no bundler)
│   ├── index.html
│   ├── main.js
│   ├── styles.css
│   ├── assets/
│   │   ├── fonts/                # bundled OFL fonts (.woff2)
│   │   └── test.md               # sample document exercising every feature
│   └── vendor/                   # vendored libraries
│       ├── markdown-it.min.js
│       ├── markdown-it-task-lists.js
│       ├── markdown-it-anchor.umd.js
│       ├── markdown-it-footnote.js
│       ├── highlight.min.js
│       └── github.min.css
├── scripts/
│   └── make_icons.py             # generates src-tauri/icons/* via Pillow
└── src-tauri/
    ├── Cargo.toml
    ├── Cargo.lock
    ├── build.rs
    ├── tauri.conf.json
    ├── capabilities/default.json
    └── src/
        ├── main.rs
        └── lib.rs
```

## Design tokens

```
--canvas:        #faf9f5    page background
--surface:       #ffffff    document area
--code-bg:       #f0eee6    code blocks + inline code
--ink:           #141413    headings, strongest text
--body-strong:   #252523    bold body
--body:          #3d3d3a    normal body
--muted:         #5e5d59    secondary text, icons
--muted-soft:    #8e8b82    placeholders
--hairline:      #e8e6dc    borders, dividers
--hairline-soft: #ebe6df    subtler borders
--accent:        #c6613f    coral — links, focus, active toggle
--accent-hover:  #a9583e    coral pressed
```

Headings use EB Garamond at **weight 400** with negative letter-spacing.
Never bold the serif.

## Performance targets

| Target          | Aim          | Measured                         |
| --------------- | ------------ | -------------------------------- |
| `.exe` size     | < 15 MB      | **3.7 MB** (standalone)          |
| Installer size  | n/a          | **3.0 MB** (NSIS, compressed)    |
| Cold start      | < 500 ms     | not yet measured on Windows      |
| Idle RAM        | < 100 MB     | not yet measured on Windows      |

Tauri's release profile is configured with `lto = true`, `opt-level = "s"`,
`codegen-units = 1`, and `strip = true` to hit the size target.

## Privacy

No analytics, no auto-update checks, no network requests of any kind. All
assets (fonts, JS libs, CSS) are loaded from the bundle.

## Licensing

- Application source: MIT 
- markdown-it, markdown-it-task-lists, markdown-it-anchor, markdown-it-footnote: MIT
- highlight.js: BSD-3-Clause
- EB Garamond, Inter, JetBrains Mono: SIL Open Font License 1.1
