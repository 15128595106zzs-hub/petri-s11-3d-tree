# S11 · 3D version tree

A coded visual and audio interface for HCI A2 criterion 9. The tree shows the ancestry of Petri harness versions in a proposed Taylor's University course-group review.

## Run

From this folder run `python -m http.server 8000`, then open http://localhost:8000. No installation or build is required. The browser needs internet for Three.js 0.170.0 and its addons from jsDelivr. If loading fails or WebGL is unavailable, the page displays an indented version list.

## Demo

1. Choose **Tap to enable sound**. Optionally turn on **Read aloud**.
2. Type **f07e** in the search box. The unique match opens automatically.
3. Inspect **n022 / f07e0c55**. The snapshot says both distinct keys verified a delta at or below −1000 bp. Even the best result was **−7000 bp (−70 percentage points)**, so the version was rejected for regression. The card also describes the falling cue.
4. Press Esc to close details, R to reset the view, or M to mute. R and M also work while the search box has focus (short IDs are hex, so they never clash).

## Files and APIs

- `index.html` and `src/style.css` provide the page, CDN import map and responsive layout.
- `data/petri-snapshot.json` is the supplied trimmed Petri replay snapshot of 18 versions, local and unverified.
- `src/data.js` fetches the snapshot, defines the node type and formats deltas.
- `src/main.js` connects selection, shortcuts, audio and dynamic viewer loading.
- `prototype/index.html` is the group's browser prototype (Part C), hosted here with C's agreement. Two small additions: `#S04`-style links open a screen directly, and its S11 screen links back to this demo. In S11, "Back to prototype" and the "Open rejection details (S04)" link on f07e0c55 and 872aaa3d point to it (`PROTOTYPE_URL` in `src/data.js`).
- `src/scene.js` displays parent–child relationships with WebGL via Three.js, OrbitControls and CSS2DRenderer.
- `src/audio.js` uses Web Audio oscillators and gain envelopes for status cues, plus optional Web Speech synthesis.
- `src/ui.js` builds the search results, six-status legend, detail card and 2D fallback.
