<p align="center">
  <a href="https://timon-ai.com/"><picture><source media="(prefers-reduced-motion: reduce)" srcset=".github/assets/readme/hero-still.webp"><img align="top" width="808" src=".github/assets/readme/hero.webp" alt="Timon. Ship while you sleep. A meerkat in a hoodie stands behind four furry agents at night."></picture></a>
</p>

<h3 align="center">Your AI agent team, running on your own machine.</h3>

<p align="center">
  Timon is an open-source workstation for coding agents. Claude Code, Codex, Copilot, Grok and others
  plan, code, review and merge side by side. You approve the plan and keep the last word.
</p>

<p align="center">
  <a href="#quick-start"><img align="top" height="60" src=".github/assets/readme/btn-download.webp" alt="Download"></a><a href="https://docs.timon-ai.com/"><img align="top" height="60" src=".github/assets/readme/btn-docs.webp" alt="Docs"></a><a href="https://timon-ai.com/"><img align="top" height="60" src=".github/assets/readme/btn-website.webp" alt="Website"></a><a href="https://timon-ai.com/go/discord"><img align="top" height="60" src=".github/assets/readme/btn-discord.webp" alt="Discord"></a>
</p>

<p align="center">
  <a href="https://github.com/ai-timon/timon/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/ai-timon/timon?style=flat&amp;color=fdd0a6&amp;labelColor=2a2130"></a>
  <a href="https://github.com/ai-timon/timon/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/ai-timon/timon/total?style=flat&amp;color=fdd0a6&amp;labelColor=2a2130"></a>
  <a href="https://www.star-history.com/#ai-timon/timon&amp;Date"><img alt="Stars" src="https://img.shields.io/github/stars/ai-timon/timon?style=flat&amp;color=fdd0a6&amp;labelColor=2a2130"></a>
  <a href="LICENSING.md"><img alt="License: AGPL-3.0 with a plugin exception" src="https://img.shields.io/badge/license-AGPL--3.0-fdd0a6?style=flat&amp;labelColor=2a2130"></a>
</p>

<p align="center">
  <img align="top" width="808" src=".github/assets/demo/orchestrator.webp" alt="Screen recording of Timon. A request becomes a plan, you pick a model for each role, and three tasks land on the Kanban board.">
</p>

<p align="center"><strong>Bring the AI you already use.</strong> Your subscriptions, your own endpoint or a local model.</p>

<p align="center">
  <a href="https://docs.timon-ai.com/installation/first-run"><picture><source media="(max-width: 700px)" srcset=".github/assets/readme/providers-mobile.webp"><img align="top" width="808" src=".github/assets/readme/providers.webp" alt="Claude Code, Codex, GitHub Copilot, Grok, opencode, Pi, Kimi, Ollama and Hermes"></picture></a>
</p>

<p align="center">
  <img align="absmiddle" height="52" src=".github/assets/nvidia-inception-program-badge.svg" alt="NVIDIA Inception Program">&nbsp;&nbsp; Timon&nbsp;is&nbsp;a&nbsp;member&nbsp;of&nbsp;NVIDIA&nbsp;Inception.
</p>

## Quick start

**1. Install Timon.** On macOS and Linux:

```bash
curl -fsSL https://timon-ai.com/install.sh | sh
```

On Windows, in PowerShell:

```powershell
irm https://timon-ai.com/install.ps1 | iex
```

Or download the desktop app:

<p align="center">
  <a href="https://timon-ai.com/go/download/windows"><img align="top" width="269" src=".github/assets/readme/os-windows.webp" alt="Download for Windows 10 or later, x64"></a><a href="https://timon-ai.com/go/download/macos"><img align="top" width="269" src=".github/assets/readme/os-macos.webp" alt="Download for macOS 13.5 or later, Apple silicon"></a><a href="https://timon-ai.com/go/download/linux"><img align="top" width="269" src=".github/assets/readme/os-linux.webp" alt="Download the AppImage for Linux x64"></a>
</p>

**2. Connect an AI.** Open Timon and [sign in to one agent CLI](https://docs.timon-ai.com/installation/first-run): `claude`, `codex`, `copilot`, `grok`, `opencode`, `pi`, `hermes-acp` or `agy`.

**3. Give your first job.** Pick a project folder and write to your orchestrator:

> Show me how this project is organized, where its tests live and how to run them. Leave the files untouched.

<details>
<summary><strong>Intel Mac, ARM64, Debian packages and requirements</strong></summary>
<br>

| System | [Requirements](https://docs.timon-ai.com/installation/requirements) | Packages |
| --- | --- | --- |
| [Windows](https://docs.timon-ai.com/installation/windows) | 10 or later, x64 | Installer |
| [macOS](https://docs.timon-ai.com/installation/macos) | 13.5 or later, Apple silicon or Intel | DMG, PKG |
| [Linux](https://docs.timon-ai.com/installation/linux) | x64 or ARM64, glibc 2.28 or later | AppImage, deb |

Every package is on the [release page](https://github.com/ai-timon/timon/releases/latest). They include Node.js 24. Worktrees need Git, and the Windows installer adds it when it is missing.

The one-line installer picks the package for your system, then checks its size and checksum against Timon's signed release list before installing anything.

</details>

<details>
<summary><strong>On a server, or from source</strong></summary>
<br>

On a [server without a screen](https://docs.timon-ai.com/installation/headless-server), the one-line installer sets up the background service. To do it by hand:

```bash
timon service install --dry-run   # show what will be installed
timon service install
timon init                        # create your account
```

Then set up [remote access](https://docs.timon-ai.com/installation/remote-access) to reach it from your laptop or phone.

To run the daemon and the web app from a clone of this repository, follow [GETTING-STARTED.md](GETTING-STARTED.md).

</details>

<details>
<summary><strong>Check your setup</strong></summary>
<br>

```bash
timon doctor     # check the service, the backends and the paths
timon backends   # list the agent CLIs Timon found
```

Still stuck? See [troubleshooting](https://docs.timon-ai.com/installation/troubleshooting) or ask on [Discord](https://timon-ai.com/go/discord). The [installation guide](https://docs.timon-ai.com/installation/overview) also covers [updates](https://docs.timon-ai.com/installation/upgrading).

</details>

## Meet your team

Talk to the orchestrator in plain words. It hands each part of the job to the right agent, called a [TIM](https://docs.timon-ai.com/usage/bots). Every TIM has its own role, model, tools, skills and memory.

<p align="center">
  <a href="https://docs.timon-ai.com/usage/agents"><picture><source media="(max-width: 700px)" srcset=".github/assets/readme/team-mobile.webp"><img align="top" width="808" src=".github/assets/readme/team.webp" alt="Six roles. Orchestrator: plans the job, dispatches the tasks and flags what needs you. Coder: works in its own Git worktree, runs the checks, commits step by step. Reviewer: reads the diff with another model and sends it back if needed. Merger: checks the approved work, then lands the branch. Researcher: digs through the code and the web, turns an idea into a brief. Ops: handles dependencies, clean-ups and release notes."></picture></a>
</p>

<p align="center">Rename them, <a href="https://docs.timon-ai.com/usage/agents">add your own roles</a> or <a href="https://docs.timon-ai.com/usage/import-agents">import the agents you already have</a>.</p>

## Features

<p align="center">
  <a href="https://docs.timon-ai.com/usage/kanban#let-an-agent-plan-the-work"><picture><source media="(max-width: 700px)" srcset=".github/assets/readme/plan-mobile.webp"><img align="top" width="808" src=".github/assets/readme/plan.webp" alt="Describe the job, approve the plan. The orchestrator splits your request into parts and shows them on one screen, with a model and a fallback for each. You launch, it dispatches."></picture></a><a href="https://docs.timon-ai.com/usage/kanban#choose-the-pipeline"><img align="top" width="404" src=".github/assets/readme/review.webp" alt="One model writes, another one reviews. Every task gets its own Git worktree, then moves through review and merge."></a><a href="https://docs.timon-ai.com/usage/agents#skills-and-tools"><img align="top" width="404" src=".github/assets/readme/control.webp" alt="You keep the last word. Agents ask with buttons, and can wait for your go before a command runs."></a><a href="https://docs.timon-ai.com/usage/triggers"><img align="top" width="404" src=".github/assets/readme/night.webp" alt="Ship while you sleep. Line up a series for tonight. Schedules, webhooks and events start the rest."></a><a href="https://docs.timon-ai.com/usage/settings#providers-and-fallback-choices"><img align="top" width="404" src=".github/assets/readme/fallback.webp" alt="Never out of quota. When one subscription hits its limit, the task moves on to the backup model you chose."></a><a href="https://docs.timon-ai.com/usage/missions#several-conversations-side-by-side"><img align="top" width="404" src=".github/assets/readme/multichat.webp" alt="Nine agents, one screen. Live conversations side by side, each framed in the colour of its project."></a><a href="https://docs.timon-ai.com/usage/brain"><img align="top" width="404" src=".github/assets/readme/memory.webp" alt="It remembers how you work. A rule learned once reaches the next mission. Your Markdown notes stay within reach."></a><a href="https://docs.timon-ai.com/installation/remote-access"><img align="top" width="404" src=".github/assets/readme/access.webp" alt="Close the window, it keeps going. Desktop, browser, phone, Telegram or CLI: same agents, same history."></a><a href="https://docs.timon-ai.com/usage/plugins-gallery"><img align="top" width="404" src=".github/assets/readme/plugins.webp" alt="Make it yours. Signed plugins install without a restart. Pick one from the Marketplace or write your own."></a>
</p>

### Everything in the box

<table>
  <tr>
    <td width="120" valign="top"><strong>Plan</strong></td>
    <td><a href="https://docs.timon-ai.com/usage/kanban">Kanban board</a> with dependencies, priorities and schedules. Plan a job on one screen and pick the models for each part.</td>
  </tr>
  <tr>
    <td valign="top"><strong>Review</strong></td>
    <td>Built-in or <a href="https://docs.timon-ai.com/usage/kanban#custom-pipelines">custom pipelines</a>, with human approval if you want it. Merge directly, keep a branch or <a href="https://docs.timon-ai.com/usage/pull-requests">open a pull request</a>.</td>
  </tr>
  <tr>
    <td valign="top"><strong>Control</strong></td>
    <td><a href="https://docs.timon-ai.com/usage/agents#skills-and-tools">Permissions per agent</a>, approval cards on CLIs that support them, a <a href="https://docs.timon-ai.com/usage/secrets">secrets vault</a> that keeps passwords out of the chat, and <a href="https://docs.timon-ai.com/usage/mission-isolation">mission isolation</a> on Linux and macOS.</td>
  </tr>
  <tr>
    <td valign="top"><strong>Automate</strong></td>
    <td>Routines, cron, <a href="https://docs.timon-ai.com/usage/triggers">webhooks and events</a>, plus visual <a href="https://docs.timon-ai.com/usage/workflows">workflows</a>. For night jobs, leave the machine awake.</td>
  </tr>
  <tr>
    <td valign="top"><strong>Models</strong></td>
    <td><a href="https://docs.timon-ai.com/usage/subscription-accounts">CLI subscriptions</a>, <a href="https://docs.timon-ai.com/usage/add-a-provider">compatible endpoints</a>, <a href="https://docs.timon-ai.com/usage/local-llm">local models</a> and the <a href="https://docs.timon-ai.com/plugins/providers#agents-from-the-acp-registry">ACP registry</a>. <a href="https://docs.timon-ai.com/usage/missions#changing-the-model-of-a-conversation">Switch model</a> mid-conversation.</td>
  </tr>
  <tr>
    <td valign="top"><strong>Memory</strong></td>
    <td>Rules for future missions, <a href="https://docs.timon-ai.com/usage/brain">local Markdown notes</a>, every turn and tool call on record. <a href="https://docs.timon-ai.com/usage/missions#what-state-a-mission-is-in">Resume</a> an interrupted session.</td>
  </tr>
  <tr>
    <td valign="top"><strong>Browser</strong></td>
    <td>A built-in browser with its own tabs for each mission. <a href="https://docs.timon-ai.com/usage/browser-annotations">Annotate a page</a>, or <a href="https://docs.timon-ai.com/usage/browser-recording">record a flow</a> once and an agent learns to replay it.</td>
  </tr>
  <tr>
    <td valign="top"><strong>Voice</strong></td>
    <td><a href="https://docs.timon-ai.com/usage/voice-dictation">Dictate a request</a> and hear the answer, hands free.</td>
  </tr>
  <tr>
    <td valign="top"><strong>Access</strong></td>
    <td>Desktop, <a href="https://docs.timon-ai.com/installation/remote-access">browser and phone</a>, Telegram, <a href="https://docs.timon-ai.com/usage/cli">CLI</a> and <a href="app/src/app/api/remote/openapi.json/route.ts">remote API</a>. The <a href="https://docs.timon-ai.com/installation/background">background service</a> runs on Windows, macOS and Linux.</td>
  </tr>
  <tr>
    <td valign="top"><strong>Extend</strong></td>
    <td><a href="https://docs.timon-ai.com/usage/plugins-gallery">Marketplace</a> of plugins, <a href="https://docs.timon-ai.com/usage/connectors">MCP connectors</a> and <a href="https://docs.timon-ai.com/usage/agents#skills">skills</a>. Missing an AI tool? Write a <a href="https://docs.timon-ai.com/plugins/providers">provider plugin</a>.</td>
  </tr>
</table>

<details>
<summary><strong>Watch four recordings of the real app</strong></summary>
<br>

**A task goes from code to review to merge**

<p align="center"><img width="808" src=".github/assets/demo/kanban.webp" alt="Kanban cards move from pending to in progress to done as the coder, reviewer and merger work"></p>

**An agent asks a question, then for permission**

<p align="center"><img width="808" src=".github/assets/demo/approvals.webp" alt="A question with two choices, then a card asking permission to run an npm command"></p>

**A routine and a night of scheduled tasks**

<p align="center"><img width="808" src=".github/assets/demo/night.webp" alt="A nightly dependency check, then tasks scheduled through the night on the board"></p>

**A new widget, a new theme and the installed plugins**

<p align="center"><img width="808" src=".github/assets/demo/plugins.webp" alt="A widget joins the cockpit, the interface switches to a light theme, then the plugins page opens"></p>

</details>

## How it works

A daemon runs in the background, under systemd, launchd or Windows Task Scheduler, and holds all the state. The apps are only windows onto it: close them and your agents keep working.

<p align="center">
  <a href="https://docs.timon-ai.com/usage/how-timon-works"><picture><source media="(max-width: 700px)" srcset=".github/assets/readme/architecture-mobile.webp"><img align="top" width="808" src=".github/assets/readme/architecture.webp" alt="The desktop app, the browser or phone, Telegram and the CLI all connect to the Timon daemon on your machine. The daemon runs missions, Kanban, triggers, memory, plugins and MCP tools on a Cordis kernel with SQLite. It drives agent CLIs, one Git worktree per coding task, your MCP servers and remote agents."></picture></a>
</p>

- **Modules.** The [Cordis kernel](orchestrator/src/kernel/) loads every feature as a [bundled plugin](orchestrator/src/plugins-bundled/).
- **Tools.** Agents can use [Timon's own MCP tools](https://docs.timon-ai.com/usage/agent-tools) and the MCP servers you connect.
- **Privacy.** Conversations are stored on your machine. With a hosted model, [its provider receives the context your agent sends](https://docs.timon-ai.com/usage/privacy).

<details>
<summary><strong>Look at the pipelines and the life of a mission</strong></summary>
<br>

<p align="center"><img width="808" src="public-docs/static/img/diagrams/kanban-pipeline.svg" alt="The full pipeline sends a Git change through code, review, merge and optional documentation. Other built-ins skip the automatic review. A job can land directly, stay on a branch, merge locally or open a pull request."></p>

<p align="center"><img width="808" src="public-docs/static/img/diagrams/mission-lifecycle.svg" alt="A mission starts from a chat, the CLI, a task, a trigger or another agent. A turn can pause for a question, and a follow-up starts another turn."></p>

</details>

**Built with** TypeScript, Node.js (22 or later for development), Cordis, SQLite, Next.js, React, Tailwind CSS and Electron.

## Free or Pro

Free is the complete app for one person on one machine. Pro adds what a team needs.

<table>
  <tr>
    <th width="500" align="left">What you get</th>
    <th width="165">Free</th>
    <th width="165">Pro</th>
  </tr>
  <tr>
    <td>Agents, missions, memory and local notes</td>
    <td align="center">✓</td>
    <td align="center">✓</td>
  </tr>
  <tr>
    <td>Kanban, Git worktrees, triggers, routines and workflows</td>
    <td align="center">✓</td>
    <td align="center">✓</td>
  </tr>
  <tr>
    <td>Your CLI subscriptions, endpoints and quota fallbacks</td>
    <td align="center">✓</td>
    <td align="center">✓</td>
  </tr>
  <tr>
    <td>Desktop, browser, phone, Telegram and CLI</td>
    <td align="center">✓</td>
    <td align="center">✓</td>
  </tr>
  <tr>
    <td>Built-in modules and community plugins</td>
    <td align="center">✓</td>
    <td align="center">✓</td>
  </tr>
  <tr>
    <td><a href="https://docs.timon-ai.com/usage/multi-user">Several accounts, groups and permissions per person</a></td>
    <td align="center">–</td>
    <td align="center">✓</td>
  </tr>
  <tr>
    <td>Premium plugins and white label</td>
    <td align="center">–</td>
    <td align="center">✓</td>
  </tr>
  <tr>
    <td>Support</td>
    <td align="center"><a href="https://timon-ai.com/go/discord">Community</a></td>
    <td align="center">Premium</td>
  </tr>
  <tr>
    <td>Price</td>
    <td align="center">Free</td>
    <td align="center"><a href="https://timon-ai.com/pricing">See plans</a></td>
  </tr>
</table>

Your AI usage is billed by your provider, never by Timon. A supported CLI subscription works without an API key, and a metered endpoint follows its provider's prices.

Need help setting up Pro on your own server? That is what [Cloud](https://timon-ai.com/pricing) is for.

## Write a plugin

A [plugin](https://docs.timon-ai.com/plugins/overview) can add a widget, a page, a theme, a layout, a provider, or several at once. It runs in the daemon, in the interface or in both. [Timon's own screens](app/src/plugins-client/) are built the same way.

1. Copy a [template](examples/) and follow the [quickstart](https://docs.timon-ai.com/plugins/quickstart).
2. Build against [`@timon-ai/sdk`](https://www.npmjs.com/package/@timon-ai/sdk) ([source](packages/sdk/)), with the [API reference](https://docs.timon-ai.com/plugins/api-reference) and [one example per kind](https://docs.timon-ai.com/plugins/examples).
3. Run `timon plugin check .`, then [sign it and publish it on npm](https://docs.timon-ai.com/plugins/publishing).

## Community

| You want to… | Go to |
| :-- | :-- |
| Ask a question or show what you built | [Discord](https://timon-ai.com/go/discord) |
| Report a bug | [Open an issue](https://github.com/ai-timon/timon/issues/new/choose) with your version, your system, the steps and the output of `timon doctor`, private details removed |
| Change the code | [CONTRIBUTING.md](CONTRIBUTING.md), then sign the [CLA](CLA.md) on your first pull request |
| Translate the interface | [CONTRIBUTING-TRANSLATIONS.md](CONTRIBUTING-TRANSLATIONS.md), no code needed |
| Report a vulnerability | [SECURITY.md](SECURITY.md), in private |
| See what changed | [CHANGELOG.md](CHANGELOG.md) |

If Timon saves you a few hours, a star helps others find it.

<p align="center">
  <a href="https://www.star-history.com/#ai-timon/timon&amp;Date">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=ai-timon/timon&amp;type=Date&amp;theme=dark">
      <img alt="Stars of ai-timon/timon over time" src="https://api.star-history.com/svg?repos=ai-timon/timon&amp;type=Date" width="600">
    </picture>
  </a>
</p>

## License

Timon is free software under the [GNU AGPL v3](LICENSE), with an [exception](LICENSING.md) that lets you license your plugins as you like. The [SDK](packages/sdk/LICENSE) and the [examples](examples/LICENSE) are under the MIT licence. The name, the logo and the mascots are covered by the [trademark policy](TRADEMARKS.md). Other components are credited in the [third-party notices](THIRD_PARTY_NOTICES.md).

<p align="center">
  <sub>© 2025 NVIDIA, the NVIDIA logo, and NVIDIA Inception are trademarks and/or registered trademarks of NVIDIA Corporation in the U.S. and other countries.</sub>
</p>
