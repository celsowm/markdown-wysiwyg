import { test, expect } from './fixtures.js';
import { readFile, writeFile } from 'node:fs/promises';

const BASELINE = new URL('./baseline/light-theme.json', import.meta.url);
const CONTENT = [
    '# Title', 'Text with **bold**, *italic*, `code` and a [link](https://example.com).',
    '> quote', '```\nblock\n```', '---', '| A | B |\n| --- | --- |\n| 1 | 2 |',
].join('\n\n');

const PROPERTIES = [
    'color', 'background-color', 'border-top-color', 'border-bottom-color', 'border-top-width',
    'border-radius', 'box-shadow', 'font-family', 'font-size', 'font-weight', 'padding-top',
    'padding-left', 'opacity', 'outline-color',
];

/** Computed styles of every part of the UI, opened one by one. */
async function snapshot(editor, page) {
    const read = (selectors) => page.evaluate(({ selectors, properties }) => {
        const out = {};
        for (const selector of selectors) {
            const element = document.querySelector(`#editor ${selector}`);
            if (!element) { out[selector] = null; continue; }
            const style = getComputedStyle(element);
            out[selector] = Object.fromEntries(properties.map((p) => [p, style.getPropertyValue(p)]));
        }
        return out;
    }, { selectors, properties: PROPERTIES });

    await editor.create({ initialValue: CONTENT });
    const styles = await read([
        '.md-wysiwyg-editor-wrapper', '.md-toolbar', '.md-toolbar-button', '.md-toolbar-separator',
        '.md-editor-content-area', '.md-editable-area', '.md-editable-area h1', '.md-editable-area strong',
        '.md-editable-area code', '.md-editable-area a', '.md-editable-area blockquote', '.md-editable-area pre',
        '.md-editable-area hr', '.md-editable-area th', '.md-editable-area td', '.md-tabs',
        '.md-tab-button.active', '.md-tab-button:not(.active)',
    ]);
    await editor.select('bold');
    Object.assign(styles, await read(['.md-toolbar-button-bold.active']));
    await editor.clickButton('heading');
    Object.assign(styles, await read(['.md-heading-menu', '.md-heading-menu-item']));
    await page.keyboard.press('Escape');
    await editor.caretAtEnd();
    await editor.clickButton('table');
    await page.hover('#editor .md-table-grid-cell[data-row="1"][data-col="1"]');
    Object.assign(styles, await read([
        '.md-table-grid-selector', '.md-table-grid-cell.highlighted', '.md-table-grid-cell:not(.highlighted)',
        '.md-table-grid-label',
    ]));
    await page.keyboard.press('Escape');
    await page.click('#editor .md-editable-area td');
    Object.assign(styles, await read(['.md-contextual-table-toolbar', '.md-contextual-table-toolbar-button']));
    await editor.clickButton('image');
    Object.assign(styles, await read([
        '.md-image-dialog', '.md-image-dialog-heading', '.md-image-dialog-label', '.md-image-dialog-input',
        '.md-image-dialog-button:not(.md-image-dialog-button-primary)', '.md-image-dialog-button-primary',
    ]));
    await page.click('#editor .md-image-dialog-button:not(.md-image-dialog-button-primary)');
    await editor.toMarkdownTab();
    Object.assign(styles, await read(['.md-markdown-area', '.md-markdown-line-numbers']));
    return styles;
}

test.describe('themes', () => {
    test('light theme (default) looks exactly as in v1.0.10', async ({ editor, page, build }) => {
        const styles = await snapshot(editor, page);
        if (process.env.UPDATE_LIGHT_BASELINE && build === 'esm') {
            await writeFile(BASELINE, `${JSON.stringify(styles, null, 2)}\n`);
        }
        const baseline = JSON.parse(await readFile(BASELINE, 'utf8'));
        expect(styles).toEqual(baseline);
    });

    test("theme: 'light' is the same as the default", { tag: '@new' }, async ({ editor, page }) => {
        await page.evaluate(() => {
            const original = window.MarkdownWYSIWYG;
            window.MarkdownWYSIWYG = function (id, options) { return new original(id, { ...options, theme: 'light' }); };
        });
        const baseline = JSON.parse(await readFile(BASELINE, 'utf8'));
        expect(await snapshot(editor, page)).toEqual(baseline);
    });

    test("theme: 'dark' darkens the editor, its menus and dialogs", { tag: '@new' }, async ({ editor, page }) => {
        await page.evaluate(() => {
            const original = window.MarkdownWYSIWYG;
            window.MarkdownWYSIWYG = function (id, options) { return new original(id, { ...options, theme: 'dark' }); };
        });
        const styles = await snapshot(editor, page);
        const isDark = (color) => {
            const [r, g, b] = color.match(/\d+/g).map(Number);
            return (0.2126 * r + 0.7152 * g + 0.0722 * b) < 80;
        };
        for (const part of ['.md-toolbar', '.md-editable-area', '.md-markdown-area', '.md-heading-menu',
            '.md-table-grid-selector', '.md-contextual-table-toolbar', '.md-image-dialog', '.md-image-dialog-input']) {
            expect(isDark(styles[part]['background-color']), `${part} background`).toBe(true);
            expect(isDark(styles[part].color), `${part} text`).toBe(false);
        }
        await expect(page.locator('#editor .md-wysiwyg-editor-wrapper')).toHaveAttribute('data-theme', 'dark');
    });

    test("theme: 'auto' follows the operating system", { tag: '@new' }, async ({ editor, page }) => {
        await editor.create({ theme: 'auto' });
        const background = () => page.locator('#editor .md-editable-area').evaluate((el) => getComputedStyle(el).backgroundColor);
        await page.emulateMedia({ colorScheme: 'light' });
        const light = await background();
        await page.emulateMedia({ colorScheme: 'dark' });
        const dark = await background();
        expect(light).toBe('rgb(255, 255, 255)');
        expect(dark).not.toBe(light);
    });

    test('setTheme switches at runtime and keeps the content', { tag: '@new' }, async ({ editor, page }) => {
        await editor.create({ initialValue: 'keep me' });
        const wrapper = page.locator('#editor .md-wysiwyg-editor-wrapper');
        await expect(wrapper).toHaveAttribute('data-theme', 'light');
        await editor.call('setTheme', 'dark');
        await expect(wrapper).toHaveAttribute('data-theme', 'dark');
        await editor.call('setTheme', 'nonsense');
        await expect(wrapper).toHaveAttribute('data-theme', 'light');
        expect(await editor.value()).toBe('keep me');
    });
});
