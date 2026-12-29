---
title: opencode
sidebar_position: 11
---

Timon can run agents on **opencode**, the open-source coding agent. It drives the opencode CLI over the Agent Client Protocol; opencode keeps its own sign-in and provider keys, and Timon never sees or stores them.

## Set it up

Install OpenCode from its row on **Choose your AI**, or later from **Settings → AI models → Providers**. Timon installs and updates to **1.19.6** on Windows, macOS and Linux.

**Already using OpenCode 2.x?** Timon does not support it yet. Both versions use the same command, and 2.x does not load the rules Timon sets for some of its models. Timon leaves your copy alone. Choose another AI or continue without one. To keep both versions, use npm in a new, empty folder outside your projects and outside PATH:

```bash
npm install --prefix . opencode-ai@1.19.6
```

In **Settings → AI models → Providers → OpenCode → Program → Advanced settings**, save the absolute path to `node_modules/.bin/opencode` in that folder (`node_modules\.bin\opencode.cmd` on Windows). This selects the copy for Timon alone. Both versions may still share OpenCode settings and data.

### Manual setup without an existing copy

1. Install the CLI:

   ```bash
   npm install -g opencode-ai@1.19.6
   ```

2. Sign in to your own providers in a terminal, under the same OS account that runs Timon:

   ```bash
   opencode auth login
   ```

3. If you installed the CLI yourself, choose **Check again** in the provider's **Program** section. Timon refreshes the model selectors after an install or removal without a restart.

Timon looks for `opencode` on the service's PATH, in the npm and Homebrew folders, and in `~/.opencode/bin`, where opencode's own install script puts it; on Windows it also looks in the Scoop (`%USERPROFILE%\scoop\shims`) and Chocolatey (`%ProgramData%\chocolatey\bin`) folders.

If opencode does not appear, run `timon doctor`: it tells you whether the `opencode` binary was found. A CLI installed anywhere else may be missing from the service's PATH; set `host.binaries.opencode` to its absolute path in that case. If a mission stops with a sign-in message, run the command it names in a terminal on the machine that runs Timon, then retry.

## Models

The default model is **DeepSeek V4.1 Flash**, served by opencode. Choose another one for an agent in its editor. The list shown in the model picker comes from opencode itself, so it follows the providers you signed in to, and it is refreshed at most every 12 hours. Until the first answer, only the default model is listed.

Opening that list starts opencode briefly, which leaves one empty session in opencode's own history. A model change applies from the next mission or conversation, not in the middle of one.

If opencode does not take the model or thinking level a mission asks for, the mission still runs, and its thread says which model was asked, which one actually answers and why opencode refused it. opencode's own free models are the exception: see below.

### Free models

A mission on a free opencode model runs on **that model or not at all**. Left alone, opencode replaces a model it no longer offers with another free one, and some free models keep what they receive or train on it. When yours is withdrawn, the mission stops at its start, before anything is sent, and says so: choose another model for the agent, or connect another AI.

The free quota is opencode's, shared by all your agents on this machine. When it is used up, the reply ends with a message that says so, instead of waiting for hours: wait for it to come back, or connect another AI in **Settings → AI models**.

Models named `…-free` and Big Pickle always use the free rules. For other `opencode/…` models, Timon checks whether the mission has an OpenCode Zen key. A key granted to the agent through the vault counts. A key available only to the Timon service does not. Without a detectable key, Timon applies the free rules. With a key, your paid models keep their own settings.

## What agents can do

It depends on the model.

### On a free model

For `opencode/…-free` models and Big Pickle, open the agent editor and choose **Permissions** to change the mode. Check it when switching models. A previous **Bypass** selection still allows commands without approval. The editor cannot see the mission's Zen key, so for unmarked Zen models it shows the paid controls even when the mission applies the free rules.

Timon sets the rules:

- **Reads and writes in the agent's working folder** need no approval. In **Plan** and in the modes that ask before an edit, each write is submitted.
- **Commands, web pages, skills and MCP tools** show an Allow / Deny card. Three things pass without one: the agent's own question to you, the Timon tools every agent may call without asking, and the tools allowed by name to the agent or to that mission. A server whose name imitates Timon's still shows the card. When nobody watches the mission (a task, a routine), what would show a card is refused at once. **Bypass** allows everything without a card.
- **Web search** is opencode's own, needs no account, and sends the search terms to the service opencode uses. It shows a card, except where `WebSearch` is allowed by name: your main agent's first conversation has it when it needs to search for its first result. If your `opencode.json` denies `websearch`, the agent has no web search at all, and says so.
- **Anything outside the working folder** is refused to the file and search tools: a path with `..`, an absolute path, a link that leads out, and the rest of the Git repository when the agent works in a subfolder. There is no card for it. An agent's extra folders are outside too, and so are the files that come with a skill.
- **Files that make another program run something** are not editable: `.git`, `.opencode`, `opencode.json`. Neither patches nor sub-agents are available.
- **Reading `.env` files** requires approval unless a stricter rule blocks the read. Timon blocks the built-in content search (`grep`) because it skips file permissions. The agent can find files by name with `glob` and open them individually with `read`. It must open the file directly, even when a link points to a file inside the working folder.

Your own opencode rules, and the project's, still apply when they are stricter; none of them can loosen the above. Where your rules and the project's disagree on a detail, the refusal wins, so an exception may be lost. The rest of the project's opencode configuration (plugins, MCP servers, agents) is not loaded, nor are your own agents; of the instruction files, only the `AGENTS.md`, `CLAUDE.md` or `CONTEXT.md` of the working folder itself is read. If a project agent keeps its permissions in a Markdown file, Timon does not start the mission and names the file: move them to `opencode.json`.

**What this does not protect.** These rules are checked by opencode and by a Timon plugin inside it; they are not a sandbox. **A command you allow runs with your account's rights**: it can read your files and use the network, wherever they are. Read it before you allow it, and do not use **Bypass** with a free model on a machine that holds anything sensitive. Timon's [mission isolation](mission-isolation.md) adds a limit of the operating system's on Linux and macOS: a command cannot write outside the folders of the mission, but it can still read most of your home folder. There is no such isolation on Windows. Whatever the agent reads is sent to the free model's provider: do not give it confidential files.

The first free mission can take up to a minute to start if you have an opencode configuration of your own but never used a plugin with it: opencode then installs a package it needs, once.

### On any other model

**opencode decides its own tool permissions.** Timon shows no Allow / Deny card for it and cannot restrict what it does inside your project. opencode refuses, for example, a write outside the project folder on its own, without asking. The agent editor flags this with a "manages its own permissions" badge and greys out the permission mode, which opencode ignores; **Auto**, which hands each action to the CLI's own judge, is not offered, and an opencode agent set to Auto shows **Accept edits**. To change what opencode may do, edit the `permission` key of its `opencode.json` configuration file (see opencode's documentation on permissions). Choose opencode for an agent you are comfortable letting work with opencode's own rules.

Replies stream into the chat, tool calls appear with their results, and the model's reasoning shows as a collapsed **Reasoning** block. **Stop** in a chat ends the current turn and keeps the conversation; the next message continues in the same opencode session, including after Timon restarts. Timon's own tools (Kanban, questions, missions, memory) and the MCP servers configured for the agent, stdio or HTTP, reach opencode.

**Compacting a conversation** and its summary when you switch it to another model run on the agent's own model, as does Dreaming for an opencode agent: Timon starts opencode for a short session with none of Timon's tools, then stops it. Each run leaves one session in opencode's own history. opencode decides its own tool permissions there too, as in a mission. Conversation titles are not generated with opencode: Timon uses another of your backends, or keeps the first message as the title.

These short sessions do not trust the project's `opencode.json`, which an agent could have written: a provider declared there only keeps its model names, an address on this machine and a key written out in full. A local model keeps working. A provider on another machine, or one whose key is written `{env:…}` or `{file:…}`, belongs in your global `~/.config/opencode/opencode.json`: if the project's file points a provider elsewhere, the compaction fails in seconds and the daemon log names the provider, rather than sending the conversation to another one.

## Where missions keep opencode's cache

opencode's sign-in, configuration and sessions stay where your own opencode keeps them. Its cache (the models list, the packages of its providers, the tools it downloads) and its state (its locks, recent models, prompt history) go to a folder of Timon's data folder instead, one per opencode profile: inside the [mission fence](mission-isolation.md) your home folder is read-only, and opencode could neither take its locks nor install a provider it had not used yet. The first mission therefore downloads the models list again, and the prompts of missions no longer appear in the history of the opencode you use in a terminal.

## Limitations

- **Permissions are opencode's, except on a free model.** No Allow / Deny cards, and the agent's permission mode does not narrow what opencode may do: set them in the `permission` key of `opencode.json`.
- **No live model switch.** A model change applies from the next session.
- **No quota gauge.** Timon does not display your remaining usage with opencode's providers.
- **Not yet tried on every setup.** Windows and macOS installs in particular have had little testing; report what you see.
