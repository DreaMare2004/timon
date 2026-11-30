---
title: Team pack
sidebar_position: 11.5
---

A team pack ships a ready-made team of agents: their identity, their instructions, their skills, the MCP servers and routines they use. It installs like any plugin. When a person turns it on, Timon asks where the team goes, shows every agent, and creates them through the [agent import](../usage/import-agents.md#add-a-team). Nothing is written before the person has seen it.

The template is `examples/plugin-team` ([cookbook](examples.md#team)): an editor, a writer and a proofreader in one team.

## The package

```json
{
  "name": "@someone/team-writing",
  "version": "1.0.0",
  "license": "MIT",
  "files": ["team.json", "README.md", "SIGNATURE"],
  "timon": {
    "id": "team-writing",
    "apiVersion": 21,
    "kind": "team",
    "label": "Writing team",
    "description": "An editor, a writer and a proofreader.",
    "author": "Someone",
    "permissions": [],
    "team": { "manifest": "team.json" },
    "license": { "required": false }
  }
}
```

- `kind: "team"` needs `apiVersion: 21` or later. An older Timon refuses the package instead of installing a plugin that does nothing.
- `team.manifest` names the team document, a file of the package: no `..`, no absolute path, no drive, and no link that leads out of the package. List it in `files`, or the package ships without it.
- A team occupies no slot. `team` without a `team` block is refused, and so is a `team` block under another kind.

## The team document

The team document is a `timon-agent-import` v1 document, the format the agent import reads from every source. One format for imports and packs: what you learn writing one serves the other.

```json
{
  "format": "timon-agent-import",
  "version": 1,
  "source": { "app": "timon" },
  "agents": [
    {
      "key": "editor",
      "displayName": "Editor",
      "title": "Chief editor",
      "soul": "Who the agent is: becomes its SOUL.md.",
      "instructions": "How it works: becomes its system prompt.",
      "hints": { "role": "reviewer" },
      "skills": [{ "id": "team-writing-house-style", "content": "---\nname: team-writing-house-style\ndescription: …\n---\n\n# House style\n…" }],
      "mcpServers": [{ "name": "style-reference", "transport": "http", "url": "https://mcp.example.com/style", "secretNames": ["STYLE_TOKEN"] }],
      "routines": [{ "name": "Weekly planning", "instruction": "…", "schedule": { "kind": "weekly", "days": ["mon"], "time": "09:00" }, "enabledInSource": true }],
      "sourceRef": "editor"
    }
  ],
  "groups": [{ "key": "writing", "name": "Writing team", "members": ["editor"] }]
}
```

Every object is strict: an unknown field is refused, not ignored. `key` is the base of the agent's name (lowercase letters, digits and dashes); `sourceRef` is its stable identity, the one an update of the pack finds the agent by. Keep both once the pack is shared. A group becomes a team with the same members. An agent may also carry `directives`, identity documents (`docs`), `memories` and an `avatar` (PNG, JPEG, WebP or GIF, inline).

A problem in the document is reported with the path of the first field at fault (`agents.0.hints.cwd`), never with its value.

## The pack rules

A pack is shared with people who have never met its author, so Timon holds it to rules stricter than an import's:

| Field | In a team pack |
|---|---|
| `routines` | created **off**, whatever `enabledInSource` says; the person turns them on |
| `mcpServers` | `http` only, created **off**; a `stdio` server, which runs a program, is shown and never created |
| `skills` | text only: `allowed-tools` is removed, a skill with companion files or code is left out |
| `hints.cwd`, any path | refused: a pack carries no folder, the agents work in the project they are installed in |
| `hints.backend`, `hints.model` | shown as a suggestion, never applied: the agents use the person's own defaults |
| `hints.role` | proposed; the person may change it |
| `memories` | brought or left out with one box the person ticks; its default is **Import memories by default** |
| secrets | names only (`secretNames`), listed as "to provide" once the team is installed; a value never travels |

Every agent starts in the default permission mode, with no extra folder and no privileged configuration. Write the texts (soul, instructions, skills) knowing the person reads them all on the preview before installing.

### Limits

| What | Limit |
|---|---|
| Team document | 10 MiB, UTF-8 |
| Agents | 1 to 100, keys and `sourceRef`s unique |
| Per agent | 200 skills (1 MiB each), 64 MCP servers, 64 routines, 256 memories, 32 identity documents |
| Avatar | about 2 MiB once decoded |
| Secret names | 64 per list |

## Pure and combined packs

A **pure** team pack is data: `kind: "team"` alone, no `main`, no `client`, no `exports`, and an empty `permissions`. Admission refuses any of them, naming the field. It runs nothing on the daemon or in the browser.

A **combined** pack also ships code: `"kind": ["team", "page"]` is a team that works with a page it brings, and the same holds for a widget or any other kind but `bundle`. The code part follows the rules of every plugin: a signature, its permissions shown on the install sheet and granted there. `team` with `bundle` is refused.

## A pack inside a bundle

A [bundle](bundle.md) may list a team pack among its children, in `contains` and `dependencies` like any child: the other way to ship a team with plugins of its own. The team pack stays a plugin of its own. Its team is installed when the person adds it: **Agents › Add a team › Teams already installed**, or `timon team install`.

## Check and sign

```bash
timon plugin check ./team-writing
timon plugin sign ./team-writing
```

`timon plugin check` applies the admission rules to the folder, the team document included, so you find a mistake before you share the pack: a document missing from `files`, an invalid or unknown field, a working folder (`hints.cwd`), code or permissions in a pure pack. What only the preview reports (a `stdio` server, a skill with files) is left out at install, with a note under the agent. The missing signature stays a warning until you sign. Signing works as for every plugin ([Publishing](publishing.md#sign-the-final-contents)); add `"SIGNATURE"` to `files` first.

### What an unsigned pack does

A **pure** pack (`kind` is `team` alone) is data only, so unsigned it does not wait for developer mode:

- it installs and loads with developer mode off. Its install sheet says it is **Unsigned**, with a warning: its author is not verified, it holds no code, and its texts should be read before it is installed. The sheet asks no extra confirmation and shows no developer-mode block;
- what it creates stays under your control: the assistant shows every text before anything is written, MCP servers and routines are created switched off, and its agents start in the default permission mode;
- a licence with a fixed plugin composition still refuses it;
- a pack whose files no longer match its `SIGNATURE` is altered, and always refused.

A pack that combines `team` with another kind (a page, for instance) ships code: unsigned, it is treated like any unsigned plugin and **loads only in developer mode** (`developer.unsignedPlugins`, or **Settings › Plugins › Developer mode**, see [Testing](testing.md)). Not loaded, it is not active, and the assistant cannot read its team.

A pure pack ships no code, but its texts are what its agents will read: signing is what tells the person who wrote them.

## Export agents as a pack

Agents that already work well on your machine can become a pack: **Export** on the Agents page with **Team pack**, or from a terminal:

```bash
timon agent export --pack --id team-writing --label "Writing team" --team writing --dry-run
timon agent export --pack --id team-writing --label "Writing team" --team writing --out team-writing.zip
```

`--agents A,B`, `--team ID` or `--all` picks the agents; `--description`, `--author` and `--version` fill the manifest. Working folders, absolute paths and conversation history never leave; memories (`--memories`), identity documents other than `SOUL.md` (`--identity-docs`) and secret names (`--secret-names`) leave only when you ask. `--dry-run` lists what would leave this machine and writes nothing. The archive is an unsigned pure pack: check it, then sign it before you share it.

## How a person installs it

See [Add a team](../usage/import-agents.md#add-a-team) for the person's side: the assistant, another project, an update, a removal.
