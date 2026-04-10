# Show Comment

Show Comment is a VS Code extension that adds a custom Explorer tree view for file and folder comments.

## Development

```bash
pnpm install
pnpm compile
pnpm test
pnpm run package:vsix
```

## Behavior

- External TSV comments come from `.show-comment.tree.tsv`
- Header comments are read from the first 50 lines of a file
- Folder comments come from the folder `README.md`
- File visibility is controlled by `showComment.fileVisibility`
- Tree labels show at most 8 visible characters
- Hover tooltips show the full comment text

## Packaging

- Run `pnpm run package:vsix` to produce a `.vsix` package in the project root

## Settings

- `showComment.fileVisibility`: choose which file extensions are shown in the tree
