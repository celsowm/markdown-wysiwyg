import { test as base, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ORIGIN = 'http://mdw.test';

// Files served to the test page; nothing is fetched from the network.
const FILES = {
    '/dist/editor.css': 'dist/editor.css',
    '/dist/editor.esm.js': 'dist/editor.esm.js',
    '/dist/editor.js': 'dist/editor.js',
    '/marked.esm.js': 'node_modules/marked/lib/marked.esm.js',
    '/marked.umd.js': 'node_modules/marked/lib/marked.umd.js',
};

const LOADERS = {
    esm: `<script type="importmap">{ "imports": { "marked": "/marked.esm.js" } }</script>
<script type="module">
import { MarkdownWYSIWYG } from '/dist/editor.esm.js';
window.MarkdownWYSIWYG = MarkdownWYSIWYG;
window.ready = true;
</script>`,
    umd: `<script src="/marked.umd.js"></script>
<script src="/dist/editor.js"></script>
<script>window.MarkdownWYSIWYG = MarkdownWYSIWYG; window.ready = true;</script>`,
};

const testPage = (build) => `<!DOCTYPE html>
<html><head><meta charset="utf-8"><link rel="stylesheet" href="/dist/editor.css">
<style>*, *::before, *::after { transition: none !important; animation: none !important; }</style>${LOADERS[build]}</head>
<body><div id="editor" style="width: 760px"></div><div id="other" style="width: 760px"></div></body></html>`;

/** Small driver so the specs read as user actions. */
class Editor {
    constructor(page) {
        this.page = page;
    }

    /** Creates the editor; `onUpdate` calls are recorded in window.updates. */
    async create(options = {}, id = 'editor') {
        await this.page.evaluate(({ options, id }) => {
            window.updates = window.updates || [];
            const editor = new window.MarkdownWYSIWYG(id, {
                onUpdate: (markdown) => window.updates.push(markdown),
                ...options,
            });
            window.editors = window.editors || {};
            window.editors[id] = editor;
            window.ed = window.ed || editor;
        }, { options, id });
    }

    value() {
        return this.page.evaluate(() => window.ed.getValue());
    }

    updates() {
        return this.page.evaluate(() => window.updates);
    }

    call(method, ...args) {
        return this.page.evaluate(({ method, args }) => window.ed[method](...args), { method, args });
    }

    async toMarkdownTab() {
        await this.page.click('.md-tab-button >> nth=1');
    }

    async toWysiwygTab() {
        await this.page.click('.md-tab-button >> nth=0');
    }

    /** Selects the first occurrence of `text` in the current mode. */
    async select(text) {
        await this.page.evaluate((text) => {
            const ed = window.ed;
            if (ed.currentMode === 'markdown') {
                const area = ed.markdownArea;
                const start = area.value.indexOf(text);
                if (start < 0) throw new Error(`"${text}" not found in the Markdown area`);
                area.focus();
                area.setSelectionRange(start, start + text.length);
                return;
            }
            const walker = document.createTreeWalker(ed.editableArea, NodeFilter.SHOW_TEXT);
            for (let node = walker.nextNode(); node; node = walker.nextNode()) {
                const start = node.data.indexOf(text);
                if (start < 0) continue;
                const range = document.createRange();
                range.setStart(node, start);
                range.setEnd(node, start + text.length);
                ed.editableArea.focus();
                const selection = window.getSelection();
                selection.removeAllRanges();
                selection.addRange(range);
                return;
            }
            throw new Error(`"${text}" not found in the WYSIWYG area`);
        }, text);
    }

    /** Puts the caret at the end of the content in the current mode. */
    async caretAtEnd() {
        await this.page.evaluate(() => {
            const ed = window.ed;
            if (ed.currentMode === 'markdown') {
                const area = ed.markdownArea;
                area.focus();
                area.setSelectionRange(area.value.length, area.value.length);
                return;
            }
            ed.editableArea.focus();
            const range = document.createRange();
            range.selectNodeContents(ed.editableArea);
            range.collapse(false);
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
        });
    }

    async clickButton(id) {
        await this.page.click(`#editor .md-toolbar-button-${id}`);
    }

    /** Dispatches a synthetic keydown on the active area; returns whether it was prevented. */
    dispatchKey(init) {
        return this.page.evaluate((init) => {
            const ed = window.ed;
            const area = ed.currentMode === 'markdown' ? ed.markdownArea : ed.editableArea;
            const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
            area.dispatchEvent(event);
            return event.defaultPrevented;
        }, init);
    }
}

export const test = base.extend({
    build: ['esm', { option: true }],
    editor: async ({ page, build }, use) => {
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.route(`${ORIGIN}/**`, async (route) => {
            const { pathname } = new URL(route.request().url());
            if (pathname === '/') {
                return route.fulfill({ body: testPage(build), contentType: 'text/html' });
            }
            const file = FILES[pathname];
            if (!file) return route.fulfill({ status: 404 });
            const body = await readFile(path.join(ROOT, file));
            const contentType = file.endsWith('.css') ? 'text/css' : 'text/javascript';
            return route.fulfill({ body, contentType });
        });
        await page.goto(`${ORIGIN}/`);
        await page.waitForFunction(() => window.ready === true);
        await use(new Editor(page));
        expect(errors, 'uncaught errors on the page').toEqual([]);
    },
});

export { expect };
