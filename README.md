# Note62 for Raycast

Open your [Note62](https://github.com/note62/note62) notes without leaving the keyboard.

> [!NOTE]
> The extension is in development and not in the Raycast Store yet. It needs a version of Note62 with the structured interface (`interfaceVersion` 1), which is being added to the app.

## Commands

| Command      | What it does                                |
| ------------ | ------------------------------------------- |
| Recent Notes | The notes you edited last, the newest first |
| Favorites    | Your favorites, in the order of the app     |

Enter opens the note in Note62. A note that has no ID yet has no link and cannot be opened from Raycast; Note62 gives it one with its next change.

For now the commands only read. Search, tasks and habits come next, then writing.

## Setup

1. Open Note62 on this Mac and open a vault.
2. In the settings of Note62, under Agent, turn on the MCP server and create a token for Raycast.
3. Paste the token into the settings of the extension. Change the port only if you changed it in Note62 (the default is 47262).

## Privacy

- The extension talks only to Note62 on the same Mac, at `127.0.0.1`. It reads neither the files of the vault nor its index.
- Locked notes and excluded folders are never in the answers of Note62.
- The token is kept by Raycast as a password. Notes are only in memory while a command is open; the extension writes none of them to the disk.

## Development

You need Node.js 22.22 or newer.

```sh
npm ci --ignore-scripts
npm run build   # into dist/, also checks the types
npm run lint    # also checks the manifest at raycast.com
npm test
```

`npm run build` always writes into `dist/`. Without `-o`, `ray build` writes into the extensions of the Raycast on your Mac. `npm run dev` adds the extension to Raycast and opens it.

- `src/lib/client.ts` is the only code that talks to Note62: one stateless `tools/call` for each request.
- `src/lib/shapes.ts` is the only file that knows the shapes of the answers.
- The tests run against a small server in the test, never against Note62, and use made-up data only.

## License

The code is under the [MIT license](LICENSE). The name Note62 and the icon (`assets/icon.png`) are not covered by it.
