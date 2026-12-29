# Publish your plugins from GitHub

A repository to copy: your plugins in `plugins/`, and a workflow that builds,
signs and sends one to the Timon marketplace each time you publish a GitHub
release. It comes with `hello-beta`, a small plugin to try the whole path.

Publishing on the marketplace is by invitation for now: until Timon has allowed
your publisher profile, a package is refused with a message that says so.

| Path | What it is |
|---|---|
| `plugins/<plugin id>/` | one plugin; the folder has the name of its `timon.id` |
| `scripts/publish-plugin.mjs` | builds, packs, signs, sends and waits. One file, no dependency |
| `scripts/build-package.mjs` | only for plugins built with Timon's own styles |
| `.github/workflows/publish.yml` | runs the first script when you publish a release |

## Set it up

1. Copy this folder into a repository of yours. Put your plugin in `plugins/`,
   named `@<your publisher handle>/<name>` in its `package.json`.
2. Create a signing key on your machine, and keep a copy in a safe place:

   ```bash
   openssl genpkey -algorithm ed25519 -out publisher-key.pem
   openssl pkey -in publisher-key.pem -pubout
   ```

   Register what the second command prints, the public half, on your publisher
   page.
3. Create an API token on your publisher page, for the plugins of this
   repository only.
4. On GitHub, **Settings → Environments → New environment**, named
   `marketplace`. Add two environment secrets:
   - `TIMON_PUBLISH_TOKEN`: the token, `tmk_…`
   - `TIMON_PUBLISHER_KEY`: the whole content of `publisher-key.pem`

   Under **Deployment branches and tags**, allow the tags `*-v*` and your main
   branch, so that no other branch reaches the secrets.

   GitHub keeps environment secrets of private repositories for paid plans. On a
   free one, add the two under **Settings → Secrets and variables → Actions**:
   the workflow reads them the same way.

## Rehearse

**Actions → publish → Run workflow**, with the name of the plugin. It builds and
signs the package, and asks the site whether it accepts the token. Nothing is
sent and no version number is used up.

On your machine, the same without GitHub:

```bash
node scripts/publish-plugin.mjs plugins/hello-beta --dry-run --key publisher-key.pem --out .
```

If you have Timon, also run `timon plugin check plugins/hello-beta --strict`. The
marketplace applies the same rules, and **a version number is used up by the
first upload that gets in, even when the checks refuse it afterwards**.

## Publish

1. Raise `version` in the plugin's `package.json`, and push.
2. Publish a GitHub release with the tag `<plugin id>-v<version>`, for example
   `hello-beta-v0.1.3`. A version `x.y.z-beta.N` goes to the beta channel. The
   text of the release becomes the release notes of the version.

The run ends green when the checks have passed. It says whether the version is
published, or waits for a person from Timon; it ends red with the reason when
the version is refused. Publishing never changes who can get a plugin.

If the run stops while the version is still being checked, do not run it again.
Follow the upload it names:

```bash
TIMON_PUBLISH_TOKEN=tmk_… node scripts/publish-plugin.mjs --status upl_…
```

## How the secrets are kept apart

The workflow has two jobs. The first runs your plugin's build and installs its
dependencies, and holds no secret. The second signs and sends the package it
gets, and runs nothing of the plugin. The script also hides both secrets from
every program it starts.

Whoever can change the workflow or `scripts/` can reach the secrets: review those
changes. To keep the private key off GitHub, sign on your machine: run the script
there, without `--dry-run`.

## Plugins built with Timon's own styles

A plugin that imports `timon:styles` needs Timon's theme and tools to build. Its
`package.json` says `"build": "node ../../scripts/build-package.mjs ."`, and
`TIMON_REF`, at the top of the workflow, says which version of Timon to fetch.
The start of `scripts/build-package.mjs` explains how to do it on your machine. A
plugin that imports source files of the Timon repository (`../../../orchestrator/…`)
cannot be built here as it is.

## Licence

MIT, like all of Timon's examples: use it in open or closed repositories.
