# Mom & Gord V2 — feature-preservation comparison

Date: 2026-12-23  
Repository: `ferneyhough/clanker-os-site`  
Working branch: `work/mom-gord-v2-preserve-demo`  
Baseline commit: `415f079eaf161ad22089498c265442737271b35e`

## Scope and safety

This is a source-level comparison of the existing `demo.html` and the supplied `clanker-final-product-mock-up.html`. It is not a live-browser or service-availability certification. The existing `demo.html` remains untouched on this branch. The new experience must remain a separate candidate until the feature matrix has no unresolved regressions and the candidate passes browser and integration tests.

Personal desktop starter apps (including Steam, VLC, PRISM, µTorrent Web, MTGA, Roblox Player and Xbox) are not website components. IObit Driver Booster is excluded.

## Source inventory

| Item | Existing demo | New mock-up |
|---|---:|---:|
| File size | 4,358,974 bytes | 2,460,075 bytes |
| Lines | 13,619 | 6,913 |
| Element IDs | 617 | 405 |
| Button elements | 735 | 486 |
| Inline JavaScript | Source includes application logic and service/player helpers | One inline script, about 2.38 MB |
| External integrations visible in source | HLS.js, multiple stream endpoints, weather/news/provider probes and Coordinator-related logic | Open-Meteo, TVMaze, Nager.Date, Radio Browser, Wikipedia, iTunes, Open Library, ESPN, CBC Sports, JokeAPI, OpenFoodFacts and Pollinations endpoints |

Counts are static-source counts, not proof that the controls or integrations work.

## Feature comparison

Status meanings:
- **Present in source**: identifiable implementation or feature surface exists; runtime success is not implied.
- **Candidate-only**: mock-up introduces a feature surface not established as present in the current demo.
- **Regression risk**: current demo has deeper source-level handling that must not be lost when adopting the mock-up.
- **Unverified**: needs browser or service testing.

| Area | Existing demo evidence | Mock-up evidence | Required treatment |
|---|---|---|---|
| Navigation / responsive shell | Large single-page application with mode/layer navigation and room routing | Large navigation and room map | Preserve every existing route; test every visible navigation item and mobile layout |
| Profiles / family / guest | Everyday, Family and Jef layers; profile switching; guest gate surfaces | Mom-first, family, guest and profile-switch surfaces | Preserve profile boundaries and guest experience; test state isolation |
| Search / notifications / inbox | Search, notification, inbox and draft-related functions in source | Notifications, inbox, drafts and activity surfaces | Compare behaviour, persistence and profile visibility |
| TV / live media | HLS player helpers, channel stream resolution, queue, playback controls, record action and PVR shelf | Live guide, Canadian guide, channel/player and recording surfaces | Preserve current playback and PVR behaviour; verify each stream and recording path independently |
| Sports | Sports, picks, standings and direct-play helpers in source | NHL/live game, play-by-play, clips, picks and history surfaces | Keep working existing sports paths; validate sources and region restrictions |
| Music / audio | Music preview, radio, queue and player helpers in source | Beat Lab, instruments, pedals, sequencer, piano roll, mixer, effects, trainer, radio and audio rooms | Candidate expands music studio substantially; wire real audio generation/playback/export before claiming functionality |
| Jobs / Coordinator | Coordinator state, health, receipt, worker and task-card helpers in source | Agents board, queue, hand-offs, Scout and Coordinator promises | Keep actual Coordinator connection; mock-up UI must not simulate live worker state |
| Guardian / security | Guardian, gates, checks, notes and case-related functions in source | Extensive Guardian, family shield, deepfake, AI trust and case-file surfaces | Do not present conceptual cards as active protection; connect only verified lawful capabilities |
| GameHub / online / XR | GameHub, match, tournaments, avatar arena, XR and Minecraft-related surfaces in source | Extensive online play, FairPlay, XR and multiplayer rooms | Candidate additions require real backend, matchmaking and shared-state tests; no fake online status |
| ModHub | ModHub, load-order, conflict/dependency and platform helpers in source | Load-order, conflict checks, creation studio, platform compatibility and community sharing | Preserve current mod workflows; verify actual supported managers and game-specific data |
| Creator / making / 3D | Creation, media and project workflow surfaces in source | Extensive creator tools, 3D/rig/animation, licensing and publishing surfaces | Candidate-only until file operations, exports, rights checks and project persistence are implemented |
| Weather / news / radio / library | Wire probes and media/provider helpers in source | Named public data endpoints and discovery surfaces | Test endpoints, quotas, CORS, regional availability, attribution and failure states |
| Persistence / offline | Existing state and application-specific flows require targeted inspection | Original mock-up source had no browser persistence; a separate prototype patch now adds browser-local persistence only | Do not replace existing persistence; design explicit storage and offline behaviour before migration |
| External services / API keys | Existing demo has service probes and stream URLs; credentials must stay server-side | Mock-up uses direct public endpoint calls and includes one fetch call in static source | Move secrets behind server-side endpoints; apply timeouts, schema validation, rate limits and safe fallbacks |
| Accessibility / usability | Existing responsive styles and keyboard/focus styling in source | Extensive controls and labels, but runtime accessibility is unverified | Test keyboard, focus, contrast, screen readers, touch targets and reduced motion |

## High-risk findings before adoption

1. The mock-up is a large standalone prototype, not a verified replacement for the current demo.
2. A browser-local persistence patch has been added to the candidate copy. It restores known STATE keys and observes nested mutations. It is not account sync, server persistence, or evidence that simulated services are real.
3. The mock-up's one visible `fetch()` call and external endpoint references do not establish reliable integrations. Several surfaces are much broader than the source's integration layer.
4. The existing demo contains deeper media/player/PVR and Coordinator helper paths. Replacing it wholesale would risk losing functionality.
5. The existing demo's embedded stream URLs must be tested for current availability, geo restrictions, rights and playback behaviour; source presence is not a guarantee of playable channels.
6. Both files are large monoliths. Wiring should be done in small, testable feature slices with clear boundaries rather than merging the two scripts wholesale.

## Implementation order

1. Freeze the existing demo as the baseline and keep it available.
2. Complete a route-by-route inventory and identify each existing control's real action and state dependency.
3. Create the new Mom & Gord experience as a separate candidate, preserving the existing demo as a fallback.
4. Wire shared shell, profile switching, navigation, search and notifications first.
5. Wire media using the existing tested player/service paths; separately verify live playback, queue, record and PVR.
6. Connect Coordinator/Jobs Board to real status and task APIs; remove simulated live claims.
7. Wire music, sports, GameHub, ModHub, Guardian and creator workflows in isolated slices.
8. Add persistence, offline/error states, accessibility and responsive QA.
9. Run automated interaction tests plus manual end-to-end checks. Only then consider changing the live entry point.

## Acceptance gate

No replacement of the existing demo until:
- every existing route and working interaction has a mapped equivalent or an explicitly approved retirement;
- no existing working feature is lost;
- every new visible control has a real action, or is clearly labelled as unavailable/not connected;
- persistence, profile separation and offline/error behaviour are tested;
- external integrations have verified success and failure behaviour;
- media playback, recording and Coordinator status are tested against real services;
- desktop and mobile browser QA passes.

## Current verification

- Existing source fetched from GitHub at baseline commit above; `demo.html` blob SHA: `4e5b66f8924e2b1ca9a1b908300ac7a2384f9b0f`.
- Supplied mock-up ZIP integrity/listing checked; it contains one HTML file. The extracted HTML passed `node --check` for its inline JavaScript.
- A candidate copy with browser-local state persistence was generated separately as `Mom-and-Gord-Mockup-v2-local-persistence.html`; original mock-up and existing demo files were not overwritten.
- `node --check` passes on the patched inline JavaScript.
- A Node VM behavioural test passes for top-level writes, nested array/object mutations, and restoration on a subsequent load.
- Headless Chromium runtime QA is blocked in this environment (`ERR_BLOCKED_BY_ADMINISTRATOR` for both file and local HTTP navigation); visual/browser interaction QA remains outstanding.
- The persistence implementation is also committed separately at `mom-gord-v2/persistence.js`.
- No production file has been changed or deployed.
