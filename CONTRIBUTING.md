# Contributing to Blap

These are the working rules for everyone who changes Blap, people and AI agents alike. They are
short on purpose. If something here is unclear or gets in your way, ask enki before working
around it.

## Where things live

- **git.utn.lol (Gitea) is the real repository.** GitHub is a read-only mirror that is overwritten
  from Gitea. Never push, merge or open a pull request on GitHub: it will be lost.
- **`dev`** is where work lands. **`main`** is the last full release and only moves when a release
  is cut. Both are protected: you cannot push to them.
- `blap-0.20.3` is an old branch that nothing uses any more.

## Making a change

1. Start from the current `dev`:
   ```
   git fetch origin
   git switch -c <short-topic-name> origin/dev
   ```
2. Keep the branch to **one topic**. A fix and an unrelated cleanup are two branches.
3. Run the checks for this repository (below). Everything must pass before you ask for review.
4. Push the branch to Gitea and open a pull request **into `dev`**. The form pre-selects `main`;
   change it.
5. In the pull request, say:
   - what changes for the user, in a sentence or two;
   - how you tested it, and **what you could not test** (for example "not run inside a real
     Flatpak");
   - any new dependency, with one line on why it is needed.
6. enki reviews and merges. Answer review comments with further commits on the same branch; do
   not force-push a branch that is under review.

Rebase onto `dev` before asking for review if `dev` has moved.

## Things you must not do

- **Do not change version numbers** (none in this repository). The version is changed in exactly one
  place: the commit that cuts a build, described below.
- **Do not publish anything by hand**: no releases or prereleases on Gitea or GitHub, no uploads
  to the apt, pacman or Flatpak repositories, no pushes to `gh-pages`.
- **Do not touch signing**: keys, the signing scripts' behaviour, or the build runner's workflow
  files, unless the pull request is specifically about them and says so in its title.
- **Do not create tags**, except a dev-build tag when you are cutting a dev build (below).
- **Do not change which homeserver Blap defaults to**, or add telemetry of any kind.

## Checks to run

| What | Command |
| ---- | ------- |
| Install | `CI=true pnpm install --frozen-lockfile` |
| Unit tests | `pnpm exec vitest run --project=unit` |
| Build | `pnpm build` |

New behaviour needs new tests. See [AGENTS.md](./AGENTS.md) for the code conventions.

## Commits

- One concern per commit. Short imperative subject, no `feat:`/`fix:` prefix. Add a body only when
  it says something the diff does not.
- New files carry the Blap copyright header used elsewhere in the repository.
- When a change alters what users see or how they install or update, update the README (and
  `HOW-TO-UPDATE.md` / `site/` where they apply) **in the same pull request**.

## Versions and builds

Blap has two kinds of build:

- **Dev builds**, `X.Y.Z-dev.N` (for example `1.2.5-dev.2`): cut from `dev`, published as
  prereleases, offered only to people who switched the app to the dev update channel. `X.Y.Z` is
  the release being worked **towards**; `N` counts up from 1.
- **Full releases**, `X.Y.Z`: cut by enki only, from `main`.

This repository has no builds of its own. The desktop app builds this fork's `dev` branch into
its call screen, and the Android app carries a copy of the build under
`features/call/impl/src/main/assets/element-call/`. A change here reaches users when enki
rebuilds it into those two apps; say in your pull request if a change needs that done soon.

