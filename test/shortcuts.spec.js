import { test, expect } from './fixtures.js';

// Select "palavra" in "palavra teste", press the keys.
const DEFAULTS = {
    'Control+b': '**palavra** teste',
    'Control+i': '*palavra* teste',
    'Control+Shift+KeyX': '~~palavra~~ teste',
    'Control+k': '[palavra](https://example.com) teste',
    'Control+e': '`palavra` teste',
    'Control+Shift+Digit8': '- palavra teste',
    'Control+Shift+Digit7': '1. palavra teste',
    'Control+Shift+Digit9': '> palavra teste',
    'Control+Alt+Digit1': '# palavra teste',
    'Control+Alt+Digit2': '## palavra teste',
    'Control+Alt+Digit3': '### palavra teste',
    'Meta+b': '**palavra** teste',
};

test.describe('keyboard shortcuts', { tag: '@new' }, () => {
    test.beforeEach(({ page }) => {
        page.on('dialog', (dialog) => dialog.accept('https://example.com'));
    });

    for (const mode of ['wysiwyg', 'markdown']) {
        test.describe(`${mode} mode`, () => {
            for (const [keys, expected] of Object.entries(DEFAULTS)) {
                test(keys, async ({ editor, page }) => {
                    await editor.create({ initialValue: 'palavra teste', initialMode: mode });
                    await editor.select('palavra');
                    await page.keyboard.press(keys);
                    await expect.poll(() => editor.value()).toBe(expected);
                });
            }

            test('Ctrl+Alt+0 turns a heading back into a paragraph', async ({ editor, page }) => {
                await editor.create({ initialValue: '## palavra teste', initialMode: mode });
                await editor.select('palavra');
                await page.keyboard.press('Control+Alt+Digit0');
                expect(await editor.value()).toBe('palavra teste');
            });

            test('formatting by shortcut can be undone and redone', async ({ editor, page }) => {
                await editor.create({ initialValue: 'palavra teste', initialMode: mode });
                await editor.select('palavra');
                await page.keyboard.press('Control+b');
                await page.keyboard.press('Control+z');
                expect(await editor.value()).toBe('palavra teste');
                await page.keyboard.press('Control+Shift+KeyZ');
                expect(await editor.value()).toBe('**palavra** teste');
            });

            test('works with Caps Lock on (uppercase key)', async ({ editor }) => {
                await editor.create({ initialValue: 'palavra teste', initialMode: mode });
                await editor.select('palavra');
                expect(await editor.dispatchKey({ key: 'B', code: 'KeyB', ctrlKey: true })).toBe(true);
                expect(await editor.value()).toBe('**palavra** teste');
            });

            test('non-Latin layouts use the physical key', async ({ editor }) => {
                await editor.create({ initialValue: 'palavra teste', initialMode: mode });
                await editor.select('palavra');
                await editor.dispatchKey({ key: 'и', code: 'KeyB', ctrlKey: true });
                expect(await editor.value()).toBe('**palavra** teste');
            });
        });
    }

    test('AltGr (Ctrl+Alt on Windows) types characters, never a shortcut', async ({ editor }) => {
        await editor.create({ initialValue: 'palavra', initialMode: 'markdown' });
        await editor.caretAtEnd();
        const prevented = await editor.dispatchKey({ key: '}', code: 'Digit0', ctrlKey: true, altKey: true, modifierAltGraph: true });
        expect(prevented).toBe(false);
        expect(await editor.value()).toBe('palavra');
    });

    test('IME composition never triggers a shortcut', async ({ editor }) => {
        await editor.create({ initialValue: 'palavra', initialMode: 'markdown' });
        await editor.select('palavra');
        expect(await editor.dispatchKey({ key: 'b', code: 'KeyB', ctrlKey: true, isComposing: true })).toBe(false);
        expect(await editor.value()).toBe('palavra');
    });

    test('the shortcuts option adds, overrides and disables', async ({ editor, page }) => {
        await editor.create({
            initialValue: 'palavra teste',
            initialMode: 'markdown',
            shortcuts: { 'ctrl+shift+b': 'bold', 'Mod+B': null, 'Mod+Shift+C': 'codeblock' },
        });
        await editor.select('palavra');
        expect(await editor.dispatchKey({ key: 'b', code: 'KeyB', ctrlKey: true })).toBe(false);
        expect(await editor.value()).toBe('palavra teste');
        await page.keyboard.press('Control+Shift+KeyB');
        expect(await editor.value()).toBe('**palavra** teste');
        await editor.select('teste');
        await page.keyboard.press('Control+Shift+KeyC');
        expect(await editor.value()).toContain('```\nteste\n```');
    });

    test('shortcuts: false turns formatting off but keeps undo/redo', async ({ editor, page }) => {
        await editor.create({ initialValue: 'abc', initialMode: 'markdown', shortcuts: false });
        await editor.select('abc');
        expect(await editor.dispatchKey({ key: 'b', code: 'KeyB', ctrlKey: true })).toBe(false);
        await editor.caretAtEnd();
        await page.keyboard.type('d');
        await page.keyboard.press('Control+z');
        expect(await editor.value()).toBe('abc');
    });

    test('a shortcut whose button is not in the toolbar is left to the browser', async ({ editor }) => {
        await editor.create({
            initialMode: 'markdown',
            buttons: [{ id: 'italic', label: 'I', title: 'Italic', execCommand: 'italic', type: 'inline', mdPrefix: '*', mdSuffix: '*' }],
        });
        expect(await editor.dispatchKey({ key: 'b', code: 'KeyB', ctrlKey: true })).toBe(false);
    });

    test('invalid combinations and targets are ignored', async ({ editor }) => {
        await editor.create({ initialMode: 'markdown', shortcuts: { 'Ctrl+Q': 'constructor', 'Hyper+B': 'bold', '': 'bold' } });
        expect(await editor.dispatchKey({ key: 'q', code: 'KeyQ', ctrlKey: true })).toBe(false);
    });

    test('toolbar buttons announce their shortcuts; titles stay the same', async ({ editor, page }) => {
        await editor.create();
        await expect(page.locator('#editor .md-toolbar-button-bold')).toHaveAttribute('aria-keyshortcuts', 'Control+B');
        await expect(page.locator('#editor .md-toolbar-button-ol')).toHaveAttribute('aria-keyshortcuts', 'Control+Shift+7');
        await expect(page.locator('#editor .md-toolbar-button-bold')).toHaveAttribute('title', 'Bold');
        await expect(page.locator('#editor .md-toolbar-button-table')).not.toHaveAttribute('aria-keyshortcuts', /.*/);
    });
});
