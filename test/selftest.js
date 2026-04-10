const assert = require('assert/strict');
const path = require('path');

const {
  cleanMarkdownText,
  extractHeaderCommentText,
  extractReadmeSummary,
  normalizeCommentText,
  parseExternalTsvText,
  truncateVisibleText
} = require('../dist/pure/commentText');
const {
  normalizeFileVisibilityConfig,
  shouldShowWorkspaceFile,
  defaultVisibleExtensions
} = require('../dist/pure/fileVisibility');
const { hasVisibleTreeContent } = require('../dist/pure/treeVisibility');
const { buildExtensionSettingsQuery } = require('../dist/pure/settings');
const { chooseCommentText } = require('../dist/pure/commentSelection');

const tests = [];

function test(name, fn) {
  tests.push({ name, fn });
}

test('truncateVisibleText trims by visible characters without ellipsis', () => {
  assert.equal(truncateVisibleText('abcdefg', 4), 'abcd');
  assert.equal(truncateVisibleText('abcdef', 8), 'abcdef');
});

test('parseExternalTsvText keeps later definitions and ignores comments', () => {
  const map = parseExternalTsvText([
    '# comment',
    'src\tSource folder',
    'src\tSource override',
    'src/api\tAPI layer'
  ].join('\n'));

  assert.equal(map.get('src'), 'Source override');
  assert.equal(map.get('src/api'), 'API layer');
  assert.equal(map.size, 2);
});

test('chooseCommentText respects source priority', () => {
  const result = chooseCommentText(['external-tsv', 'header-comment', 'readme'], {
    readme: 'README note',
    'header-comment': 'Header note'
  });

  assert.equal(result, 'Header note');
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

test('normalizeFileVisibilityConfig defaults to the expanded extension set', () => {
  assert.deepEqual(normalizeFileVisibilityConfig(undefined), {
    visibleExtensions: [...defaultVisibleExtensions]
  });
});

test('normalizeFileVisibilityConfig keeps selected file types from checkboxes', () => {
  assert.deepEqual(normalizeFileVisibilityConfig({
    java: true,
    cpp: true,
    ts: false,
    yml: true
  }), {
    visibleExtensions: ['java', 'cpp', 'yml']
  });
});

test('normalizeFileVisibilityConfig allows hiding all file types', () => {
  assert.deepEqual(normalizeFileVisibilityConfig({
    java: false,
    ts: false,
    yml: false
  }), {
    visibleExtensions: []
  });
});

test('shouldShowWorkspaceFile respects expanded file families', () => {
  const visibility = {
    visibleExtensions: [...defaultVisibleExtensions]
  };

  assert.equal(
    shouldShowWorkspaceFile('D:/work/src/Main.java', visibility),
    true
  );

  assert.equal(
    shouldShowWorkspaceFile('D:/work/src/build.gradle.kts', visibility),
    true
  );

  assert.equal(
    shouldShowWorkspaceFile('D:/work/src/main.cpp', visibility),
    true
  );

  assert.equal(
    shouldShowWorkspaceFile('D:/work/src/main.mm', visibility),
    true
  );

  assert.equal(
    shouldShowWorkspaceFile('D:/work/src/app.py', visibility),
    true
  );

  assert.equal(
    shouldShowWorkspaceFile('D:/work/src/index.vue', visibility),
    true
  );

  assert.equal(
    shouldShowWorkspaceFile('D:/work/src/App.tsx', visibility),
    true
  );

  assert.equal(
    shouldShowWorkspaceFile('D:/work/src/query.sql', visibility),
    true
  );

  assert.equal(
    shouldShowWorkspaceFile('D:/work/src/config.yml', visibility),
    true
  );

  assert.equal(
    shouldShowWorkspaceFile('D:/work/src/notes.md', visibility),
    false
  );
});

test('hasVisibleTreeContent hides directories without visible files', async () => {
  const root = path.join('D:\\work');
  const src = path.join(root, 'src');

  const tree = new Map([
    [root, [
      { name: 'src', kind: 'directory' }
    ]],
    [src, [
      { name: 'notes.md', kind: 'file' }
    ]]
  ]);

  const result = await hasVisibleTreeContent(
    root,
    root,
    {
      fileVisibility: { visibleExtensions: ['vue', 'ts', 'css'] },
      exclude: []
    },
    async (fsPath) => tree.get(fsPath)
  );

  assert.equal(result, false);
});

test('hasVisibleTreeContent keeps parent directories with visible descendants', async () => {
  const root = path.join('D:\\work');
  const src = path.join(root, 'src');
  const nested = path.join(src, 'nested');

  const tree = new Map([
    [root, [
      { name: 'src', kind: 'directory' }
    ]],
    [src, [
      { name: 'nested', kind: 'directory' }
    ]],
    [nested, [
      { name: 'App.vue', kind: 'file' }
    ]]
  ]);

  const result = await hasVisibleTreeContent(
    root,
    root,
    {
      fileVisibility: { visibleExtensions: ['vue', 'ts', 'css'] },
      exclude: []
    },
    async (fsPath) => tree.get(fsPath)
  );

  assert.equal(result, true);
});

test('buildExtensionSettingsQuery targets the extension id', () => {
  assert.equal(
    buildExtensionSettingsQuery('show-comment.show-comment-vscode'),
    '@ext:show-comment.show-comment-vscode'
  );
});

(async () => {
  let failures = 0;

  for (const entry of tests) {
    try {
      await entry.fn();
      console.log(`ok - ${entry.name}`);
    } catch (error) {
      failures += 1;
      console.error(`not ok - ${entry.name}`);
      console.error(error);
    }
  }

  if (failures > 0) {
    process.exitCode = 1;
    console.error(`Failed ${failures} test(s).`);
  } else {
    console.log(`Passed ${tests.length} test(s).`);
  }
})();
