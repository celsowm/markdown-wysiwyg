import { test, expect } from './fixtures.js';

for (const mode of ['wysiwyg', 'markdown']) {
    test.describe(`editing in ${mode} mode`, () => {
        test('typing calls onUpdate; Ctrl+Z / Ctrl+Y undo and redo', async ({ editor, page }) => {
            await editor.create({ initialValue: 'abc', initialMode: mode });
            await editor.caretAtEnd();
            await page.keyboard.type(' def');
            expect((await editor.value()).trim()).toBe('abc def');
            expect((await editor.updates()).at(-1).trim()).toBe('abc def');
            await page.keyboard.press('Control+z');
            expect(await editor.value()).toBe('abc de');
            await page.keyboard.press('Control+y');
            expect(await editor.value()).toBe('abc def');
            await page.keyboard.press('Control+z');
            await page.keyboard.press('Control+Shift+KeyZ');
            expect(await editor.value()).toBe('abc def');
        });

        test('Tab and Shift+Tab indent and outdent a list item', async ({ editor, page }) => {
            await editor.create({ initialValue: '- one\n- two', initialMode: mode });
            await editor.select('two');
            await page.keyboard.press('Tab');
            expect(await editor.value()).toBe('- one\n  - two');
            await page.keyboard.press('Shift+Tab');
            expect(await editor.value()).toBe('- one\n- two');
        });

        test('Tab outside a list inserts spaces instead of leaving the editor', async ({ editor, page }) => {
            await editor.create({ initialValue: 'abc', initialMode: mode });
            await editor.caretAtEnd();
            await page.keyboard.press('Tab');
            await page.keyboard.type('x');
            expect(await editor.value()).toMatch(/^abc\s+x$/);
        });
    });
}

test('Markdown mode shows one line number per line', async ({ editor, page }) => {
    await editor.create({ initialValue: 'a\nb\nc', initialMode: 'markdown' });
    await expect(page.locator('#editor .md-markdown-line-numbers')).toHaveText('123');
});
