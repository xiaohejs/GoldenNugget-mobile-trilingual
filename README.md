# Cyanide Terminus RepoTweaks Source

A public JavaScript tweak source for Cyanide Terminus **RepoTweaks Store**.

Add this URL in Cyanide:

```text
https://raw.githubusercontent.com/xiaohejs/GoldenNugget-mobile-trilingual/refs/heads/cyanide-repotweaks/repotweaks.json
```

In Cyanide: **Sources 鈫?add source 鈫?paste URL 鈫?refresh**.

## Included

- **Atria Home Screen Layout** (`xiaohejs.atria-home-layout`)
  - Atria-style Home Screen columns/rows and icon-name switches
  - Off by default
  - Cyanide Terminus / iOS 27.0鈥?7.2.1
  - This is a JavaScript layout subset, not jinsb's native Atria tweak.
- **Atria Welcome Label** (`xiaohejs.atria-welcome-label`)
  - Safe prototype 2.1.7, off by default
  - **No** layout/provider/inset changes and **no** weather image
  - First-page-only label with layer zPosition raised above widget layers
  - User X/Y position sliders (relative to page safe-area top) and color picker
  - Tap-to-edit; 2-second visibility/save timer only
  - Withdrawn experimental builds 1.0.5鈥?.0.8 remain under `experiments/` and are
    not part of `repotweaks.json`
- **Cyanide Status HUD** (`xiaohejs.status-hud`) 2.2.0
  - One JS, always-on-top FPS-only overlay; off by default
  - FPS measured with a SpringBoard `CADisplayLink`
  - Nine position switches and text/background colors
  - CPU/RAM/network/temperature and their native StatBar scanning were removed
  - Keep Alive must stay enabled for the Cyanide app's JS timer to keep running
  - No layout, icon, widget or provider changes
- **Air Snow** (`xiaohejs.air-snow`) 1.0.0
  - JS port of the Air Snow falling `@xiaohejs` / snowflake overlay; off by default
  - 4-8 columns, 4-10 instances per column, fall and spin sliders
  - Text/snowflake switch; no JS timer after setup
  - Uses `CAEmitterLayer` in a dedicated SpringBoard overlay window

The earlier layout-mutating builds were withdrawn after reports of lock-screen
lag/freezing and incorrect placement. If an old override is installed, refresh
the source, remove/uninstall it, and respring before enabling 2.1.7.

### Safe prototype parameters

- `atriaWelcomeEnabled` 鈥?default `false`
- `atriaWelcomeText` 鈥?default `%GREETING%, user`
- `atriaWelcomeHorizontal` 鈥?default `16`; leading offset from the page's left (0鈥?00). Renamed so the default applies to existing installs.
- `atriaWelcomeTopInset` 鈥?default `0`; slider range 0鈥?00, with a fixed upward bias of 10pt in the script (effective default Y = -10). Renamed so the new default applies to existing installs.
- `atriaWelcomeColor` 鈥?default `#FFFFFF`; text color (#RRGGBB or #RRGGBBAA)

The label is added to the first Home Screen page only and positioned at (page
left + X, page safe-area top + Y) using Auto Layout constraint constants. Its
CALayer `zPosition` is raised so Home Screen widget layers cannot cover it;
because it remains a page subview it does not follow other pages. It does not
reserve Atria's 60pt grid space. `%TEMPERATURE%` and `%LOCATION%` become `--`
and `Unknown`. There is no weather image. Cyanide must stay alive for the
2-second visibility/save timer; a respring removes the label and it returns when
the tweak runs again.

## Status HUD FPS source

The HUD is FPS-only. CPU/RAM/network/temperature and the native StatBar label
scanning were removed in 2.0.0; there is no longer any dependency on a built-in
StatBar label or a custom native bridge.

A retained `CADisplayLink` is installed in SpringBoard and appends itself to an
`NSCountedSet` target. The JS timer reads `countForObject:` and clears it once
per tick. The counted set uses constant memory even if Cyanide is suspended and
the timer cannot clear it. RepoTweaks timers run in Cyanide; the HUD relies on
Cyanide's live SpringBoard main-loop pump (`[LIVE] SpringBoard run loop between
calls: on`) to deliver display-link callbacks. The previous manual
`NSRunLoop runUntilDate:` fallback failed on iOS 27 and was removed in 2.0.0.

Cyanide's **Keep app alive in background** (Keep Alive) must remain enabled:
without it iOS can suspend Cyanide and the JS timer cannot update the HUD window.
If the HUD reports a lower than expected FPS, compare with the HUD disabled; the
remaining display-link and Cyanide live-pump path is required for FPS itself.

2.1.0 checks `SBLockScreenManager` (`isLocked` / `isUILocked`) once per second.
While the device is locked it pauses the SpringBoard CADisplayLink, clears the
frame counter, and skips FPS reads/updates. On unlock it resumes the link and
starts a fresh FPS window; long timer gaps after sleep are also discarded. This
prevents the frame counter and remote HUD updates from accumulating while the
screen is off.

### Status HUD parameters

- `hudEnabled` — default `false`; whole FPS overlay
- Position switches (enable one; top-left is the fallback if none is on):
  - `hudPosTopLeft`, `hudPosTopCenter`, `hudPosTopRight`
  - `hudPosMiddleLeft`, `hudPosCenter`, `hudPosMiddleRight`
  - `hudPosBottomLeft`, `hudPosBottomCenter`, `hudPosBottomRight`
- `hudTextColor` — default `#FFFFFF`
- `hudBackground` — default `#000000A0`

Cyanide's settings UI has no dropdown row type, so position is nine independent
switches. It is not a text field and requires no typing or dragging. If several
switches are on, the highest row wins. There is no native StatBar label alpha to
restore when the HUD is disabled.

## Air Snow JS source

Air Snow is a JS port of the native Air Snow effect. A dedicated transparent
`UIWindow` is installed in SpringBoard and contains one `CAEmitterLayer` per
column. The layers' emitter cells use the same two images as the native build:

- `@xiaohejs` white text card with dark shadow, 63x15pt at 3x
- white SF Symbol `snowflake` (base64 24x24px fallback if the symbol is
  unavailable)

The emitter columns are positioned with a hidden stack view at the top of the
screen. The JS only sets up the layers; **there is no timer and no per-frame JS
call** after setup. Core Animation keeps falling and spinning the particles.
Disabling the tweak hides the overlay and removes its root view; a SpringBoard
restart or respring also removes it.

### Air Snow parameters

- `snowEnabled` — default `false`
- `snowUseText` — default `true`; `false` uses the snowflake image
- `snowColumns` — default `8`; range `4-8`
- `snowInstances` — default `8`; range `4-10` particles per column
- `snowFallDuration` — default `16` seconds; range `8-30`
- `snowSpinDuration` — default `32` seconds; range `8-60`

The `@xiaohejs` text is white with a dark shadow, like the native Air Snow
branch. On a white background the dark shadow remains visible.

## Repository layout

```text
.
鈹溾攢鈹€ repotweaks.json                 generated feed; do not edit by hand
鈹溾攢鈹€ source-config.json              repo name, author, raw URL base
鈹溾攢鈹€ tools/
鈹?  鈹斺攢鈹€ build_source.py             scans tweaks/*.js and metadata
鈹溾攢鈹€ tweaks/
鈹?  鈹溾攢鈹€ air-snow.js
鈹?  鈹溾攢鈹€ atria-home-layout.js
鈹?  鈹溾攢鈹€ atria-welcome-label.js
鈹?  鈹斺攢鈹€ status-hud.js
鈹斺攢鈹€ .github/workflows/build-source.yml
```

## Adding a tweak

1. Drop a `.js` file in `tweaks/`.
2. Add the metadata comments at the top of the file (see below).
3. Commit and push to the `cyanide-repotweaks` branch.
4. The GitHub Action regenerates `repotweaks.json` and commits it.
5. Cyanide's Sources tab refresh picks up the new tweak.

Metadata block:

```js
// @repo-id xiaohejs.example
// @repo-name Example Tweak
// @repo-description What it does.
// @repo-version 1.0.0
// @repo-author @xiaohejs
// @repo-symbol sparkle
// @repo-minIOS 27.0
// @repo-maxIOS 27.2.1
// @repo-compatibilityNote Optional note shown in Cyanide.
// @repo-unsupportedMessage Optional message shown when blocked.
```

The build script also defaults some values, but fill all four main fields for a
proper source listing:

- `@repo-id` 鈥?stable, unique id
- `@repo-name` 鈥?display name
- `@repo-description` 鈥?short description
- `@repo-version` 鈥?semver; bump it whenever the JS changes
- `@repo-symbol` 鈥?optional SF Symbol name
- `@repo-author` 鈥?optional, overrides the repo author
- `@repo-minIOS` / `@repo-maxIOS` 鈥?optional compatibility bounds
- `@repo-compatibilityNote` / `@repo-unsupportedMessage` 鈥?optional
- `scriptURL` is generated from `source-config.json` and the filename

The JS `@param:` lines are read separately by Cyanide QuickLoader/RepoTweaks for
the tweak's settings UI. They are not source metadata.

## GitHub Actions

`.github/workflows/build-source.yml` runs on pushes touching `tweaks/`,
`source-config.json`, the build script, or itself:

1. Regenerate `repotweaks.json`.
2. Validate JSON (`python -m json.tool`).
3. Check every JS file with `node --check`.
4. Commit `repotweaks.json` if it changed.

The workflow needs **Read and write permissions** under
**Settings 鈫?Actions 鈫?General 鈫?Workflow permissions** (the workflow requests
`contents: write`).

## Updating

Edit the JS and bump `@repo-version` in the same file. Push. After the Action
finishes, refresh the source in Cyanide. Cyanide compares the source version and
shows an update badge when it is newer than the installed copy.

If the feed does not change, the workflow does not create a commit.

## Source URL options

Raw GitHub URL (currently used):

```text
https://raw.githubusercontent.com/xiaohejs/GoldenNugget-mobile-trilingual/refs/heads/cyanide-repotweaks/repotweaks.json
```

The script URLs inside `repotweaks.json` use the raw URL from
`source-config.json`. If this feed is later moved to a dedicated repository,
update `repository`, `branch` and `baseURL` in `source-config.json`; the Action
then regenerates the script URLs. GitHub Pages is optional; the current branch
feed does not require it.

## Notes and limits

- Cyanide RepoTweaks Store only hosts **JavaScript tweaks**. Native SpringBoard
  tweaks and IPA files are not supported by this feed.
- No custom source/tweak PNG icons: use SF Symbols for `symbol`.
- `scriptURL` must be absolute HTTPS. Cyanide rejects HTTP.
- `id` must be unique and stable.
- The feed requires at least one valid tweak.
- Only publish code you trust; repository JS can call Cyanide RemoteCall helpers
  and run with SpringBoard-level power.

## Credits

- Atria 鈥?ren7995
- jinsb 鈥?34306
- Cyanide Terminus 鈥?kolbicz
- Home-grid mechanics referenced from Cyanide's SBCustomizer implementation.

Official Cyanide documentation:
[Set Up a Tweak Repository](https://github.com/kolbicz/Cyanide-terminus/blob/beta-12/Cyanide/installer/JSTweakDocsViewController.m)
and
[RepoTweaks validation](https://github.com/kolbicz/Cyanide-terminus/blob/beta-12/Cyanide/tweaks/RepoTweaks.m).
