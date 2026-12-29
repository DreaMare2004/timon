---
title: Publishing
sidebar_position: 17
---

## Prepare a distributable package

First make sure the plugin runs without you: [Ship to someone else](distribution.md) covers personal data, self-contained packages, settings and secrets, and the pre-ship check.

1. Choose your npm package name and a manifest ID accepted by the current validator.
2. Declare the minimum API version and only the permissions needed.
3. Build the ESM browser entry with shared platform imports kept external.
4. Include host/browser entries, manifest and local image assets in the package. Check the file list with `timon plugin check .`, which also flags what should not ship ([Pre-ship check](distribution.md#pre-ship-check)).
5. Replace example sibling `file:` dependencies with dependency specifications that recipients can resolve.
6. Test the resulting archive using `timon plugin add ./package.tgz` on a separate instance.

The source examples are private npm packages. Their names are not a promise that they are published in a registry. Remove `private` only in your own package when you intend to publish it, under a scope you control.

## Publish on the marketplace

The [plugin catalog](../usage/find-and-install-plugins.md) of Timon is filled through an API. You need two things, both from your publisher page on timon-ai.com: an **API token**, and a **signing key** whose public half you have registered. Your code can live anywhere, in a public or a private repository.

Publishing is by invitation for now: until Timon has allowed your publisher profile, a package is refused with a message that says so.

The folder [`examples/publishing-repository`](https://github.com/ai-timon/timon/tree/main/examples/publishing-repository) is a repository to copy, with a small plugin to try it. It holds a script, `scripts/publish-plugin.mjs`, that needs only Node 22 or later, npm and tar, and works on its own in a repository you already have:

```bash
# Builds, checks, packs and signs. Sends nothing.
node scripts/publish-plugin.mjs plugins/my-plugin --dry-run --key publisher-key.pem --out .

# The same, then sends the package and waits for the checks.
TIMON_PUBLISH_TOKEN=tmk_… node scripts/publish-plugin.mjs plugins/my-plugin --key publisher-key.pem
```

With the token in the environment, `--dry-run` also asks the site whether it accepts it. The exit code is `0` when the checks have passed, `1` when the version is refused, `2` when it is still being checked: follow it then with `--status <uploadId>` rather than sending it again.

### From a GitHub release

The template's workflow, `.github/workflows/publish.yml`, runs the script when you publish a GitHub release:

1. In your repository, open **Settings → Environments** and create `marketplace`, with two secrets: `TIMON_PUBLISH_TOKEN`, and `TIMON_PUBLISHER_KEY`, the whole private key file. Allow only the tags `*-v*` and your main branch to use it.
2. Run the workflow by hand from **Actions**: it is a rehearsal, nothing is sent.
3. Raise `version` in the plugin's `package.json`, then publish a release with the tag `<plugin id>-v<version>`, for example `my-plugin-v1.2.0`. Its text becomes the release notes.

The plugin's build and its dependencies run in a job that holds no secret; another job signs and sends what the first one made.

### What to know before you send

- The package is named `@<your publisher handle>/<name>`, and has `engines.node`, a `license` and a `README.md`.
- A version is `x.y.z`, or `x.y.z-beta.N` for the beta channel, and higher than the last one of its channel.
- **A version number is used up by the first upload that gets in**, even when the checks refuse it afterwards. Run [`timon plugin check . --strict`](distribution.md#pre-ship-check) first: the marketplace applies the same rules.
- The marketplace may accept an older plugin API than the newest Timon. The script says so before it sends anything.
- Publishing never changes who can get a plugin. A new plugin stays private until Timon opens it.

## Sign for another distributor {#sign-the-final-contents}

Timon verifies Ed25519 signatures over package contents. The authorised signing workflow creates `SIGNATURE`; changing a covered file afterward invalidates it. A present but invalid signature is refused rather than treated as simply unsigned.

```bash
timon plugin sign ./my-plugin
```

The signature covers exactly the files `npm pack --dry-run` lists for the folder, the ones `timon plugin add` installs from the archive: tests, `node_modules` and anything else outside `files` are left out, so the command runs in the plugin's working folder. A folder that is already packed (an extracted archive) ships all of its files, and all of them are covered. The command needs `npm` to list the files and stops with a message when it cannot run it.

- List `SIGNATURE` in `files` (`"files": ["lib", "README.md", "SIGNATURE"]`), then sign. Otherwise the archive ships without it, and the command warns.
- Ship the archive made by `npm pack` after signing, or its extracted folder. A working folder installed by path is linked by npm as it stands, `node_modules` included, and does not match its signature.

This command requires an authorised local private key. A plugin author does not automatically possess that key or the ability to create a signature trusted by every installation. Coordinate signing with the distributor. It is not the signature the marketplace asks for: the script above makes that one, and Timon adds its own when it publishes the version.

:::danger Never ship signing credentials
Do not commit, package or send a private key with your plugin. Sign the final package contents and retest the exact artifact you distribute. No lifecycle script runs during installation, so a `postinstall` cannot finish a missing build.
:::

## Describe the result

Provide a useful label, short description, author, a local `icon` (SVG) and local cover/screenshots, and from API 38 the [presentation fields](manifest.md#presentation) of the plugin's page: title, summary, categories, keywords and links. Explain required permissions, settings, compatible API version and what disappears when the plugin is disabled. Do not describe signature verification as process isolation.

Use `timon plugin remove YOUR_PLUGIN_ID` to remove the installed package. Plugin data is retained, except the secrets of its incoming webhooks, which are deleted, the vault grants made to it (`plugin:<id>`), which are withdrawn, its entries in `pluginPolicy.spawn.approved`, `pluginPolicy.kanban.projects` and `pluginPolicy.http.byPlugin`, which are deleted from `timon.config.json`, and its [user connections](connections.md#when-your-plugin-is-removed), which go back to approval without their keys. A reinstall has to be approved again. A package that left another way (folder deleted, `npm uninstall`) is handled when a different one takes its id: everything granted to the id is withdrawn before the new package runs, its settings (including [secret settings](secrets.md)) and its storage are deleted, its data folder is moved to `plugins-data/.trash/`, and the operator gets a card listing it: the new package starts from scratch. If the folder cannot be moved (a file still open on Windows), the new package is not loaded until it can be. The same package under the same npm name, updated, keeps everything. The signed release of a package installed unsigned (a release candidate, for instance) is an update too: data, settings, storage, grants and connections are kept, and the install sheet says so. The reverse is not: an unsigned copy of a signed package counts as a different one. Bundle removal follows the [child ownership rules](bundle.md).
