# Releasing Timon

How the maintainers build, publish and verify a version of Timon. Every
package is built by GitHub Actions in this repository, on a GitHub-hosted
runner for each system, from a commit of `main`. Nobody builds a published
package on their own machine.

A release takes one gesture from a maintainer: merging the version pull
request, which its auto-merge does once the checks are green. From there it
runs by itself: build, smoke test, attestation, publication on the `beta`
channel with the signed release lists, a check of the website, and `stable` a
day later. No other pull request, no approval, no second build.

These workflows do the work:

| Workflow | Starts | Publishes | Signed with |
|---|---|---|---|
| [`rc.yml`](.github/workflows/rc.yml), *Release candidate* | by hand, from the Actions tab | nothing | a throwaway key made on the runner |
| [`release.yml`](.github/workflows/release.yml), *Release* | when a version bump lands on `main` | the GitHub release, and the signed release lists with the version on the `beta` channel | the release key |
| [`release-promote.yml`](.github/workflows/release-promote.yml), *Release promotion* | every hour, or by hand | the release lists with the version on `stable` too, once it has been on `beta` long enough with no alert | the release key |
| [`release-rollback.yml`](.github/workflows/release-rollback.yml), *Release rollback* | by hand, with the version to withdraw | the release lists back on the previous version | the release key |
| [`nightly.yml`](.github/workflows/nightly.yml), *Nightly build* | every night at 02:00 UTC, or by hand | nothing | a throwaway key made on the runner |

The release and the nightly build share their build steps:
[`build-packages.yml`](.github/workflows/build-packages.yml), a reusable
workflow, builds the three systems for both; and their smoke test:
[`smoke-packages.yml`](.github/workflows/smoke-packages.yml) installs each
package on a runner of its system and starts it. The release candidate and the
release attest the build provenance of every installer they produce: see
[Verify a package](#verify-a-package).

## Release a version

### 1. The version pull request

From an up-to-date `main`:

```bash
node scripts/changelog-fragments.mjs --check
node scripts/changelog-fragments.mjs --highlights   # a draft of the highlights, ahead of the bump
node scripts/bump-version.mjs patch        # or minor, major, or an explicit x.y.z
(cd public-docs && node scripts/gen-changelog.mjs)
```

`bump-version.mjs` sets the same version in the three `package.json` files and
writes the fragments of `changes/` into the new section of `CHANGELOG.md`; the
last line regenerates the changelog page of the documentation, which the
checks compare with `CHANGELOG.md`. The highlights (`### Highlights`, 3 to 5
bullets at the top of the section) are written by hand; both scripts print a
draft drawn from the fragments to start from. Commit as
`chore(release): x.y.z`, open the pull request and turn on its auto-merge
(`gh pr merge --auto --merge`): it merges, and so starts the release, as soon
as the required checks are green.

The version must be final (`x.y.z`). A release candidate never goes through
this path: it is built by `rc.yml` and never bumps `main`.

Nothing has to run before this pull request: the release builds and
smoke-tests the very packages it publishes, with the steps the nightly build
runs every night. A red night (an open *Nightly build failed* issue) is worth
reading first, since the release would most likely fail the same way.

### 2. The workflow starts by itself

The merge changes `orchestrator/package.json` on `main`, which starts
*Release*. Its jobs:

| Job | Environment | What it does |
|---|---|---|
| `check` | none | Reads the version. Goes on only if it changed with this push, is final, and has no `v<version>` tag yet; otherwise it ends there, and so does the run. Pins the commit, then dry-runs the package build to refuse a bad request in a minute. |
| `build / build · linux`, `mac`, `windows` | `release-build` | Runs `build-packages.yml`, the build the nightly runs too. Builds one system each with [`scripts/release/build-package.mjs`](scripts/release/build-package.mjs): channel `stable`, no expiry, the daemon signed with the release key. Checks first that the key is the one installed clients pin. One failed system stops the release: a channel names one version for every system. |
| `smoke / smoke · linux`, `mac`, `windows` | none | Runs `smoke-packages.yml`, the smoke test the nightly runs too, on runners hosted by GitHub. Installs the package as a user would ([`scripts/release/smoke-package.mjs`](scripts/release/smoke-package.mjs): `apt-get install` of the `.deb` and the AppImage run as it is on Linux, `installer -pkg` on macOS, the setup program with `/S` on Windows), starts it on a fresh home with no screen, and waits for the daemon's `/api/health` (Timon, this home, a packaged daemon) and for the window to load the interface. One failure and nothing is drafted: no package that does not start is ever signed nor published. The logs of a failed start are kept a week as the run's `smoke-logs-<version>-<os>` artifact. |
| `attest · <os>` | none | Checks the installers against the `SHA256SUMS` their build wrote, then attests their provenance. Runs no npm and none of the built code. |
| `draft release` | none | Waits for the smoke test. Gathers the three builds and creates the **draft** release `v<version>` with its installers and its notes (the changelog section). Holds no signing key. |
| `publish the release` | `release` | Starts once the draft exists. Reads the release lists in force from the latest published release, signs the next two in memory with the version on the **`beta` channel only** (`stable` keeps the version in force), checks them against the keys the clients pin, attaches them to the draft beside the installers, and publishes the release (which creates the tag `v<version>` on the built commit and makes it the latest release). Last, it checks that the latest release serves the new lists. |
| `check the site's install scripts` | none | Compares the one-line installers the website serves (`https://timon-ai.com/install.sh` and `install.ps1`) byte for byte with `scripts/` of the published commit, with [`scripts/release/check-site-install-scripts.mjs`](scripts/release/check-site-install-scripts.mjs). Holds no key and no token. |

### 3. Nothing to approve

The `release` environment has no reviewer: `publish the release` follows the
draft without waiting. Three guards stand in for a look at the draft: no
package is drafted unless it installs and starts on its system (the smoke
test), a new version reaches `beta` first and `stable` only a day later with
no alert (step 5), and a version is withdrawn in one command (step 6).

A failed run opens an issue titled *Release failed*, or comments on the one
already open, with the run and its failed jobs; the publication closes it with
the address of the release ([`release-report.yml`](.github/workflows/release-report.yml)).
A run that publishes nothing, because the version did not change, says nothing.

To look at a draft before it goes public, give the `release` environment a
reviewer (Settings › Environments): `publish the release`, the promotion and
the withdrawal then wait for an approval in the run (**Review deployments** ›
`release`), up to 30 days, the time the build artifacts are kept. Rejecting it
stops the release with nothing public.

### 4. The release lists go public with the release

`releases.json` and `releases-install.json` are assets of the release, like
the installers they name: they go public in the same gesture, with no commit
and no pull request. The website relays the lists of GitHub's latest release
(`releases/latest/download/<list>`), which is the newest final version: a
release candidate stays a prerelease and never becomes the latest. Installed
apps then offer the update. Check that the website serves what was signed:

```bash
for f in releases releases-install; do
  curl -fsSL "https://github.com/ai-timon/timon/releases/latest/download/$f.json" -o "$f.json"
  curl -fsS "https://timon-ai.com/.well-known/timon-$f.json" | cmp - "$f.json" && echo "$f ok"
done
```

The website keeps a short cache: it may take a few minutes to catch up.

Right after the publication, the maintainers deploy the documentation site
from `main` (`public-docs/`, served at <https://docs.timon-ai.com>), so that
every page the changelog of the new version links to exists when the
installed apps offer it.

The one-line installers are not assets of the release: the website serves them
from its own repository, deployed by hand. `check the site's install scripts`
fails when they are not the published commit's, and lists on the run's summary
page the size and SHA-256 the website should serve. The same check, by hand:

```bash
node scripts/release/check-site-install-scripts.mjs --ref v<version>
```

Exit `0`: both identical. `1`: at least one differs, is not served, or
redirects off the site. `2`: the website did not answer, nothing is known.

### 5. Beta first, then stable

The release offers the new version on the `beta` channel only: installed apps
that follow `beta` get it at once, those on `stable` keep the version in force,
and the one-line installers (which install `stable` unless told otherwise)
still install it. *Release promotion* runs every hour. Once the version has
been on `beta` for `RELEASE_PROMOTION_HOURS` hours (a repository variable,
Settings › Secrets and variables › Actions › Variables; 24 when unset, `0`
promotes at the next run) and no open issue carries the label
`release-alert`, it signs the lists afresh with `stable` on the very entry
`beta` carries and puts them in place on the latest release
([`scripts/release/channels.mjs`](scripts/release/channels.mjs) `promote`).

- **Hold a version on beta**: open an issue with the label `release-alert`
  (create the label once). The promotion waits until every such issue is
  closed, and says so on each run's summary page.
- **Promote now**: set `RELEASE_PROMOTION_HOURS` to `0`, start *Release
  promotion* by hand (Actions › Release promotion › Run workflow, on `main`),
  then set the variable back.

Its first job decides without any key and ends there when nothing is due: an
hourly run makes no deployment. Only the second job, when a promotion is due,
runs in the `release` environment.

### 6. Withdraw a version

One command, from a terminal logged in to GitHub:

```bash
gh workflow run release-rollback.yml -R ai-timon/timon -f version=<x.y.z>
```

Every channel that offers `<x.y.z>` offers the previous final release instead
(or the one given with `-f to=<x.y.z>`), in lists signed afresh and put in
place on the latest release ([`scripts/release/channels.mjs`](scripts/release/channels.mjs)
`rollback`). The entry of the previous version comes from the lists in force
when a channel still carries it, else from the lists attached to its own
release. Withdrawn during its time on `beta`, the version never reaches
`stable`.

What it does not do: the release stays published (a published asset never
changes) and stays GitHub's latest release, so its installers remain
downloadable from the Releases page; and an installed app never goes back to
an older version, so those who already run the withdrawn version keep it
until the next one. Fix forward with a new version: its release carries the
withdrawn lists over and offers it on `beta` as usual.

Both *Release promotion* and *Release rollback* re-read the lists in force
just before they replace them and stop, changing nothing, when they moved in
between; they share a concurrency group, `release-channels`, apart from the
release's. Each list is uploaded under a staged name, the old one deleted and
the staged one renamed: for the second in between, the list is missing, which
an installed app reads as "no update known" and checks again later.

### When something fails

- **A smoke test failed.** Nothing is public. Download the run's
  `smoke-logs-<version>-<os>` artifact: the desktop and daemon logs of the
  home the app ran on, and the job log shows the last lines of each and of the
  app's console. Fix with a new version, or re-run the failed jobs if the
  runner was at fault.
- **A build failed.** Nothing is public. Re-run the failed jobs of the run, or
  start *Release* by hand (Actions › Release › Run workflow, on `main`): a
  manual run releases the version `main` carries, as long as it has no tag. It
  builds the head of `main` at that moment.
- **The run stopped after the draft.** Start it by hand: the draft is
  completed, not duplicated.
- **`publish the release` failed after the release went public.** Re-run that
  job: it finds the published release as it
  is, keeps the lists it already serves (or attaches the ones it lacks) and
  checks again what the latest release serves. A manual run would not help:
  the tag exists, so `check` stops there.
- **`check the site's install scripts` failed.** The release is published
  and its installers and lists are right; only the website is behind. Copy
  `scripts/install.sh` and `scripts/install.ps1` of the tag into the website's
  repository, deploy it, then re-run the failed job: it runs alone and
  publishes nothing. If the website only did not answer, re-run
  it as it is.
- **The latest release carries no `releases.json`.** `publish the release`
  stops before anything is published: it carries the channels over from the
  latest release's lists and will not start them afresh. Attach the lists in
  force to that release (`gh release upload <tag> releases.json
  releases-install.json`), then re-run the job.
- A published asset never changes. A wrong package is fixed by a new version.

## Build a release candidate

A release candidate (`x.y.z-rc.N`) is a complete package of all three systems,
for testing before a release. It is never published and never bumps `main`.

Actions › **Release candidate** › **Run workflow**:

| Input | Meaning |
|---|---|
| `version` | `x.y.z-rc.N`, above the version the ref carries |
| `ref` | branch, tag or full sha to build; empty builds the commit the workflow runs from, the only one the attestation names |
| `channel` | `beta` (default) or `stable`, written into the build |
| `expires` | an ISO 8601 date; empty means 90 days; `never` is refused on `beta` |

Its jobs: `validate the request` (version, commit, Node version, a dry run),
`build · <os>` for each system, `attest · <os>`, and `recap`, which writes the
installers with their size and SHA-256 into the run summary. The systems are
independent: a failed one leaves the others built and attested, and the recap
says which one is missing. The installers stay the run's artifacts for 30 days.

A release candidate reads no secret: each build signs its daemon with a key
pair made on the runner. Such a package starts and runs normally and takes a
published update, but it is not a trusted build: it must never be published.
Release the version with *Release* instead.

## The nightly build

Every night at 02:00 UTC, *Nightly build* builds the head of `main` on the
three systems with the very steps of a release, so a packaging break (a runner
image that changes, a tool that disappears, a native module tied to the
runner) shows up the morning after it lands rather than on the day of a
release. The state of the project's Mac is the one thing it does not check:
only a release builds there.

Its jobs: `pick the nightly version` (names the build
`x.y.(z+1)-nightly.YYYYMMDD` after the version `main` carries, UTC date, and
dry-runs the package build), `build / build · <os>` (`build-packages.yml`:
channel `beta`, a 14-day expiry, every system built even when one fails),
`smoke / smoke · <os>` (`smoke-packages.yml`, the smoke test a release runs
before its draft: every package installed and started), and `report the
result`. The version is written into the runner's checkout only:
never committed, never tagged. The installers stay the run's artifacts for
3 days; nothing is attested, drafted or published.

A failed night opens an issue titled *Nightly build failed*, or comments on the
one already open, with the run, the commit, the version and the failed jobs; a
night that passes again closes it. A nightly build reads no secret: it runs in
the `nightly-build` environment, which holds none, and signs each daemon with a
key pair made on the runner, like a release candidate. Like one, it is not a
trusted build. Its version is not one the updater of an installed Timon reads:
install one to look at a package, not to keep it.

Its macOS build runs on `macos-15`, an Apple Silicon runner hosted by GitHub
and new at every run, never on the project's Mac that builds releases: that
Mac keeps its account and its disk between runs, and the dependencies of an
unreleased `main` must not run where the release key is used. A nightly
therefore never waits for a release, nor takes its place in a queue, and does
not need the `release-mac` runner group. A nightly that lands on a self-hosted
runner anyway stops before it checks anything out. Start one by hand from the
Actions tab (*Nightly build* › *Run workflow*, on `main`) to check a fix before
the next night.

## Publish an announcement

An announcement reaches the installed apps without a release: a signed list,
`timon-notices.json`, that the website serves from `main` and the apps show as
cards at the bottom left. It is signed with the release key, under a signature
of its own, so it can never pass for a release list.

Write the notices in a file outside the repository:

```json
{
  "notices": [
    {
      "id": "live-demo-2026-12",
      "tone": "info",
      "title": "Live demo on Thursday",
      "body": "Agents and plugins, one hour.",
      "icon": "youtube",
      "link": "https://timon-ai.com/live",
      "endsAt": "2026-12-04T19:00:00Z"
    }
  ]
}
```

`id` (lowercase letters, digits, `.`, `_`, `-`), `tone` (`info`, `warning`,
`success`), `title` (one line, 120 characters) and `body` (plain text, 400
characters) are required. Optional: `icon` (a logo the apps draw themselves:
`github`, `discord`, `timon`, `x`, `youtube`; without it, the tone's icon),
`link` (`https:`, on `timon-ai.com` and its subdomains, `github.com/ai-timon/…`,
Discord, YouTube or X only), `startsAt` and `endsAt`, `channels` (`["beta"]`,
`["stable"]`), `minVersion` and `maxVersion` (inclusive). Twenty notices at
most; a list with none takes every earlier one down.

Write `title` and `body` as one English text each, and leave `actionLabel` out:
the format accepts texts by language and a button label, but Timon 0.1.9 to
0.1.12 refuse the whole list when they meet either, and the script refuses to
sign it. Then, at the root of an up-to-date `main`:

```bash
node scripts/release/sign-notices.mjs --source ~/notices.json --dry-run     # check it
TIMON_RELEASE_ED25519_KEY="$(cat <release key>)" \
  node scripts/release/sign-notices.mjs --source ~/notices.json [--valid-days 30]
```

`--key-file <pem>` reads the key from a file instead; it must lie outside any
checkout. The script refuses a key the clients do not pin, and a list that is
not newer than the `timon-notices.json` it replaces (verified first). Open a
pull request that changes `timon-notices.json` only. Once merged, check what
the website serves:

```bash
curl -fsS https://timon-ai.com/.well-known/timon-notices.json | cmp - timon-notices.json && echo ok
```

The list expires (30 days by default): after that, the apps show none of it.
Closing a card is remembered by its `id`: to show a notice again, give it a new
one.

## Environments and secrets

| Environment | Reviewers | Deploys from | Secrets |
|---|---|---|---|
| `release-build` | none | `main` only | `TIMON_RELEASE_PRIVATE_KEY`, `TIMON_RELEASE_PUBLIC_KEY`: the Ed25519 release pair, PEM |
| `nightly-build` | none | `main` only, set once GitHub has created it at the first nightly build | none |
| `release` | none: the smoke test, the beta channel and the withdrawal guard the publication; a reviewer added here makes the publication, the promotion and the withdrawal wait for an approval | `main` only | `TIMON_RELEASE_ED25519_KEY`, `TIMON_RELEASE_P256_KEY`: the private keys that sign the two release lists, used by the publication, the promotion and the withdrawal |

No workflow runs on a tag: allowing a tag pattern on these environments would
only open the keys to whoever can push a tag. The lists are attached to the
release with the workflow token: no other token is needed.

The release passes its two build secrets to `build-packages.yml` by name, and
the called job, which declares `release-build`, reads them from that
environment. Only a release builds on the project's Mac. Its org runner group
`release-mac` must list
`ai-timon/timon/.github/workflows/build-packages.yml@refs/heads/main`: a job
defined in a reusable workflow is matched by the file that defines it, not by
its caller, so a group that lists only `release.yml` leaves the release's
macOS build waiting for a runner. The nightly build needs no entry there: its
macOS build runs on a runner hosted by GitHub.

What reaches what: a step gets only the secrets it uses; the builds get no
GitHub token; the attestation token never shares a job with npm or the built
code; the jobs that hold the list-signing keys install nothing. A fork or a
pull request reaches none of it.

## Required checks on `main`

The protection of `main` requires five checks: `ubuntu-latest · daemon 1/2`,
`ubuntu-latest · daemon 2/2`, `ubuntu-latest · app`, `public docs policy` (all
four from `ci.yml`) and **`protected paths`**. The first three are the verdict
of the `required` job on the Linux parts each suite is cut into, so the number
of parts can change without touching the protection. macOS and Windows run in
jobs of their own (`daemon-other-os`, `app-other-os`) the verdict never reads:
a runner GitHub cannot supply does not fail it. `protected paths` must stay
required. `ci.yml` runs as the pull request has it, and its `changes` job may
let the daemon and app suites stand down when a pull request only changes
documentation pages, changelog fragments or Markdown at the root
(`scripts/ci-changes.mjs`). That job runs the classifier as the base holds it,
and a pull request touching the classifier or `.github/` always runs every
suite; but a pull request could still rewrite `ci.yml` to skip them.
`protected paths` runs from `main` (`pull_request_target`) and fails any pull
request from outside the project that changes `.github/**` or
`scripts/ci-changes.mjs` until a maintainer approves it: without it required,
nothing stops such a pull request from reaching `main` with its suites
skipped. It also fails when it cannot establish that it read every changed
file (a page it cannot read, a count that does not match the pull request's);
a pull request with more than the 3,000 files GitHub lists has to be split.

## Verify a package

Every installer built by these workflows carries a
[build provenance attestation](https://docs.github.com/actions/security-for-github-actions/using-artifact-attestations):
a signed statement of the repository, workflow and commit it was built from.
With the [GitHub CLI](https://cli.github.com/), signed in:

```bash
gh attestation verify "<installer>" -R ai-timon/timon
```

To require a published release rather than a release candidate, name the
workflow:

```bash
gh attestation verify "<installer>" -R ai-timon/timon \
  --signer-workflow ai-timon/timon/.github/workflows/release.yml
```

The check is made on the file's digest, so the file name does not matter:
GitHub replaces the spaces of an asset name with dots. The attestations of a
run are listed in its summary and on the repository's **Attestations** page.

Independently of GitHub, every installer's size and SHA-256 are in the signed
release list (`releases.json`, an asset of the release), which the app and the
one-line installers check before installing anything.
