import { test, expect } from './fixtures.js';

// Markdown -> editor -> Markdown must give the same document back.
const ROUND_TRIP = {
    headings: '# Title\n\n## Sub\n\n### Third',
    'inline formatting': 'Some **bold**, *italic*, ~~strike~~ and `code`.',
    link: 'A [link](https://example.com) here.',
    image: '![alt text](https://example.com/a.png)',
    'unordered list': '- one\n- two\n- three',
    'ordered list': '1. one\n2. two\n3. three',
    'nested list': '- one\n  - inner\n- two',
    blockquote: '> quoted text',
    'code block with language': '```js\nconst a = 1;\n```',
    'horizontal rule': 'before\n\n---\n\nafter',
    table: '| A | B |\n| --- | --- |\n| 1 | 2 |',
    paragraphs: 'first paragraph\n\nsecond paragraph',
};

test.describe('Markdown round trip', () => {
    for (const [name, markdown] of Object.entries(ROUND_TRIP)) {
        test(name, async ({ editor }) => {
            await editor.create();
            await editor.call('setValue', markdown);
            expect(await editor.value()).toBe(markdown);
            // And through the Markdown tab and back.
            await editor.toMarkdownTab();
            expect(await editor.value()).toBe(markdown);
            await editor.toWysiwygTab();
            expect(await editor.value()).toBe(markdown);
        });
    }

    test('nested lists written with 4 spaces come back with 2', async ({ editor }) => {
        await editor.create({ initialValue: '- one\n    - inner\n- two' });
        expect(await editor.value()).toBe('- one\n  - inner\n- two');
    });

    test('renders each element as HTML in the WYSIWYG area', async ({ editor, page }) => {
        await editor.create({ initialValue: Object.values(ROUND_TRIP).join('\n\n') });
        const area = page.locator('#editor .md-editable-area');
        for (const selector of ['h1', 'h2', 'h3', 'strong', 'em', 'del', 'code', 'a[href="https://example.com"]',
            'img[alt="alt text"]', 'ul li', 'ol li', 'blockquote', 'pre code', 'hr', 'table th', 'table td']) {
            await expect(area.locator(selector).first(), selector).toBeAttached();
        }
    });
});
