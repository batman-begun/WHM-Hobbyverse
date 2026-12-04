# Gate 0 and Gate 1

## Model sources

The two maker models use original procedural geometry. The references establish each exterior silhouette. Neither reference imagery nor third-party meshes are included.

- **T-34/85** uses the late-1944 Factory No. 112 example held by The Tank Museum. The workshop represents its sloped hull, exposed road wheels and rounded turret with a cupola. [The Tank Museum collection](https://tankmuseum.org/tank-nuts/tank-collection/t-34-85)
- **T-14 Armata** uses the May 2015 parade exterior as the reference. The workshop represents its longer hull, side skirts and angular turret. [U.S. Army ODIN vehicle profile](https://odin.t2com.army.mil/WEG/Asset/T-14_Armata_Russian_Main_Battle_Tank)

Both are simplified exterior models. The original Gate 0 phôi remains available with its original paint surface identifiers.

## Paint and persistence

Paint is stored per face in project-local 512 × 512 textures. Only the closest visible surface can receive a mark. Chassis, hull panels and turret shell accept paint. The gun, tracks and small raised details can occlude paint. A freehand stroke can move to a neighboring panel, but the brush footprint is clipped by the current panel at a seam. Wash uses face UV proximity to approximate accumulation at panel edges. It does not simulate physical fluid flow.

Undo and redo retain a memory-bounded history for the current model session. The resulting paint state, assembly, and angles persist across reloads. Browser quotas vary. If a save fails, export the project before leaving. Import expects a supported backup up to 8 MB. Gate 0 version-1 backups retain their existing identity and texture keys when next saved.

## Physical device acceptance

Use a production HTTPS URL in Android Chrome and iOS Safari. On each device, record the device model, operating system, browser version, first-load time, and any input or rendering issues.

1. Open the workshop. Orbit, pinch to zoom, and paint an intentional stroke. Verify paint stays put when the camera moves and a two-finger gesture leaves no mark.
2. On both maker blueprints, vary brush radius and coverage, try Wash, undo a mark and redo it. Detach and reattach a painted part, change the turret and barrel angles, then reload. Confirm the same paint, parts, and angles return. Export and re-import the project.
3. On the same device, install the app from the browser and open it from the home screen. Allow the first online load to finish. Enable airplane mode, fully close the app, reopen it, and verify an existing project can be opened and edited. Record any sign-in or origin restrictions encountered on the hosted preview.
4. Check a representative mid-range phone for sustained rendering and touch-to-paint delay. Record measured frame times and p50/p95 paint latency before setting release budgets.
