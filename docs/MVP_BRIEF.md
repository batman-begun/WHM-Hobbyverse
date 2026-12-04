# Digital Hobbyverse — MVP Brief

**Status:** Original product brief and staged acceptance criteria  
**Updated:** 2026-12-04  
**Purpose:** Define what the first testable product should prove before building the full platform.

**Deployment and coding boundary:** ChatGPT Sites is the intended deployment target and is expected to provide the hosted frontend/backend environment. This repository should avoid dependencies on separately operated infrastructure. The original handoff was source-only. The follow-up authorizes builds, a private Sites preview and Gate 0–1 verification. See [the current build and device checklist](GATE_0_1.md).

## Product direction

Build a mobile-first, installable web app for completing and keeping digital scale-model projects. The first experience uses two recognizable tank models to test one shared journey across assembly, painting, collection/exhibition, and a small tabletop play loop. The product should feel like a model-making hobby, not only a paint sandbox or a battle game.

The first MVP is for learning whether people enjoy making a model, value the resulting personal artifact, and want to continue using it in other parts of the hobby. It is not market validation or a production launch.

## Decisions carried forward

| Decision | Status | Notes |
|---|---|---|
| Mobile-first web app | Locked | Touch is the primary interaction. Desktop and tablet remain supported. |
| PWA distribution | Locked | Installable from the browser and launches in a standalone window where supported. No native Android or iOS app in this scope. |
| Deployment environment | Locked | Handoff to ChatGPT Sites. Do not add a separately operated backend, database, API service, or runtime CDN dependency unless the deployment contract later requires it. |
| Two initial blueprints | Locked | T-34/85 and T-14 Armata. Each needs one selected, documented exterior configuration; variant details must be verified before asset production. |
| Shared project identity | Locked | Assembly, paint, saved collection, exhibition, and battle all use the same user-owned model instance and paint state. |
| Human-directed craft | Locked | Manual paint remains manual. No automatic fill, edge snapping, auto-paint, or generated image standing in for an interactive 3D model. |
| Guest-first access | Recommended | Users should be able to try the core loop without registration. Account and cloud sync are not needed to validate the first slice. |
| Local persistence and export | Recommended | A locally saved project must survive reload and be exportable as a backup. Browser storage alone is not a permanent archival promise. |
| Original implementation assets | Locked | Build or commission assets with traceable provenance. Do not reuse third-party models, kit scans, logos, or protected marks without compatible rights. |

## Primary user journey

The product should let users enter at different points. The main maker journey validates cross-module continuity; a battle-first path avoids making painting a prerequisite.

```mermaid
flowchart LR
  A[Open or install PWA] --> B[Choose T-34/85 or T-14]
  B --> C[Inspect and assemble exterior parts]
  C --> D[Adjust turret and barrel]
  D --> E[Prime and paint by hand]
  E --> F[Save project and return later]
  F --> G[Collection and display]
  G --> H[Place same instance on tabletop]
  B --> I[Use a ready-to-play instance]
  I --> H
```

### Journey expectations

1. **Open:** show a real interactive model quickly. Permit a guest to inspect and rotate it before asking for an account or payment.
2. **Choose a model:** compare the two blueprints and start either an assembly project or a ready-to-paint instance.
3. **Assemble and adjust:** join a small set of meaningful exterior groups. Rotate the turret and adjust the barrel. Avoid simulating every fastener or internal component.
4. **Paint:** use a shared manual painting tool on either model. Preserve visible input differences and let the user control camera, zoom, and precision.
5. **Keep working:** autosave to local storage, show recovery state, reopen the same instance, and offer a project backup/export path.
6. **Collect and exhibit:** name the project, see its current state in a small collection, and place it on a simple display base with controllable lighting and camera.
7. **Play:** optionally place the same saved instance into a tiny local tabletop scenario. Also allow a ready-to-play model so painting is never required to try the play loop.

## MVP scope

### Included

- A responsive, installable PWA with a mobile touch layout and desktop/tablet controls.
- Two distinct, original 3D exterior models: one selected T-34/85 configuration and one selected T-14 configuration.
- A shared model catalog and project data format; no separate hard-coded paint implementation per vehicle.
- A constrained assembly flow with stable part identifiers for the major exterior groups and clear feedback for attach/detach actions.
- Turret rotation and limited barrel elevation where supported by the chosen model configuration.
- A manual brush with color, radius, opacity/flow, freehand strokes, undo/redo, and at least one additional surface-aware technique chosen after a technical spike (wash or drybrush).
- Paint persistence that remains attached to the correct parts through camera changes and supported assembly changes.
- Local project autosave, reload/recovery, project naming, and a user-invoked backup/export and import path.
- A small collection view and a simple exhibit/photo mode; no open-ended scene editor.
- A tiny, local tabletop loop using both model types: place a model, measure and move it, resolve a simple turn/objective interaction, and reach an explicit end state. No online matchmaking or account backend.
- A ready-to-play entry path and a maker entry path, so the product can test whether cross-module use is voluntary.
- Basic privacy-conscious event instrumentation only if needed for usability research; no sensitive data collection by default.

### Explicitly out of scope

- Native Android/iOS clients, app-store packaging, or platform-specific native code.
- Multiplayer servers, public matchmaking, ladders, chat, and social feeds.
- Payments, subscriptions, a marketplace, peer-to-peer trading, or real-money item transfers.
- Public user-generated content hosting and moderation workflows.
- Full sculpting, unrestricted kitbashing, arbitrary geometry edits, or a generic procedural model generator.
- Detailed interior assembly, animated track links, or simulation of every construction step.
- A complete rules system, campaign, large army roster, or competitive balance program.
- Full diorama or city-building tools, multiple universes, and a large content catalog.
- Automated painting, AI beautification, or generated imagery presented as interactive 3D functionality.

## Cross-model UX checks

Use the same task set on both models. The second blueprint is a test of whether the product architecture handles a different shape and part layout without changing the user's mental model.

- Select a small part, inspect it from a useful angle, and attach or detach it without accidentally selecting a neighboring part.
- Reach a partially occluded surface by camera movement or supported part removal; do not paint through an occluding surface by accident.
- Paint a line near a sharp edge and a broad stroke across a curved surface. The output should reflect the actual input path and brush footprint.
- Rotate the model during work, then verify the mark remains on the intended surface.
- Save, reload, and continue. Reopen the project on the same browser and verify both assembly and paint state.
- Change a supported assembly state and verify paint on unchanged parts remains intact.
- Move the saved project into exhibit mode and tabletop mode without replacing its appearance with a generic model.
- Use the ready-to-play path to verify that painting is optional.

## Acceptance gates

### Gate 0 — PWA and 3D interaction spike requirements

- The app installs to the home screen and launches in standalone mode on the selected Android Chrome and iOS Safari test devices, subject to platform support.
- A cached app shell opens again without a network connection. Once the starter model is available locally, the basic inspection and project workflow has a documented offline behavior.
- The 3D model responds to touch orbit/zoom and desktop pointer controls without gesture conflicts.
- One real brush stroke can be deposited on a 3D surface and remains attached while the camera moves.
- On deployment, record actual devices, browser versions, frame-time observations, memory or context-loss issues, and any platform limitations. Do not claim device coverage from desktop simulation.

### Gate 1 — Maker loop

- A user can open a guest project, assemble selected exterior parts, paint by hand, undo/redo, save, reload, and continue.
- On both blueprints, changing stroke position, radius, or opacity changes the visible result; strokes are not snapped to idealized boundaries.
- An intentional miss or overpaint is possible and can be undone. Camera gestures do not silently create paint.
- Saving and reopening preserves model identity, part configuration, and paint state. Export/import round-trip does not silently drop supported project data.
- Known limits for seams, backfaces, occlusion, texture detail, and unsupported gestures are documented.

### Gate 2 — Collection and exhibit loop

- A user can keep multiple named project instances of the two blueprints, reopen one, and distinguish blank, in-progress, and finished work.
- Exhibit mode presents the user's actual assembled and painted instance with a simple display setup and image capture.
- Leaving and returning to the gallery does not reset or replace the work.

### Gate 3 — Tiny tabletop loop

- A user can enter a local tabletop scenario with ready-to-play or personally created instances, place both vehicle types, take turns, perform the documented movement/measurement/objective actions, and reach a clear end state.
- The tabletop view uses the saved visual and paint state, while gameplay bounds and measurement rules are explicit and consistent.
- No network population, complete army builder, or finished competitive ruleset is required to pass this gate.

## Provisional UX and quality targets

These are test targets, not measured claims. Adjust them only after recording why the first target was impractical or misleading.

- A first-time user can rotate or zoom the starter model within about 10 seconds of opening.
- A first-time user can make one intentional change within about one minute without being forced through lore, signup, or a battle tutorial.
- A user can complete one small paint task in about five minutes, while free painting remains untimed.
- The app remains usable on at least one real mid-range phone selected for the test matrix. Set a concrete frame-time and load budget during Gate 0 after measuring a representative asset.
- Touch-to-visible-paint delay should feel immediate; measure it on device and record p50/p95 rather than relying on subjective desktop checks alone.
- Recovery messaging must be clear if local storage is unavailable, near quota, or the browser cannot restore the latest autosave.

## PWA requirements

- Ship a valid web app manifest with app name, icons, start URL, scope, theme colors, and standalone display mode.
- Serve over HTTPS in deployed environments; use a service worker for versioned app-shell and approved starter-asset caching.
- Make installation guidance platform-aware. Do not promise identical install prompts or native capabilities on every browser.
- Keep the app shell and the current project usable offline after required files have been cached. Clearly indicate when an asset or cloud-only capability is unavailable.
- Store projects locally using a versioned schema. Include export/import because browser storage can be cleared or evicted.
- Handle app updates without corrupting an open project. Never replace project data silently during migration.
- Avoid requiring push notifications, background execution, or native-only permissions for the core loop.

## Technical decision boundary

The product direction is web-first and 3D-interactive; the implementation stack is not locked by this brief. Start implementation with a small device-tested rendering and paint spike. TypeScript with Three.js/WebGL2 is a reasonable candidate; WebGPU can be an optional enhancement. Choose the persistent paint technique only after checking both models, touch latency, UV behavior, storage cost, and supported mobile browsers.

Keep project data independent from renderer state. Use stable blueprint versions, part IDs, and project schema versions from the beginning. Do not build a broad abstraction for future vehicle categories before the two initial models pass the same workflows.

## Research and evidence plan

Test with people who have different relationships to scale models: physical model hobbyists, aspiring hobbyists, and digital creators. Observe behavior rather than asking only whether the concept sounds appealing.

Record whether each participant:

- starts without help, finds a useful first action, and understands the assembly/paint controls;
- chooses to continue painting after the assigned task;
- saves and returns to their own project;
- chooses exhibit or tabletop use voluntarily;
- can explain what they believe is preserved when they leave the app;
- encounters device-specific difficulty or input fatigue.

Use a small sample as formative research, not a representative market study. Define any quantitative pass thresholds before a later validation study. A successful technical gate does not prove demand or willingness to pay.

## Risks to resolve during implementation

- **Asset quality:** a technically useful model may not be appealing enough to spend time finishing. Select and review the two exterior configurations before producing final assets.
- **Model accuracy and provenance:** use a consistent reference set and record asset origin, licenses, and transformation history. Avoid unlicensed scans or third-party meshes.
- **PWA browser variance:** install UX, offline storage, WebGL limits, and touch behavior vary. Validate on physical devices and document support boundaries.
- **Craft-paint coupling:** part changes and future topology edits can damage paint. Limit supported structural changes and make destructive operations explicit.
- **Battle scope:** keep the local tabletop rules deliberately tiny. Do not allow the battle loop to delay evidence about the maker loop.
- **Skill fidelity vs accessibility:** preserve manual authorship while offering precision controls, undo, camera tools, and optional guidance that does not paint for the user.
- **Persistence expectations:** local save is useful for a prototype but is not permanent cloud backup. Set expectations and support portable project export.

## Gate 0 implementation checkpoint

Build **Gate 0 only**: a ChatGPT Sites handoff-ready PWA shell with one placeholder-quality original 3D tank silhouette, touch and desktop camera controls, one manual persistent brush stroke, and browser-local project recovery. Do not build both final-quality models, the full workshop, or battle before this spike establishes browser and rendering constraints.

Gate 0 source implementation is complete when the above features and deployment handoff are present in the repository. Installation behavior, offline behavior, input handling, paint persistence, and device measurements remain deployment verification work for ChatGPT Sites; no such verification is claimed from this coding environment. Use those findings after deployment to choose the rendering/paint approach and begin the shared maker loop on the first production-quality model.
