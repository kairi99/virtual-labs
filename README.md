# Virtual Physics Lab (hub)

One site for several physics-lab simulations. The student first picks a laboratory, then an experiment.
The hub is only the chooser and the lab pages; each simulation lives in its own repository and is built and
copied into the hub's `dist/` by `scripts/assemble.mjs`.

| URL | What |
|---|---|
| `/` | laboratory chooser |
| `/mechanics/`, `/atomic/`, `/gravitation/`, `/optics/` | experiment cards of a lab |
| `/#guias` | list of the printed lab guides |
| `/guides/<file>.pdf` | printed lab guides (PDF, in Spanish), from `public/guides/` |
| `/mechanics/mruv/`, `/mechanics/parabolico/`, `/mechanics/segunda-ley/`, `/mechanics/rozamiento/`, `/mechanics/pendulum-incline/` | mecanica-labs (private) |
| `/mechanics/parametric-resonance/` | parametricResonance (`simulator/`, private) |
| `/atomic/x-ray/?exp=bragg`, `?exp=attenuation`, `?exp=xrf` | AtomicSimulation (`web/`, private; one app, three cards) |
| `/atomic/photoelectric/` | photoelectric-sim (private) |
| `/gravitation/gravitational-waves/` | mecanica-labs (private; the same build as `/mechanics/`, only this experiment, see "Mounts") |
| `/optics/pfund/`, `/optics/malus/`, `/optics/fresnel/` | mecanica-labs (private; the same build again, see "Mounts") |

Hosted here, the three simulations without their own link back (parametricResonance, AtomicSimulation, photoelectric-sim)
show an "All experiments" link to their lab page: `assemble` sets `<meta name="vlabs-home" content="">` to `../` in the copied
`index.html` (and fails if the tag is missing). Standalone, the tag stays empty and no link shows. mecanica-labs links back
to `../index.html?lang=<lang>` on its own.

Spanish by default (whatever the browser language), English with the toggle or `?lang=en`. Light, dark or automatic theme. No external requests.

Cards: a chooser card has a title link and an "Enter laboratory" link to the lab page, plus one link per experiment that opens it
directly; an experiment card on a lab page has a title link and an "Open" link. The title link is stretched over the card as a big
click area; the other links sit above it, so nothing interactive is covered. Experiment links are relative, end with a slash and
carry `?lang=`, plus `&theme=light|dark` when the hub's theme is explicit (none for automatic); the simulations store them and drop
them from their address. The hub does the same with its own `?lang=` / `?theme=` (the simulations' back links): it stores them and
removes them with `history.replaceState`.

## Run

```bash
npm install
npm run dev      # the hub only (the experiment links 404 in dev: use the assembled site for those)
npm test         # Vitest: data, links, language, assembly path mapping
npm run build    # tsc && vite build -> dist/ with the hub pages ONLY (no simulations: that is expected)
```

## Mounts

A source has `mount: 'experiment'` (its site goes to `/<lab>/<experiment>/`) or `mount: 'lab'` (its build holds one folder per
experiment slug plus shared `assets/` and is copied to `/<lab>/`). One lab-type build can feed two labs: `exclude` leaves
top-level names out, and `include` (when set) copies only those names. mecanica-labs is mounted twice from one build: at
`/mechanics/` excluding `index.html`, `gravitational-waves`, `gw`, `pfund`, `malus` and `fresnel`, at `/gravitation/` including only `gravitational-waves`,
`gw` (its runtime data), `assets` and `favicon.svg`, and at `/optics/` including only `pfund`, `malus`, `fresnel`, `assets` and `favicon.svg`. `assemble` builds each distinct build command once. The experiment's
"All experiments" link is its own relative `../index.html`, which is the lab page in both places.

## Assemble the whole site

```bash
npm run assemble                              # sources are siblings of this folder
npm run assemble -- --base /path/to/clones    # or SOURCES_DIR=/path/to/clones
npm run assemble -- --skip-source-build       # reuse each source's existing build output
npm run preview:site                          # serve the assembled dist/ locally (vite preview, no rebuild)
```

A plain `npm run build` leaves only the hub pages in `dist/`; `npm run assemble` is what produces the full site
(it rebuilds the hub, so run it, then `npm run preview:site`).

The script builds the hub, builds each source (running `npm ci` first if its `node_modules` is missing), and copies:
mecanica-labs `dist/` into `dist/mechanics/` (without its own `index.html`), `parametricResonance/simulator/` into
`dist/mechanics/parametric-resonance/` (without `tests/`, `dev/`, `tools/`, `README.md`), `AtomicSimulation/web/dist`
into `dist/atomic/x-ray/`, `photoelectric-sim/dist` into `dist/atomic/photoelectric/`. It fails with the repo's name if a
folder or build is missing, and refuses to overwrite a file that is already in `dist/`. The hub keeps its own files in
`dist/hub-assets/` so they cannot clash with mecanica-labs' `assets/` and `favicon.svg`.

Deploy: `.github/workflows/deploy.yml` checks out the five repos side by side (the four sources are private, so each is
checked out over SSH with a read-only deploy key), runs the tests of the hub and the web tests of every source, assembles and publishes to GitHub
Pages on push to main, manually, nightly, and on `repository_dispatch` type `sim-updated` (a source repo can trigger it
with `gh api repos/kairi99/virtual-labs/dispatches -f event_type=sim-updated`, using a token with access to this repo).

### Deploy keys (secrets of this repository)

For each source repo, create a key pair (`ssh-keygen -t ed25519 -N '' -f key`), add the public half as a read-only
**deploy key** of that source repo (Settings, Deploy keys, leave "Allow write access" off), and store the private half
as an Actions secret of `kairi99/virtual-labs`:

| Secret | Source repository |
|---|---|
| `DEPLOY_KEY_MECANICA_LABS` | kairi99/mecanica-labs |
| `DEPLOY_KEY_PARAMETRIC_RESONANCE` | kairi99/parametricResonance |
| `DEPLOY_KEY_ATOMIC_SIMULATION` | kairi99/AtomicSimulation |
| `DEPLOY_KEY_PHOTOELECTRIC_SIM` | kairi99/photoelectric-sim |

`test.yml` (pull requests) tests and builds the hub only and needs no secrets. A source repo's `repository_dispatch`
trigger still works: the dispatch token only needs access to this repo.

## Add an experiment

1. Add an entry to the lab's `experiments` in `src/labs.ts`: `id`, `slug`, `title`, `summary`, `topic` (all in both languages), `thumb`,
   `status`, and `source` (repo, build command and output folder, or a plain `folder`).
2. If it needs a new card drawing, add a `ThumbKind` and a function in `src/thumbs.ts`.
3. If it has a printed guide, put the PDF in `public/guides/` and set `guideFile` to its name: the card and the home page
   then link it. `npm test` fails when a named file is missing. (`guide` is something else: the practice number on the card.)
4. If it is in a new repo, add the checkout to `deploy.yml`.
5. The simulation must use relative asset paths (Vite `base: './'`) and accept `?lang=en|es`. Use `status: 'soon'` until it is ready.
6. `npm test`, then `npm run assemble`.

Experiments that live in one app share `slug` and `source` and differ by `query` (e.g. `exp=xrf`): the app is built and
copied once.

## Add a laboratory

1. Add a lab object (`id`, `slug`, `title`, `summary`, `experiments`) to `labs` in `src/labs.ts`.
2. That is all: the lab page `/<slug>/` is generated from the data (`vite.config.ts`, `scripts/pages.ts`) and the chooser
   card appears. Then add its experiments as above.

## Desktop programs (Windows and Linux)

`desktop/` is an Electron app (its own `package.json` and lockfile) that carries the assembled `dist/` and works with no
internet: the site is served from `app://vlabs/`, no network port is opened, and every other request is refused. The one
simulation that loads three.js and KaTeX from a CDN gets bundled copies: `desktop/vendor.cjs` takes them from
`desktop/node_modules` at the exact versions the site asks for, and fails the build when a source asks for another version
or another CDN (then update the pin in `desktop/package.json`). Without a usable GPU, WebGL runs in software
(SwiftShader). A lab guide opens in its own window with the built-in PDF viewer (print and save). Saved work stays in the user's profile folder between runs.

```bash
npm ci && npm run desktop      # assemble the site, then package into desktop/out/
npm --prefix desktop start     # or run it unpackaged (needs an assembled dist/)
```

Linux builds the `.deb` and the AppImage. The Windows installer (NSIS) needs Windows or `wine`; CI builds it.

### Publish a new version

1. Set `version` in `desktop/package.json` (the only place), then `npm --prefix desktop install` to update the lockfile,
   and merge to `main`.
2. `git tag vX.Y.Z && git push origin vX.Y.Z` (the tag must match the version), or
   `gh workflow run desktop.yml --ref main`.
3. Nothing else: the workflow publishes a pre-release, installs it on clean Windows and Ubuntu machines (`desktop-check.yml`: opens the
   home page, a guide and three experiments, keeps screenshots as artifacts) and only then makes it the latest release. If the check
   fails, the pre-release stays unoffered: delete it with its tag, fix, and run again. `gh workflow run desktop-check.yml -f tag=vX.Y.Z`
   repeats the check on any release.

`.github/workflows/desktop.yml` assembles the site with the deploy keys, packages it on Ubuntu and Windows, and creates
the release with the installers (also under names without the version, which the website links to) and
`SHA256SUMS.txt`. After the check it redeploys the site: the home page shows "Download for Windows / Linux" only when the repository
has a release (`deploy.yml` sets `VITE_DOWNLOADS=1`), and never inside the desktop program.

### Install (for students)

- **Windows** (64-bit): download `VirtualPhysicsLab-windows-x64-setup.exe` and open it. It installs for the current user
  (no administrator rights), adds Start menu and desktop shortcuts and starts. The program is not signed, so Windows may
  show a SmartScreen warning: **More info**, then **Run anyway**. Uninstall from Settings, Apps.
- **Debian, Ubuntu, Mint** (64-bit): open `VirtualPhysicsLab-linux-amd64.deb` with the software installer, or
  `sudo apt install ./VirtualPhysicsLab-linux-amd64.deb`. Then open "Virtual Physics Lab" from the menu.
- **Other Linux**: `chmod +x VirtualPhysicsLab-linux-x86_64.AppImage` and open it; nothing is installed.

## Licence

Code: MIT (`LICENSE`). Content: CC BY 4.0 (`LICENSE-CONTENT`). Each simulation has its own licence in its repository.
