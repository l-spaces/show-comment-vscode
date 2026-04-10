const assert = require('assert/strict');
const test = require('node:test');

const {
  cleanMarkdownText,
  extractHeaderCommentText,
  extractReadmeSummary,
  normalizeCommentText,
  parseExternalTsvText,
  truncateVisibleText
} = require('../dist/pure/commentText');
const { chooseCommentText } = require('../dist/pure/commentSelection');

test('truncateVisibleText trims by visible characters without ellipsis', () => {
  assert.equal(truncateVisibleText('用户控制器层', 4), '用户控制器');
  assert.equal(truncateVisibleText('abcdef', 8), 'abcdef');
});

test('parseExternalTsvText keeps later definitions and ignores comments', () => {
  const map = parseExternalTsvText([
    '# comment',
    'src\t源码目录',
    'src\t源码目录覆盖',
    'src/api\t接口定义'
  ].join('\n'));

  assert.equal(map.get('src'), '源码目录覆盖');
  assert.equal(map.get('src/api'), '接口定义');
  assert.equal(map.size, 2);
});

test('chooseCommentText respects source priority', () => {
  const result = chooseCommentText(['external-tsv', 'header-comment', 'readme'], {
    readme: 'README 注释',
    'header-comment': '头注释'
  });

  assert.equal(result, '头注释');
});

test('extractHeaderCommentText reads the first comment block only', () => {
  const header = extractHeaderCommentText([
    '/*',
    ' * User controller',
    ' * Handles user actions',
    ' */',
    '',
    'const value = 1;'
  ].join('\n'));

  assert.equal(header, 'User controller Handles user actions');
});

test('extractHeaderCommentText stops after fifty lines', () => {
  const lines = Array.from({ length: 50 }, (_, index) => `line ${index + 1}`);
  lines.push('// should not be read');

  assert.equal(extractHeaderCommentText(lines.join('\n')), undefined);
});

test('extractReadmeSummary prefers heading and otherwise uses the first paragraph', () => {
  assert.equal(
    extractReadmeSummary(['# Project Title', '', 'More text'].join('\n')),
    'Project Title'
  );

  assert.equal(
    extractReadmeSummary(['First line', 'Second line', '', 'Later text'].join('\n')),
    'First line Second line'
  );
});

test('normalizeCommentText and cleanMarkdownText collapse spacing and markdown markers', () => {
  assert.equal(normalizeCommentText('  hello   world \n  show  comment  '), 'hello world show comment');
  assert.equal(cleanMarkdownText('[Show](https://example.com) `Comment`'), 'Show Comment');
});
