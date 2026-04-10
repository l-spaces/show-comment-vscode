<p align="center">
  <img src="./assets/logo.png" alt="Show Comment logo" width="180" />
</p>

<h1 align="center">Show Comment VsCode</h1>

<p align="center">
  <img src="https://img.shields.io/badge/VS%20Code-1.85%2B-007ACC" alt="VS Code" />
  <img src="https://img.shields.io/badge/license-MIT-green" alt="License" />
</p>

<p align="center">
  🚀 A VS Code extension that shows file and folder comments in the Explorer.
</p>

<p align="center">
  <a href="./README.md">中文文档</a> · <a href="./README.en-US.md">English Docs</a>
</p>
## Overview

`Show Comment VsCode` adds a tree view to the VS Code Explorer. It automatically collects file descriptions, directory descriptions, and external comment configuration from the workspace, then renders them as a tree.

It is a good fit for documentation-driven repositories, where directory structure, file notes, and comment metadata should stay visible inside the editor.

## ✨ Features

- 🧭 Supports three comment sources and resolves them by configurable priority
- 🗂️ Supports `.show-comment.tree.tsv` in the workspace root
- 📝 Reads comments from file headers
- 📘 Reads `README.md` inside a directory as its description
- 🔎 Controls which file types are shown in the tree
- 🙈 Automatically hides directories without visible content
- ✂️ Truncates tree node titles and shows the full comment on hover
- 🔄 Provides refresh and settings commands

## 📦 Installation

### Option 1: VS Code Marketplace installation (recommended)

- Search for [show-comment-vscode](https://marketplace.visualstudio.com/items?itemName=show-comment-vscode.show-comment-vscode) in the VS Code Marketplace
- Click Install

### Option 2: Offline installation

- Download the `.vsix` file from [GitHub Releases](https://github.com/l-spaces/show-comment-vscode/releases)
- Open the Command Palette in VS Code with `Ctrl+Shift+P`
- Run `Extensions: Install from VSIX...`
- Select the downloaded `.vsix` file to install it

## ⚙️ Configuration

Search for `Show Comment` in VS Code settings to find these options:

- `showComment.enabled`
  - Enables or disables the tree view
  - Default: `true`
- `showComment.maxDisplayLength`
  - Maximum number of visible characters shown in the tree
  - Default: `8`
- `showComment.commentSourceOrder`
  - Priority order for comment sources
  - Default: `["external-tsv", "header-comment", "readme"]`
- `showComment.exclude`
  - Path segments or glob patterns to ignore
  - Default: `[".git", "node_modules", "dist", "out", "target"]`
- `showComment.showTooltip`
  - Shows the full comment on hover
  - Default: `true`
- `showComment.fileVisibility`
  - Controls which file extensions appear in the tree, with common source and config suffixes enabled by default
  - Default: all supported extensions (`java`, `kt`, `kts`, `groovy`, `scala`, `c`, `cpp`, `py`, `go`, `rs`, `rb`, `html`, `vue`, `js`, `ts`, `php`, `sql`, `yaml`, etc.)

## 🧩 Comment Sources

The extension resolves comments in this order:

1. `.show-comment.tree.tsv` in the workspace root
2. File header comments
3. `README.md` inside a directory

### `.show-comment.tree.tsv`

Each line uses this format:

```text
relative-path<TAB>comment text
```

Example:

```text
src	source directory
src/components	component directory
src/components/Button.vue	button component
```

Rules:

- Use paths relative to the workspace root
- `.` and `./` both refer to the root directory
- Empty lines are ignored
- Lines starting with `#` are ignored
- If the same path is defined multiple times, the later value overrides the earlier one

### File header comments

The extension reads the first 50 lines of a file and recognizes these comment styles:

- `/* ... */`
- `<!-- ... -->`
- `// ...`
- `# ...`
- `-- ...`

Rules:

- Only the first continuous comment block is read
- Shebang lines are skipped, for example `#!/usr/bin/env node`
- If no recognizable header comment exists, no comment is shown

### Directory `README.md`

If a directory contains `README.md`, the extension tries to extract a description:

- The first heading is preferred
- If there is no heading, the first paragraph is used as a summary
- Markdown syntax is stripped before display

## 🔧 Development

### Common commands

```bash
pnpm install
pnpm compile
pnpm test
pnpm run package:vsix
```

### Repository structure

- `src/`: extension source
- `dist/`: build output
- `test/`: test scripts
- `.vscode/`: local debugging configuration

### Run tests

```bash
pnpm test
```

### Package release

```bash
pnpm run package:vsix
```

The packaged artifact is generated in the repository root.

## 🙌 Support

If you run into issues, or if you have a better way to present comments, feel free to open an issue or submit a PR.

## 🛠️ License

MIT
