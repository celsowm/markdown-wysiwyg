
# Markdown WYSIWYG Editor

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/L4L11VB7JN)

A versatile JavaScript-based Markdown editor that offers a seamless experience by allowing users to switch between a What-You-See-Is-What-You-Get (WYSIWYG) visual editor and a raw Markdown text editor. It comes with a customizable toolbar, undo/redo functionality, and intelligent Markdown-to-HTML (and vice-versa) conversion.

![image](https://github.com/user-attachments/assets/26d74f49-9094-4336-a951-71919388145d)

## Features

- **Dual Editing Modes:**
  - **WYSIWYG Mode:** Edit rich text visually with familiar formatting tools.
  - **Markdown Mode:** Directly write and edit Markdown syntax in a textarea.
- **Easy Mode Switching:** Instantly toggle between WYSIWYG and Markdown views using intuitive tabs.
- **Comprehensive Toolbar:**
  - Headings (H1, H2, H3)
  - Bold, Italic, Strikethrough
  - Hyperlinks
  - Unordered and Ordered Lists
  - Indent and Outdent (for lists)
  - Blockquotes
  - Horizontal Rules
  - Tables (with interactive grid selector)
  - Code Blocks and Inline Code
  - SVG icons for a clean and modern look
- **Smart Conversion:**
  - Uses Marked.js for Markdown → HTML
  - Custom-built HTML → Markdown parser
- **Undo/Redo** support in both modes
- **Customizable:**
  - Initial value
  - Toolbar visibility
  - Toolbar buttons
  - Table grid dimensions
  - `onUpdate` callback
- **Keyboard Shortcuts:**
  - `Tab` / `Shift+Tab`: Indent/outdent, table cell nav
  - `Ctrl+Z` / `Cmd+Z`: Undo
  - `Ctrl+Y` / `Ctrl+Shift+Z`: Redo
  - Formatting: bold, italic, strikethrough, link, inline code, lists, blockquote and headings (see [Keyboard Shortcuts](#keyboard-shortcuts)); customizable
- **Lightweight and self-contained**
- Built-in toolbar button titles/tooltips are in English.

## Demo

You can run the `index.html` file in your browser to see a live demonstration of the editor.  
Or online here: [demo](https://celsowm.github.io/markdown-wysiwyg/)

## NPM / ES Modules

Install the editor and its Markdown parser peer dependency:

```bash
npm install @celsowm/markdown-wysiwyg marked
```

Then import the editor and stylesheet:

```js
import MarkdownWYSIWYG from '@celsowm/markdown-wysiwyg';
import '@celsowm/markdown-wysiwyg/dist/editor.css';

const editor = new MarkdownWYSIWYG('myMarkdownEditor', {
  initialValue: '## Hello from ESM'
});
```

A named export is also available:

```js
import { MarkdownWYSIWYG } from '@celsowm/markdown-wysiwyg';
```

## Installation / Setup

**Include CSS:**

```html
<link rel="stylesheet" href="dist/editor.css">
```

**Include JavaScript:**

```html
<!-- Dependency: Marked.js -->
<script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"></script>

<!-- Editor Script -->
<script src="dist/editor.js"></script>
```

**Create an HTML Container:**

```html
<div id="myMarkdownEditor"></div>
```

**Initialize via JavaScript:**

```html
<script>
document.addEventListener('DOMContentLoaded', () => {
  const editor = new MarkdownWYSIWYG('myMarkdownEditor', {
    initialValue: "## Hello World!\n\nThis is **Markdown** content.",
    onUpdate: (markdownContent) => {
      console.log("Updated content:", markdownContent);
    }
  });
});
</script>
```

## Options

| Option             | Type     | Default | Description                              |
|--------------------|----------|---------|------------------------------------------|
| initialValue       | string   | ''      | The initial Markdown content to load.    |
| showToolbar        | boolean  | true    | Whether to display the toolbar.          |
| buttons            | array    | default | Custom toolbar button list.              |
| onUpdate           | function | null    | Callback triggered on content change.    |
| initialMode        | string   | 'wysiwyg' | Starting mode: `'wysiwyg'` or `'markdown'`. |
| tableGridMaxRows   | number   | 10      | Max rows in the insert table selector grid. |
| tableGridMaxCols   | number   | 10      | Max columns in the insert table selector grid. |
| theme              | string   | 'light' | Color theme: `'light'`, `'dark'` or `'auto'` (follows `prefers-color-scheme`). |
| shortcuts          | object \| false | {}  | Extra or overridden keyboard shortcuts, merged over the defaults. Map a key combination to a toolbar button id or an editor command; `null` disables one; `false` disables all formatting shortcuts (undo/redo stay). |

## Public Methods

- `getValue()`: Returns the current Markdown content as string.
- `setValue(markdownString, isInitialSetup)`: Sets the content of the editor. Public calls trigger `onUpdate`; internal initial setup does not.
- `switchToMode(mode)`: Switches mode: `'wysiwyg'` or `'markdown'`.
- `setTheme(theme)`: Switches the color theme at runtime: `'light'`, `'dark'` or `'auto'`.
- `destroy()`: Destroys the editor and cleans up listeners.

## Keyboard Shortcuts

`Mod` is <kbd>Ctrl</kbd> on Windows/Linux and <kbd>Cmd</kbd> on macOS. Shortcuts work in both WYSIWYG and Markdown modes.

| Shortcut | Action |
|----------|--------|
| `Mod+B` / `Mod+I` | Bold / Italic |
| `Mod+Shift+X` | Strikethrough |
| `Mod+K` | Link |
| `Mod+E` | Inline code |
| `Mod+Shift+7` / `Mod+Shift+8` | Ordered / unordered list |
| `Mod+Shift+9` | Blockquote |
| `Mod+Alt+1` … `Mod+Alt+3` | Heading 1 to 3 |
| `Mod+Alt+0` | Back to paragraph |
| `Mod+Z` / `Mod+Y` / `Mod+Shift+Z` | Undo / redo |

Customize them with the `shortcuts` option. Values are a toolbar button id (`bold`, `italic`, `strikethrough`, `link`, `inlinecode`, `codeblock`, `ul`, `ol`, `indent`, `outdent`, `blockquote`, `hr`...) or an editor command (`undo`, `redo`, `paragraph`, `heading1`, `heading2`, `heading3`):

```js
new MarkdownWYSIWYG('editor', {
  shortcuts: {
    'Mod+Shift+C': 'codeblock', // add
    'Mod+E': null               // disable
  }
});
```

A shortcut whose button is not in the toolbar is left to the browser. Toolbar buttons expose their shortcuts through `aria-keyshortcuts` for screen readers.

## Theming

The editor ships a light (default) and a dark theme. Menus, the table picker and
the image dialog follow the same theme.

```js
const editor = new MarkdownWYSIWYG('myEditor', { theme: 'dark' });
editor.setTheme('auto'); // follow the operating system
```

Every color is a CSS custom property on `.md-wysiwyg-editor-wrapper`, so you can
match your app without overriding selectors:

```css
.md-wysiwyg-editor-wrapper[data-theme="dark"] {
  --mdw-bg: #0f172a;
  --mdw-accent: #38bdf8;
}
```

Available variables: `--mdw-bg`, `--mdw-surface`, `--mdw-subtle`, `--mdw-border`,
`--mdw-border-strong`, `--mdw-hover`, `--mdw-hover-border`, `--mdw-text`,
`--mdw-text-muted`, `--mdw-text-faint`, `--mdw-accent`, `--mdw-accent-strong`,
`--mdw-accent-soft`, `--mdw-accent-softer`, `--mdw-on-accent`, `--mdw-link`,
`--mdw-rule`, `--mdw-drop-bg`, `--mdw-shadow`, `--mdw-focus-ring`.

## CDN Usage

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/celsowm/markdown-wysiwyg/dist/editor.css" />
<script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"></script>
<script src="https://cdn.jsdelivr.net/gh/celsowm/markdown-wysiwyg@latest/dist/editor.js"></script>
```

## HTML → Markdown Conversion

The `_htmlToMarkdown` function (and helpers) recursively convert HTML from the visual editor into valid Markdown:

- Converts tags like `<b>`, `<em>`, `<h1>`, `<ul>`, `<table>`, `<code>`, etc.
- Detects code blocks and inline code
- Properly formats nested lists and blockquotes
- Escapes special characters (`|`, `_`, etc.)
- Handles `<th>` vs `<td>` to produce proper Markdown tables

## Contributing

Contributions are welcome!

1. Fork the repo  
2. Create a feature branch  
3. Commit and push  
4. Open a pull request

### Running the tests

The regression suite drives the editor in a real browser (Playwright + Chromium), against both
builds (`dist/editor.esm.js` and `dist/editor.js`). It also runs on every pull request.

```bash
npm install
npx playwright install chromium
npm test
```

It covers the public API, Markdown round trips, every toolbar button in both modes, undo/redo,
lists, tables, images, keyboard shortcuts and themes. The light theme is compared against the
computed styles of v1.0.10 (`test/baseline/light-theme.json`), so any visual change shows up as a
failing test.

## License

MIT License. See `LICENSE` file for details.
