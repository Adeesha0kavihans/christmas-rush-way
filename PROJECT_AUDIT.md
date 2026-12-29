# Christmas Rush — Project Audit

**Audit scope:** `index.html` and the files present beside it at the time of review.  
**Source footprint:** One self-contained HTML page (about 1,100 lines / 133 KB), with embedded CSS and JavaScript.  
**Audit-only outcome:** No gameplay, Firebase, or other application code was changed.

## Executive summary

Christmas Rush is a feature-rich Three.js endless runner delivered as a single page. Its game loop, world generation, player progression, missions, combat, audio, interface, and Firebase integrations are implemented together in one inline script. The current structure is compact to deploy but makes changes and regression testing risky: systems share mutable globals, there are no automated tests or build checks in the project, and gameplay, UI, persistence, and rendering are tightly coupled.

The strongest near-term priorities are to establish regression coverage before extracting modules, verify Firestore security rules outside the client, validate persisted and remote data, and reduce avoidable work and resource retention in the render and audio paths. The current visual identity and game balance can be preserved throughout a staged migration.

## Existing features

- **Runner gameplay:** Three-lane movement; keyboard, touch-swipe, and tap controls; jumping, sliding, ramps, collision, invulnerability, boards, and a pursuing snowman.
- **Procedural world:** Six-chunk rolling world with twelve themed zones, rail/road layouts, trains and vehicles, obstacles, coins, power-ups, signs, decorations, snow, and day/night transitions.
- **Progression and customization:** Eight characters, outfits, boards, rocket upgrades, board inventory, battle weapons/items, and selectable rides. The Reindeer Cart and Christmas Car unlock at distance milestones.
- **Rewards and goals:** Coins/stars, a daily gift, best distance, five distance missions, a mission map, rewards, and a downloadable/shareable Christmas wish card.
- **Boss combat:** Frost Krampus and Magma Dragon encounters, weapon shop, attack combos, energy/ultimate attack, healing and combat items, dodge/jump/block patterns, and win/lose flow.
- **Audio and settings:** Procedural Web Audio sound effects and music; volume, snow, and HD graphics settings; local settings persistence.
- **Identity and advertising:** Google sign-in through Firebase Authentication; Firestore-backed ad slots, randomized ad selection, menu/armory placements, a timed in-run banner, and an admin editor shown to a configured verified account.
- **Other UI:** Responsive game/menu/locker/settings screens, privacy policy, donation panel, pause/resume, and mobile full-screen request.

## Current architecture and system relationships

All application concerns live in `index.html`:

1. **Markup and styles** define the HUD, menus, overlays, mission and combat interfaces, and responsive presentation.
2. **External browser dependencies** are loaded from CDNs: Three.js r128, Firebase compat SDK 10.12.2 (app, auth, Firestore), and Google Fonts.
3. **Three.js setup and world construction** create shared geometries/materials, the player and environment, chunk builders, obstacles, collectibles, and the snow/chaser effects.
4. **Shared game state** is held in top-level mutable variables and the `sv` progress object. UI handlers mutate that state; the animation loop reads it and updates gameplay, collisions, camera, environment, and HUD.
5. **Progression/UI catalogs** (`CH`, `LIST`, `RIDES`, `WEPS`, `CONS`, `MS`) drive locker, gear, mission, and reward screens. Mission and ride unlocks connect distance milestones to inventory and selection state.
6. **Persistence** uses `localStorage` keys `xr_shop`, `xr_best`, `xr_set`, and `xr_setv`. Progress and settings remain on the device; Firestore is used for ads, not player saves.
7. **Audio** uses Web Audio with a live music scheduler and optional OfflineAudioContext-rendered loop buffers. Game actions call the shared sound helpers.
8. **Firebase integration** is a second inline script at the end of the page. It initializes Auth and Firestore, exposes ad/sign-in callbacks to the game script, listens to the `ads` collection, and implements the admin editor.

The primary runtime flow is: UI action → shared state mutation → game-loop update/render → collision or milestone → reward/save/UI update. Firebase callbacks are separate but communicate with the page through DOM IDs and `window` functions.

## Identified issues and risks

### High priority

- **Firestore authorization cannot be verified from this workspace.** The page hides the ad editor unless the signed-in user matches a configured email and is verified, but that is only a client-side UI check. No Firestore rules or Firebase deployment configuration are present here. Writes must be restricted by deployed Firestore Security Rules; do not treat the hidden button or the public client config as authorization. Confirm the deployed rules before changing the ad feature.
- **Persistent data is parsed without schema validation.** `xr_shop` and `xr_set` are parsed and applied with `Object.assign`; malformed or stale values can replace expected fields and cause runtime errors or inconsistent purchases/unlocks. Add versioned parsing, field/range checks, and safe defaults before expanding the save format.
- **No automated regression or build setup is present.** The HTML has no project manifest, tests, lint configuration, or documented automated checks. The page currently contains enough interdependent gameplay and reward logic that a structural refactor without characterization tests risks silently changing balance or unlock behavior.

### Medium priority

- **State and system coupling is high.** The animation loop and top-level globals span rendering, collision, movement, UI refresh, audio triggers, mission checks, and ride visuals. DOM lookups and inline handlers are mixed into gameplay and Firebase flows, making isolated tests and debugging difficult.
- **Duplicated/obsolete audio code increases maintenance risk.** `initAudio` and `boom` are declared more than once; later declarations supersede earlier ones. Earlier song data and helpers remain alongside the current track engine. This makes it unclear which path is authoritative and complicates future audio changes.
- **Rendering performs recurring work that can be gated or measured.** The snow position buffer (2,400 particles) is updated and marked dirty every frame even when snow is hidden. Adaptive pixel ratio is present, but there is no broader profiling or device-specific performance budget.
- **GPU resource ownership is not explicit.** Chunk cleanup disposes non-shared geometries, but not materials or textures. Boss projectiles create fresh geometry/material objects and are removed from the scene without disposal. Long sessions and repeated fights should be profiled for GPU resource retention; shared resources must not be disposed along with individual objects.
- **Browser storage is not durable by design.** Coin collection and best-distance updates are not necessarily flushed on every change; saves happen at selected events such as pause, game over, purchases, and mission actions. Unexpected tab closure can lose recent progress. Local save data and the daily reward are also user-editable/client-clock dependent; this is acceptable only if these are intentionally non-competitive local features.
- **Remote ad data has limited shape validation.** The listener accepts every document in the collection and trusts fields such as `text`, `label`, and `link` to exist. Display text is assigned with `textContent`, and links are only shown when they begin with `https://`, which are useful protections; still validate remote records and their lengths/types at the boundary.
- **Dependency delivery is implicit.** Runtime depends on third-party CDN availability and trusted script delivery. Scripts are version-pinned, but there is no integrity policy or offline/failure UX for unavailable libraries. Plan any dependency-loading changes separately and preserve Firebase.
- **Some asynchronous failures are user-invisible or inconsistent.** Firebase sign-in and ad writes report errors, while sign-out and share rejections are not consistently surfaced. Error handling should follow one clear user-facing policy without swallowing unexpected failures.

### Lower priority / product improvements

- Add a small set of explicit loading, WebGL-unavailable, and Firebase-unavailable states instead of relying on a page that may remain partially interactive.
- Improve keyboard focus and accessible names for icon-only controls; verify contrast and small-screen scrolling for overlays.
- Add lightweight diagnostics for frame time, chunk generation, audio initialization, and Firebase listener errors, with no personal data in telemetry.
- Keep the privacy policy aligned with actual service behavior and have its claims reviewed when Firebase, advertising, or data retention changes.

## Recommended improvements

1. **Protect the existing behavior first:** record current control mappings, distance thresholds, prices, reward amounts, boss sequence, and persistence semantics in focused tests or a manual regression checklist.
2. **Establish boundaries without rewriting:** extract pure catalogs and validation helpers first; then isolate persistence, input, audio, UI, world generation, and combat behind small interfaces.
3. **Version and validate saves:** define a schema and migration path for `xr_shop` and `xr_set`; handle invalid values explicitly and retain existing user progress where possible.
4. **Confirm Firebase security:** inspect the deployed Firestore rules and authentication provider/domain settings. Enforce admin-only ad writes in rules, validate ad document fields, and keep public ad reads limited to the intended collection.
5. **Measure before optimizing:** profile representative low- and mid-range mobile devices, then gate hidden snow updates and address measured chunk, draw-call, or resource-lifecycle hotspots.
6. **Preserve service and visual behavior:** retain Firebase Authentication, Firestore ads, current art direction, game balance, and all current features during extraction. Any behavioral or economy changes require separate approval.

## Proposed folder structure

The application files are currently kept flat in the project root. `index.html` remains the standalone game entry, while `public-index.html` is the secondary module-based HTML shell; `node_modules/` and generated `dist/` remain in their standard folders. The tree below is an earlier proposal for a future architecture, not the current layout.

```text
christmas-rush/
├── index.html
├── src/
│   ├── main.js
│   ├── game/
│   │   ├── Game.js
│   │   ├── state.js
│   │   ├── loop.js
│   │   ├── input.js
│   │   ├── collisions.js
│   │   ├── missions.js
│   │   └── combat.js
│   ├── world/
│   │   ├── scene.js
│   │   ├── chunks.js
│   │   ├── zones.js
│   │   └── entities.js
│   ├── player/
│   │   ├── character.js
│   │   ├── customization.js
│   │   └── rides.js
│   ├── audio/
│   │   └── audio.js
│   ├── ui/
│   │   ├── screens.js
│   │   ├── locker.js
│   │   └── ads.js
│   ├── services/
│   │   ├── firebase.js
│   │   ├── auth.js
│   │   ├── advertising.js
│   │   └── saveData.js
│   └── data/
│       ├── missions.js
│       ├── items.js
│       └── zones.js
├── styles/
│   └── game.css
├── tests/
│   ├── saveData.test.js
│   ├── missions.test.js
│   └── progression.test.js
└── firebase/
    └── firestore.rules
```

`firestore.rules` should only be added or deployed after reviewing the actual Firebase project and its existing rules; absence from this workspace does not establish what is deployed.

## Staged migration plan

1. **Baseline and safeguards:** capture manual regression steps for start/pause/resume/game-over, controls, purchases, coins, rides, each mission/reward, both bosses, audio settings, sign-in, and all ad placements. Confirm Firebase deployment configuration/rules with the project owner.
2. **Data boundaries:** introduce a versioned save-data module and tests for valid, old, partial, and corrupt saves. Preserve existing storage keys and migrate data rather than resetting it.
3. **Low-risk extraction:** move static catalogs, constants, and pure calculations into modules while keeping data values unchanged. Add tests for mission thresholds, unlock requirements, and prices/rewards.
4. **Runtime boundaries:** extract input, audio, missions, combat, and UI one at a time. Keep a single authoritative game state and route existing DOM events through explicit interfaces.
5. **World/render lifecycle:** extract the scene and chunk builders; document ownership of shared versus per-entity GPU resources. Optimize only against recorded profiles.
6. **Firebase and ads:** isolate Firebase initialization and ad rendering; validate Firestore records; verify and document server-side rules before changing admin access. Preserve Google sign-in and existing ad surfaces.
7. **Build/deployment and final regression:** add only the minimal project tooling needed for the chosen module format, then run automated checks and the complete feature checklist on desktop and mobile browsers.

At every stage, keep a working page and compare gameplay, UI, persistence, and Firebase behavior against the baseline. Do not combine extraction with gameplay rebalance, feature removal, or a framework rewrite.
