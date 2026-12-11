import { test, expect } from './fixtures.js';

const MODES = ['wysiwyg', 'markdown'];

// Select "palavra" in "palavra teste" and click the button.
const WRAP = {
    bold: '**palavra** teste',
    italic: '*palavra* teste',
    strikethrough: '~~palavra~~ teste',
    inlinecode: '`palavra` teste',
    ul: '- palavra teste',
    ol: '1. palavra teste',
    blockquote: '> palavra teste',
};

test.describe('toolbar buttons', () => {
    for (const mode of MODES) {
        test.describe(`${mode} mode`, () => {
            for (const [id, expected] of Object.entries(WRAP)) {
                test(id, async ({ editor }) => {
                    await editor.create({ initialValue: 'palavra teste', initialMode: mode });
                    await editor.select('palavra');
                    await editor.clickButton(id);
                    expect(await editor.value()).toBe(expected);
                });
            }

            test('codeblock wraps the selection in a fenced block', async ({ editor }) => {
                await editor.create({ initialValue: 'palavra teste', initialMode: mode });
                await editor.select('palavra');
                await editor.clickButton('codeblock');
                const value = await editor.value();
                expect(value).toContain('```\npalavra\n```');
                expect(value).toContain('teste');
            });

            test('hr replaces the selection with a horizontal rule', async ({ editor }) => {
                await editor.create({ initialValue: 'palavra teste', initialMode: mode });
                await editor.select('palavra');
                await editor.clickButton('hr');
                const value = await editor.value();
                expect(value).toMatch(/^---\n\n ?teste$/);
            });

            test('headings menu applies a level and goes back to paragraph', async ({ editor, page }) => {
                await editor.create({ initialValue: 'palavra teste', initialMode: mode });
                await editor.select('palavra');
                await editor.clickButton('heading');
                await expect(page.locator('#editor .md-heading-menu')).toBeVisible();
                await page.click('#editor .md-heading-menu-item[data-level="2"]');
                expect(await editor.value()).toBe('## palavra teste');
                await expect(page.locator('#editor .md-heading-menu')).toBeHidden();
                await editor.select('palavra');
                await editor.clickButton('heading');
                await page.click('#editor .md-heading-menu-item[data-level="0"]');
                expect(await editor.value()).toBe('palavra teste');
            });

            test('headings menu closes with Escape', async ({ editor, page }) => {
                await editor.create({ initialValue: 'palavra', initialMode: mode });
                await editor.select('palavra');
                await editor.clickButton('heading');
                await page.keyboard.press('Escape');
                await expect(page.locator('#editor .md-heading-menu')).toBeHidden();
            });

            test('link asks for the URL', async ({ editor, page }) => {
                page.once('dialog', (dialog) => dialog.accept('https://example.com'));
                await editor.create({ initialValue: 'palavra teste', initialMode: mode });
                await editor.select('palavra');
                await editor.clickButton('link');
                await expect.poll(() => editor.value()).toBe('[palavra](https://example.com) teste');
            });

            test('cancelling the link prompt changes nothing', async ({ editor, page }) => {
                page.once('dialog', (dialog) => dialog.dismiss());
                await editor.create({ initialValue: 'palavra teste', initialMode: mode });
                await editor.select('palavra');
                await editor.clickButton('link');
                expect(await editor.value()).toBe('palavra teste');
            });

            test('table grid inserts a table of the chosen size', async ({ editor, page }) => {
                await editor.create({ initialValue: 'texto', initialMode: mode });
                await editor.caretAtEnd();
                await editor.clickButton('table');
                await expect(page.locator('#editor .md-table-grid-selector')).toBeVisible();
                await page.hover('#editor .md-table-grid-cell[data-row="2"][data-col="3"]');
                await expect(page.locator('#editor .md-table-grid-label')).toHaveText('3 x 4');
                await page.click('#editor .md-table-grid-cell[data-row="2"][data-col="3"]');
                const value = await editor.value();
                expect(value).toContain('texto');
                expect(value).toContain('| Header 1 | Header 2 | Header 3 | Header 4 |\n| --- | --- | --- | --- |');
                // Header + 2 body rows.
                expect(value.trim().split('\n').filter((line) => line.startsWith('|'))).toHaveLength(4);
            });

            test('image dialog inserts an image with alt text', async ({ editor, page }) => {
                await editor.create({ initialValue: 'texto', initialMode: mode });
                await editor.caretAtEnd();
                await editor.clickButton('image');
                await expect(page.locator('#editor .md-image-dialog')).toBeVisible();
                await page.fill('#editor .md-image-dialog-input >> nth=0', 'https://example.com/a.png');
                await page.fill('#editor .md-image-dialog-input >> nth=1', 'Alt');
                await page.click('#editor .md-image-dialog-button-primary');
                await expect(page.locator('#editor .md-image-dialog')).toBeHidden();
                expect((await editor.value()).trim()).toBe('texto\n\n![Alt](https://example.com/a.png)');
            });

            test('image dialog Cancel inserts nothing', async ({ editor, page }) => {
                await editor.create({ initialValue: 'texto', initialMode: mode });
                await editor.caretAtEnd();
                await editor.clickButton('image');
                await page.click('#editor .md-image-dialog-button:not(.md-image-dialog-button-primary)');
                await expect(page.locator('#editor .md-image-dialog')).toBeHidden();
                expect(await editor.value()).toBe('texto');
            });
        });
    }

    test('the bold button is active while the caret is in bold text', async ({ editor, page }) => {
        await editor.create({ initialValue: 'a **bold** b' });
        await editor.select('old');
        await expect(page.locator('#editor .md-toolbar-button-bold')).toHaveClass(/active/);
        await expect(page.locator('#editor .md-toolbar-button-italic')).not.toHaveClass(/active/);
    });

    test('dropping an image file inserts it as a data URL', async ({ editor, page }) => {
        await editor.create({ initialValue: 'texto' });
        await editor.caretAtEnd();
        await page.evaluate(() => {
            const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0));
            const data = new DataTransfer();
            data.items.add(new File([png], 'dot.png', { type: 'image/png' }));
            window.ed.editableArea.dispatchEvent(new DragEvent('drop', { dataTransfer: data, bubbles: true, cancelable: true, clientX: 10, clientY: 10 }));
        });
        await expect.poll(() => editor.value()).toMatch(/^texto\n\n!\[dot\.png\]\(data:image\/png;base64,iVBOR/);
    });
});
