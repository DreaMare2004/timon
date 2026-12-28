# OrbKit orbs

Source: <https://github.com/zzzzshawn/orbkit>, commit
`5dbd641ee0d08a9135a2c13b75c4685c36b02150`. MIT, Copyright (c) 2026 zzzzshawn,
text in [LICENSE](LICENSE). The installed app carries it as
`app/public/licenses/orbkit.txt`.

| File here | From | Changes |
|---|---|---|
| `shdr-11`, `12`, `14`, `16`, `17`, `23`, `24`, `27`, `29`, `30`, `33` (`.ts`) | `orbs/orbs/shdr-NN.tsx` | React wrapper removed, header added. `shdr-24` no longer names a trademark in its comments |
| `engine.ts`, `types.ts` | `orbs/core/orbkit-core.tsx` | Rewritten around the same prelude and springs: no React, no wrappers, volumes given by the caller |

## Never copy

The repository holds two licences. The 19 orbs ported from shaders by XorDev
(`shdr-01` to `10`, `15`, `18`, `19`, `20`, `22`, `25`, `26`, `28`, `31`) are
for **non-commercial use only** (`LICENSE-SHADERS.md`): not in Timon, not even
as a model.

## Left out on doubt

`CREDITS.md` marks these three MIT, but their own text leans on the XorDev set:

- `shdr-32` says it is built like `shdr-18` and `22`, with "the feedback curl
  the family uses" and "the analytic silhouette from shdr-01";
- `shdr-21` uses the same feedback turbulence "as the other orbs";
- `shdr-13` takes its silhouette, "identical construction to shdr-01".
