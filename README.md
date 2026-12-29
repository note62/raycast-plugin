# Note62 for Raycast

Search and open your [Note62](https://github.com/note62/note62) notes, capture tasks and thoughts, check habits, and write journal entries without leaving the keyboard.

You need the Note62 app on the same Mac, in a version whose settings have **Clients with Their Own Token**, and the app has to run while you use the extension.

## Setup

1. Open Note62 and open a vault.
2. In the settings of Note62, under **Agent**, turn on **Enable MCP Server for External Agents**.
3. Under **Clients with Their Own Token**, type `Raycast` and click **Add**.
4. Click **Copy Token** and paste the token into the settings of the extension. Change the port only if you changed it in Note62 (the default is 47262).

To write from Raycast too, turn on **Agent may write through MCP** in the same place. The switch also applies to the agent in Note62 and to your other external agents. For journals there is one more permission, see [Journals](#journals).

## Commands

| Command           | What it does                                                                           |
| ----------------- | -------------------------------------------------------------------------------------- |
| Search Notes      | Finds notes by their name, aliases and text, with a preview of the match               |
| Recent Notes      | The notes you edited last, the newest first                                            |
| Favorites         | Your favorites, in the order of the app                                                |
| Tasks             | Overdue and today's tasks, and the other views of tasks in the menu next to the search |
| Habits            | Your habits with their goal, progress and state                                        |
| New Note          | Writes a note into the Inbox                                                           |
| New Task          | Adds a task with a due date, a priority and tags                                       |
| Quick Capture     | Adds a thought to the quick note                                                       |
| Open Daily Note   | Opens the note of today, or creates it first                                           |
| New Journal Entry | Writes a new entry into one of your journals                                           |

Enter opens the note in Note62. A note that has no ID yet has no link and cannot be opened from Raycast; Note62 gives it one with its next change.

## Widgets

Raycast 2.16 or newer shows them in Root Search. Add them in Manage Widgets.

| Widget             | What it shows                                            | A click                                      |
| ------------------ | -------------------------------------------------------- | -------------------------------------------- |
| Tasks for Today    | The overdue tasks first, then the ones for today         | opens the note of the task                   |
| Habits             | Your habits as rings, the ones that wait for today first | checks today; a checked habit opens its note |
| Favorites          | Your favorites, in the order of the app                  | opens the note                               |
| Recent Notes       | The notes you edited last                                | opens the note                               |
| Summary of the Day | How many tasks are for today, overdue and done today     | opens Tasks                                  |
| Daily Note         | Whether the note of today exists                         | opens it, or creates it and opens it         |

A widget changes nothing when it loads. When Note62 is not running or the token is not valid, the card says so and Enter leads to the fix.

Only two clicks write: checking a habit and creating the daily note. A failed write says why and the card shows what is really saved.

## Writing

Besides the commands above, Tasks can complete a task or move it to tomorrow, and Habits can check today or undo it. Writing needs to be allowed in Note62, see [Setup](#setup).

- A write is sent once and is never repeated by itself. After a failure what you typed stays in the form.
- When Note62 keeps a change as a proposal, it says that the change waits for your approval: it is not saved yet.

## Journals

New Journal Entry adds an entry to a journal and never changes one that is there. Note62 shows Raycast only the journals that agents may read. To write into the others too, turn on **Journals: Names and New Entries** for Raycast in the settings of Note62, under Agent. Raycast then learns the names of all journals, also of the closed and locked ones, but it can never read those.

An entry of a locked journal is stored encrypted. When Note62 cannot do that, it says so and nothing is written. Unlike the other forms, this one has no draft: text you did not save is gone when you close the window, so it never stays readable on the disk.

## AI tools

Raycast AI can search and read notes, list tasks, habits and journals, add a note, a task or a journal entry, and complete a task. Every tool that writes asks for your confirmation first. The answers of these tools, including the text of notes and the names of journals, go to the AI model that Raycast uses, so use them only for what you are willing to send there. A change that waits for your approval in Note62 is reported as waiting, not as saved.

## Privacy

- The extension talks only to Note62 on the same Mac, at `127.0.0.1`. It reads neither the files of the vault nor its index. The one exception to staying on the Mac is Raycast AI: what the AI tools answer goes to its model.
- Locked notes and excluded folders are never in the answers of Note62.
- The token is kept by Raycast as a password. What a command shows is only in memory while it is open; the extension writes none of it to the disk. Raycast can keep a text you have typed into a form and not sent as a draft, except a journal entry.
- **Widgets are different:** Raycast keeps the last card of each widget on the disk to show it right away. A card has the names of notes or the texts of tasks, never the text of a note. It is replaced at the next refresh (5 to 15 minutes), also when Note62 does not answer. If you do not want that, do not add the widget.
- The preview shows plain text, so an image or a link in a note loads nothing from the web.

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
