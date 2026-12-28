# Third-party notices

Timon is built on open-source software. This file lists the third-party code
this repository carries itself, and the licences of the dependencies that ask
for a notice. The npm dependencies keep their own licence files in their
packages; the installed app ships them with the code.

## Code committed in this repository

| Path | Component | Licence | Notice |
|---|---|---|---|
| `plugins/slack/lib/index.js` | Zod Mini | MIT | [NOTICE](plugins/slack/NOTICE) |
| `app/src/components/call/sphere-styles/orbkit/` | [OrbKit](https://github.com/zzzzshawn/orbkit) runtime and its MIT orbs, adapted; its non-commercial orbs are not included | MIT, Copyright (c) 2026 zzzzshawn | [NOTICE.md](app/src/components/call/sphere-styles/orbkit/NOTICE.md), [LICENSE](app/src/components/call/sphere-styles/orbkit/LICENSE); shipped with the app as [orbkit.txt](app/public/licenses/orbkit.txt) |
| `plugins/vault/` (`src/vendor/vault-graph/`, `lib/`) | vault-graph, Sigma.js, graphology, and three.js, d3-force-3d, d3 and Lucide inside `lib/` | MIT, ISC | [NOTICE](plugins/vault/NOTICE), [NOTICE.md](plugins/vault/src/vendor/vault-graph/NOTICE.md) |
| `app/src/styles/fonts/SymbolsNerdFontMono-Regular.woff2` | Symbols Nerd Font Mono 3.5.1 | MIT | [NOTICE.md](app/src/styles/fonts/NOTICE.md), [LICENSE-nerd-fonts](app/src/styles/fonts/LICENSE-nerd-fonts) |
| `app/src/styles/fonts/InterVariable.woff2` | Inter 4.1 | OFL-1.1 | [NOTICE.md](app/src/styles/fonts/NOTICE.md), [LICENSE-inter](app/src/styles/fonts/LICENSE-inter) |
| `extensions/chrome/src/agents/` (`lib.js`, `page-scripts.js`, parts of `sessions.js`, `tools.js`, `cdp.js`), `orchestrator/bin/chrome-mcp.mjs` | "Timon in Chrome" 0.5.0 by Florent BL (tool names, schemas, page scripts, key parsing, window and tab-group handling), adapted | MIT | Copyright (c) Florent BL; each file says so in its header |
| `plugins/discord/lib/index.js` | Zod Mini | MIT | [NOTICE](plugins/discord/NOTICE) |
| `plugins/hermes-gateway/` | run handling ported from Hermes Web UI (`api/gateway_chat.py`) | MIT | [NOTICE](plugins/hermes-gateway/NOTICE) |
| `plugins/jobs/lib/` | Zod Mini | MIT | [NOTICE](plugins/jobs/NOTICE) |

## Dependencies that call for a notice

Most dependencies are under MIT, ISC, BSD or Apache-2.0. These ones carry an
extra condition:

| Package | Licence | What it asks |
|---|---|---|
| `web-push` | MPL-2.0 | Its source files stay under MPL-2.0 and available; Timon uses them unmodified, from npm |
| `dompurify` | MPL-2.0 OR Apache-2.0 | Used under Apache-2.0 |
| `caniuse-lite` | CC-BY-4.0 | Attribution: browser support data by the [caniuse.com](https://caniuse.com) project |
| `argparse` | Python-2.0 | Keep its copyright notice |

## Runtime components of the desktop app

The desktop app bundles Electron (MIT), which includes Chromium and its
third-party components (credited in the `LICENSES.chromium.html` file next to
the app), and a Node.js runtime (MIT, with the notices of its own dependencies
in its `LICENSE` file).

## Artwork on GitHub

The provider logos under `.github/assets/logos/`, also drawn in the pictures of
`.github/assets/readme/`, are recoloured copies from [Simple Icons](https://simpleicons.org) (CC0-1.0) and, for Codex, Grok and
Hermes, from [LobeHub Icons](https://github.com/lobehub/lobe-icons) (MIT,
Copyright (c) 2023 LobeHub). They name the tools Timon works with; each mark
belongs to its owner and implies no endorsement.

The NVIDIA Inception Program badge in `.github/assets/` identifies Timon's
membership. The project's software licences do not grant rights to the badge.

© 2025 NVIDIA, the NVIDIA logo, and NVIDIA Inception are trademarks and/or registered trademarks of NVIDIA Corporation in the U.S. and other countries.
