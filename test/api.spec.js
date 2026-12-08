import { test, expect } from './fixtures.js';

test.describe('public API', () => {
    test('renders initialValue in WYSIWYG mode and returns it as Markdown', async ({ editor, page }) => {
        await editor.create({ initialValue: '# Title\n\nSome **bold** text.' });
        await expect(page.locator('#editor .md-editable-area h1')).toHaveText('Title');
        await expect(page.locator('#editor .md-editable-area strong')).toHaveText('bold');
        expect(await editor.value()).toBe('# Title\n\nSome **bold** text.');
    });

    test('initialMode "markdown" opens the Markdown tab with the source', async ({ editor, page }) => {
        await editor.create({ initialValue: '# Title', initialMode: 'markdown' });
        await expect(page.locator('#editor .md-markdown-area')).toBeVisible();
        await expect(page.locator('#editor .md-editable-area')).toBeHidden();
        await expect(page.locator('#editor .md-markdown-area')).toHaveValue('# Title');
    });

    test('setValue updates both modes and calls onUpdate; the initial value does not', async ({ editor, page }) => {
        await editor.create({ initialValue: 'start' });
        expect(await editor.updates()).toEqual([]);
        await editor.call('setValue', '## New');
        expect(await editor.updates()).toEqual(['## New']);
        await expect(page.locator('#editor .md-editable-area h2')).toHaveText('New');
        await editor.toMarkdownTab();
        await expect(page.locator('#editor .md-markdown-area')).toHaveValue('## New');
    });

    test('switching modes keeps the content in both directions', async ({ editor, page }) => {
        await editor.create({ initialValue: '- one\n- two' });
        await editor.call('switchToMode', 'markdown');
        await expect(page.locator('#editor .md-markdown-area')).toHaveValue('- one\n- two');
        await page.fill('#editor .md-markdown-area', '- one\n- two\n- three');
        await editor.call('switchToMode', 'wysiwyg');
        await expect(page.locator('#editor .md-editable-area li')).toHaveText(['one', 'two', 'three']);
        expect(await editor.value()).toBe('- one\n- two\n- three');
    });

    test('the tabs switch modes and mark the active one', async ({ editor, page }) => {
        await editor.create({ initialValue: 'text' });
        const tabs = page.locator('#editor .md-tab-button');
        await expect(tabs.nth(0)).toHaveClass(/active/);
        await editor.toMarkdownTab();
        await expect(tabs.nth(1)).toHaveClass(/active/);
        await expect(tabs.nth(0)).not.toHaveClass(/active/);
        await expect(page.locator('#editor .md-markdown-area')).toBeVisible();
    });

    test('showToolbar: false renders no toolbar and the editor still works', { tag: '@fix' }, async ({ editor, page }) => {
        await editor.create({ showToolbar: false, initialValue: 'palavra teste' });
        await expect(page.locator('#editor .md-toolbar')).toHaveCount(0);
        await expect(page.locator('#editor .md-editable-area')).toBeVisible();
        for (const mode of ['wysiwyg', 'markdown']) {
            await editor.call('switchToMode', mode);
            await editor.call('setValue', 'palavra teste');
            await editor.select('palavra');
            await page.keyboard.press('Control+b');
            expect(await editor.value()).toBe('**palavra** teste');
            await editor.caretAtEnd();
            await page.keyboard.type('!');
            expect(await editor.value()).toBe('**palavra** teste!');
        }
    });

    test('a custom buttons list renders only those buttons', async ({ editor, page }) => {
        await editor.create({
            buttons: [
                { id: 'bold', label: 'B', title: 'Bold', execCommand: 'bold', type: 'inline', mdPrefix: '**', mdSuffix: '**' },
                { id: 'separator' },
                { id: 'italic', label: 'I', title: 'Italic', execCommand: 'italic', type: 'inline', mdPrefix: '*', mdSuffix: '*' },
            ],
        });
        await expect(page.locator('#editor .md-toolbar-button')).toHaveCount(2);
        await expect(page.locator('#editor .md-toolbar-separator')).toHaveCount(1);
        await expect(page.locator('#editor .md-toolbar-button').first()).toHaveAttribute('title', 'Bold');
    });

    test('the default toolbar keeps its buttons, order and English titles', async ({ editor, page }) => {
        await editor.create();
        const titles = await page.locator('#editor .md-toolbar-button').evaluateAll((buttons) => buttons.map((b) => b.title));
        expect(titles).toEqual([
            'Headings', 'Bold', 'Italic', 'Strikethrough', 'Link', 'Inline Code', 'Code Block',
            'Unordered List', 'Ordered List', 'Outdent', 'Indent', 'Blockquote', 'Horizontal Rule',
            'Insert Image', 'Insert Table',
        ]);
    });

    test('throws a clear error when the host element does not exist', async ({ editor, page }) => {
        const message = await page.evaluate(() => {
            try {
                new window.MarkdownWYSIWYG('missing');
                return null;
            } catch (error) {
                return error.message;
            }
        });
        expect(message).toBe("Element with ID 'missing' not found.");
    });

    test('two editors on the same page are independent', async ({ editor, page }) => {
        await editor.create({ initialValue: 'first' }, 'editor');
        await editor.create({ initialValue: 'second' }, 'other');
        const values = await page.evaluate(() => [window.editors.editor.getValue(), window.editors.other.getValue()]);
        expect(values).toEqual(['first', 'second']);
        await page.evaluate(() => window.editors.other.setValue('changed'));
        expect(await editor.value()).toBe('first');
    });

    test('destroy removes the editor and its listeners', async ({ editor, page }) => {
        await editor.create({ initialValue: 'text' });
        await editor.call('destroy');
        await expect(page.locator('#editor .md-wysiwyg-editor-wrapper')).toHaveCount(0);
        await expect(page.locator('#editor')).toBeEmpty();
        // Global listeners are gone: clicking and pressing Escape must not throw.
        await page.mouse.click(5, 5);
        await page.keyboard.press('Escape');
    });
});
