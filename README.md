<img src="assets/icon.svg" width="64" height="64" alt="">

# WHM Hobbyverse

A mobile-first 3D scale-model workshop. Choose a T-34/85, a T-14 Armata, or the original Gate 0 paint study. Projects autosave in this browser and can be exported as JSON.

## Run locally

```sh
npm ci
npm test
npm run dev
```

Use `npm run build` and `npm run preview` to check the production PWA. Service workers require HTTPS or localhost. The ChatGPT Sites deployment serves the static `dist/` directory at the origin root.

## Workshop

- Use **Sơn** to paint with one finger or the mouse and **Xoay** to orbit. Pinch and drag with two fingers to zoom and orbit. On desktop, scroll to zoom.
- Attach or detach the tracks, upper hull, turret, and barrel. Detaching a parent also detaches its dependent parts. Reattach those parts in order to continue where you left off.
- On either maker blueprint, change the size and coverage of the manual brush or choose Wash for stronger deposition near face boundaries. Undo and redo are available for recent strokes during the current session.
- Open **Xuất bản sao** to download the current project or use the import button to restore a backup. Import asks before replacing the saved project for that model. One local project is maintained per blueprint, including the original Gate 0 save.

[Model references and verification checklist](docs/GATE_0_1.md) · [Original MVP brief](docs/MVP_BRIEF.md)
