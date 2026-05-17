# Markdown Viewer

A lightweight Markdown viewer and editor for Windows, visually styled after
Claude.ai's reading surface — cream canvas, coral accent, EB Garamond serif
headings, Inter body, JetBrains Mono code. Built with Tauri 2.x. No bundler,
no telemetry, no network calls, fully offline. Single standalone executable
under 4 MB.

## Screenshots

> Placeholders — drop real PNGs at these paths and they'll render here.

- `screenshots/preview.png` — rendered preview of `src/assets/test.md`
- `screenshots/editor.png` — raw editor view of the same document
- `screenshots/tabs.png` — multiple tabs open with the cream tabstrip

## Features

**Reading & writing**
- Live rendered preview (eye icon) toggling to a raw monospace editor (`</>` icon)
- Syntax highlighting in fenced code blocks (highlight.js, GitHub light theme)
- GitHub-flavored extras: task lists, footnotes, autolinks, smart typography
- Header anchors (hover a heading to see the `#` link)
- Inline `code`, tables, blockquotes, horizontal rules, images, `<kbd>` keys

**Tabs**
- Multiple documents open at once with a cream tabstrip below the titlebar
- Middle-click or × button to close, `+` to add a new blank tab
- Session restore — your open tabs come back after a restart
- Drag-and-drop a file onto the window to open it in a new tab

**Files**
- Open via drag-drop, **Ctrl+O**, or the folder icon
- Auto-save 500 ms after typing stops (only for tabs backed by a file)
- **Ctrl+S** for save now, **Ctrl+Shift+S** for save-as
- Optional `.md` file association registered by the installer

**Performance**
- ~3.7 MB standalone `.exe`, ~3.0 MB NSIS installer (compressed)
- WebView2-based, GPU-accelerated rendering (PerMonitorV2 DPI aware)
- Hybrid-GPU laptops prefer the discrete GPU (NVIDIA Optimus / AMD switchable)
  via the standard symbol exports
- Built with LTO + size optimization (`opt-level = "s"`, `codegen-units = 1`,
  `strip = true`)

**Privacy**
- No analytics, no auto-update pings, no font CDN at runtime
- All assets (fonts, JS libs, CSS, highlight.js theme) are bundled in the `.exe`
- The only filesystem access is to files you explicitly open or save

## Quick start — just run it

For the standalone executable:

1. Download **`MarkdownViewer.exe`** from this repo's root (it's checked in;
   ~3.7 MB). On any branch with successful CI, you can also grab it from the
   **Actions** tab → latest "Build Windows" run → Artifacts.
2. Double-click. The first launch on a new machine may take 1-2 seconds while
   Windows verifies the binary.
3. If **Windows SmartScreen** shows a blue popup ("Windows protected your PC"),
   click **More info → Run anyway**. The binary is unsigned, which is normal
   for a personal build — signing requires an EV code-signing certificate
   (~$200/year).

That's it. No installer, no `.NET`, no Visual C++ redistributable. The only
runtime requirement is **WebView2**, which is preinstalled on Windows 11 and
auto-installs via Windows Update on Windows 10. If your Windows 10 is very
old, get the runtime from
<https://developer.microsoft.com/microsoft-edge/webview2/>.

## Install properly (optional)

If you'd like a Start Menu shortcut and want `.md` files to open in this app
by default, use the installer instead:

1. Run **`MarkdownViewer-Setup.exe`** from this repo's root.
2. Walk through the NSIS wizard (it offers a per-user install, no admin).
3. Right-click any `.md` file → **Open with → Markdown Viewer**, or just
   double-click it.

To uninstall: Settings → Apps → Markdown Viewer → Uninstall.

## Keyboard shortcuts

| Action                       | Shortcut                          |
| ---------------------------- | --------------------------------- |
| Open file (multi-select OK)  | **Ctrl+O**                        |
| Save                         | **Ctrl+S**                        |
| Save As                      | **Ctrl+Shift+S**                  |
| New tab / new file           | **Ctrl+N** or **Ctrl+T**          |
| Close current tab            | **Ctrl+W**                        |
| Next tab                     | **Ctrl+Tab**                      |
| Previous tab                 | **Ctrl+Shift+Tab**                |
| Jump to tab N (1–9)          | **Ctrl+1** … **Ctrl+9**           |
| Preview mode                 | **Ctrl+Shift+P**                  |
| Edit mode                    | **Ctrl+E** (toggles)              |
| Reload current tab from disk | (toolbar refresh icon)            |
| Copy markdown to clipboard   | (Copy button — caret for HTML)    |

### Note on the `Ctrl+1` collision

`Ctrl+1`–`Ctrl+9` always jump to that tab. The original spec also bound
`Ctrl+1` to "preview mode"; that's been moved to **`Ctrl+Shift+P`** to avoid
the conflict. Tab-jump wins because it's the more frequent operation in a
multi-tab session.

## Building from source

You don't need this section if you just want to run the prebuilt `.exe`.

### Prerequisites (one-time setup on Windows)

Open PowerShell as your normal user. After each `winget install`, close and
reopen PowerShell so the new tool ends up on `PATH`.

1. **Rust** (compiler + cargo):
   ```powershell
   winget install --id Rustlang.Rustup -e --accept-source-agreements --accept-package-agreements
   ```
2. **Node.js LTS** (only used so `cargo tauri` has a JS runtime available):
   ```powershell
   winget install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements
   ```
3. **Microsoft C++ Build Tools** — required for the MSVC linker. Run the
   installer, tick **"Desktop development with C++"**, accept defaults:
   ```powershell
   winget install --id Microsoft.VisualStudio.2022.BuildTools -e --override "--quiet --wait --add Microsoft.VisualToolset.VCTools.x86.x64 --add Microsoft.VisualStudio.Component.Windows11SDK.22621"
   ```
4. **WebView2 Runtime** — preinstalled on Windows 11. On Windows 10:
   <https://developer.microsoft.com/microsoft-edge/webview2/>.
5. **Python 3.12 + Pillow** — for the one-time icon generation script:
   ```powershell
   winget install --id Python.Python.3.12 -e
   python -m pip install Pillow
   ```
6. **Tauri CLI**:
   ```powershell
   cargo install tauri-cli --version "^2.0" --locked
   ```

Verify each:

```powershell
rustc --version
cargo --version
node --version
python --version
cargo tauri --version
```

### Generate icons (one-time, or whenever you change the design)

```powershell
python scripts/make_icons.py
```

This writes `src-tauri/icons/*.png` and `icon.ico`.

### Run in dev mode

```powershell
cargo tauri dev
```

First compile takes 10-20 minutes (Tauri pulls a lot of crates). Incremental
rebuilds finish in seconds. The frontend reloads on file changes — no bundler
in the loop.

### Build a release binary

```powershell
cargo tauri build
```

Output:

- `src-tauri/target/release/markdown-viewer.exe` — standalone executable
- `src-tauri/target/release/bundle/nsis/*-setup.exe` — NSIS installer

### Cross-compiling from Linux (cargo-xwin)

The pre-built binaries in this repo were produced from Ubuntu 24.04 with this
exact flow:

```bash
sudo apt install -y clang lld llvm nsis
rustup target add x86_64-pc-windows-msvc
cargo install cargo-xwin --locked
cargo install tauri-cli --version "^2.0" --locked

# Standalone exe only
cd src-tauri && cargo xwin build --release --target x86_64-pc-windows-msvc

# Full bundle including NSIS installer
cargo tauri build --runner cargo-xwin --target x86_64-pc-windows-msvc
```

`cargo-xwin` downloads the MS Windows SDK headers (~700 MB, cached) and uses
LLVM's `lld-link` for linking. Tauri prints a "Cross-platform compilation is
experimental" warning; the resulting binary is a valid PE32+ x86-64 GUI exe
that passes `file` validation. You can't smoke-test the UI from Linux —
verify on real Windows before shipping.

### CI

A GitHub Actions workflow at `.github/workflows/build-windows.yml` runs on
every push to a non-main branch and on `workflow_dispatch`. It uses
`windows-latest` and runs `cargo tauri build` natively, then uploads
`MarkdownViewer.exe` and `MarkdownViewer-Setup.exe` as build artifacts.
After a run completes, find them under:

```
https://github.com/y1ssh/markdown-viewer/actions/workflows/build-windows.yml
  → latest run → Artifacts section
```

## Project structure

```
markdown-viewer/
├── MarkdownViewer.exe              Pre-built standalone, x86-64
├── MarkdownViewer-Setup.exe        Pre-built NSIS installer
├── LICENSE                          MIT
├── README.md                        This file
├── .github/workflows/
│   └── build-windows.yml            CI: runs `cargo tauri build` on Windows
├── scripts/
│   └── make_icons.py                Generates src-tauri/icons/* via Pillow
├── src/                             Frontend (no bundler)
│   ├── index.html                   Titlebar, tabstrip, preview/editor
│   ├── main.js                      Tabs, markdown-it pipeline, IPC
│   ├── styles.css                   Design tokens, @font-face, layout
│   ├── assets/
│   │   ├── fonts/                   OFL fonts as .woff2 (bundled, no CDN)
│   │   │   ├── EBGaramond-Regular.woff2
│   │   │   ├── Inter-Regular.woff2
│   │   │   ├── Inter-Medium.woff2
│   │   │   └── JetBrainsMono-Regular.woff2
│   │   └── test.md                  Sample exercising every feature
│   └── vendor/                      Vendored JS libraries (offline)
│       ├── markdown-it.min.js
│       ├── markdown-it-task-lists.js
│       ├── markdown-it-anchor.umd.js
│       ├── markdown-it-footnote.js
│       ├── highlight.min.js
│       └── github.min.css
└── src-tauri/                       Rust shell
    ├── Cargo.toml                   Release profile tuned for size
    ├── Cargo.lock                   Reproducible builds
    ├── build.rs                     Embeds app.manifest into the .exe
    ├── app.manifest                 PerMonitorV2 DPI, UTF-8, long paths
    ├── tauri.conf.json              Window, bundle, file-association config
    ├── capabilities/default.json    Permission grants (fs, dialog, window)
    ├── icons/                       PNG + ICO at every Windows-store size
    └── src/
        ├── main.rs                  Thin entry point
        └── lib.rs                   Commands + GPU export hints
```

## Design system

### Color tokens

```css
--canvas:        #faf9f5    /* page background */
--surface:       #ffffff    /* document area / active tab */
--code-bg:       #f0eee6    /* code blocks + inline code */
--ink:           #141413    /* headings, strongest text */
--body-strong:   #252523    /* bold body */
--body:          #3d3d3a    /* normal body */
--muted:         #5e5d59    /* secondary text, icons */
--muted-soft:    #8e8b82    /* placeholders, hints */
--hairline:      #e8e6dc    /* borders, dividers */
--hairline-soft: #ebe6df    /* subtler borders */
--accent:        #c6613f    /* coral — links, focus, active toggle */
--accent-hover:  #a9583e    /* coral pressed */
```

Cream + coral + warm grays. No blue, no purple, no indigo.

### Fonts (open-source substitutes)

| Role     | Bundled font            | License | Note                              |
| -------- | ----------------------- | ------- | --------------------------------- |
| Headings | **EB Garamond** 400     | OFL     | Substitute for Anthropic's *Copernicus* |
| Body     | **Inter** 400 + 500     | OFL     | Substitute for *Styrene B* / *Anthropic Sans* |
| Code     | **JetBrains Mono** 400  | OFL     | Substitute for *Anthropic Code*       |

The actual Claude.ai fonts (Copernicus, Styrene B, Anthropic Sans/Serif) are
proprietary and **not** redistributed here. The choices above are
visually-close, permissively-licensed alternatives.

### The serif rule

Headings use **EB Garamond at weight 400 only**, never 600 or 700. Bolding a
serif is the single mistake that makes a reading surface look fake. Headings
also use negative letter-spacing (-0.3px to -0.5px) for the same reason
Anthropic's headings do.

| Heading | Size | Line height | Letter-spacing |
| ------- | ---- | ----------- | -------------- |
| h1      | 30px | 1.20        | -0.5px         |
| h2      | 24px | 1.25        | -0.3px         |
| h3      | 20px | 1.30        | 0              |

Body is Inter 400 / 16px / line-height 1.65. Strong is Inter **500**, not
700. Code is JetBrains Mono 400 / 14px.

### Other rules

- All transitions are 150 ms ease-out
- Focus ring: 2px `--accent` at 40% opacity, 2px offset
- **No drop shadows** — depth comes from background contrast only
  (`--surface` over `--canvas`)
- Scrollbar: 10px wide, thumb is `--muted-soft` at 50% opacity, track transparent
- Tauri window decorations are off; the 48px titlebar matches `--canvas`

## GPU acceleration

WebView2 enables hardware acceleration by default. The Rust binary also
exports the two well-known driver hints (`src-tauri/src/lib.rs`):

```rust
#[no_mangle] #[used] pub static NvOptimusEnablement: u32 = 1;
#[no_mangle] #[used] pub static AmdPowerXpressRequestHighPerformance: u32 = 1;
```

On hybrid-GPU laptops (NVIDIA Optimus / AMD switchable graphics) these tell
the vendor drivers to schedule the process on the discrete GPU. The
application manifest at `src-tauri/app.manifest` also declares
**PerMonitorV2** DPI awareness so the window stays crisp on multi-monitor
high-DPI setups.

**Verify acceleration is on:**
1. Open Microsoft Edge (which shares the WebView2 runtime).
2. Navigate to `edge://gpu`.
3. Confirm "Hardware accelerated" appears under WebGL, Canvas, Video, etc.
   What you see in Edge is what WebView2 (and this app) gets.

**Force-disable acceleration** (debugging only):
```powershell
$env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = "--disable-gpu"
.\MarkdownViewer.exe
```

## Privacy

Everything stays on your machine.

| Activity                | What this app does          |
| ----------------------- | --------------------------- |
| Analytics / telemetry   | None                        |
| Auto-update checks      | None                        |
| Font CDN at runtime     | None (all fonts bundled)    |
| Crash reporting         | None                        |
| Outbound HTTP/HTTPS     | None                        |
| Filesystem access       | Only files you open or save |

The CSP in `tauri.conf.json` restricts `connect-src` to `self` and the local
IPC origin; the app can't make outbound network calls even if a future bug
tried to.

## Troubleshooting

**"cargo not found" after installing Rust**
Close and reopen PowerShell. `winget` doesn't refresh `PATH` for the current
session.

**Linker errors during `cargo tauri build`**
MSVC Build Tools aren't installed, or "Desktop development with C++" wasn't
ticked during the Visual Studio Installer. Re-run the installer and check
that workload.

**Fonts render as Times New Roman / Courier**
The `.woff2` files in `src/assets/fonts/` are missing. They're tracked in
git as binary blobs; if a fresh clone doesn't have them, your git LFS or
filter config may be stripping binaries.

**Blank window on launch**
Press **Ctrl+Shift+I** (when running a dev build) to open DevTools and check
the console. Most likely cause: a vendored JS file failed to load — verify
`src/vendor/*.js` exists.

**App won't launch on Windows 10**
WebView2 runtime missing. Download from
<https://developer.microsoft.com/microsoft-edge/webview2/>.

**SmartScreen blocks the .exe**
Click **More info → Run anyway**. The binary is unsigned, which is expected
for a personal build. Code signing requires an EV cert.

**Tabs don't restore after restart**
Session state lives in WebView2's `localStorage`. Closing the app crashes
unexpectedly (rare) can lose it. Files you saved to disk are obviously
unaffected.

## Licensing

| Component                                              | License           |
| ------------------------------------------------------ | ----------------- |
| App source (this repo)                                 | MIT               |
| Tauri (framework)                                      | Apache-2.0 / MIT  |
| markdown-it + task-lists + anchor + footnote           | MIT               |
| highlight.js                                           | BSD-3-Clause      |
| EB Garamond, Inter, JetBrains Mono                     | SIL Open Font 1.1 |

Full text of the MIT license for the app source is in `LICENSE`.

## Credits

The visual design is an homage to **Claude.ai**'s reading surface — cream
canvas, coral accent, serif headings — recreated with permissively-licensed
substitute fonts. The original Anthropic fonts (Copernicus, Styrene B,
Anthropic Sans/Serif) are proprietary and are **not** used or redistributed
here.

This is a personal project and is **not affiliated with, endorsed by, or
sponsored by Anthropic**. "Claude" and "Anthropic" are trademarks of their
respective owner.
