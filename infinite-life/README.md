# Infinite Life — Early Playable Prototype

Infinite Life is a phone-first, single-player life simulator. Each new life begins as a randomly generated newborn with a family, home, personality, birthplace and starting circumstances.

## Current playable systems

- Newborn generation, family members, basic needs and care actions.
- Monthly aging and life-stage activity changes, with no fixed 60-year gameplay cap.
- Local saves using the stable `infinite-life-save-v1` key, with a recovery backup for malformed save data.
- A real Three.js WebGL first-person scene for the home, generated neighborhood street and enterable building interiors.
- Mobile HUD with a dynamic left-side joystick, right-side camera look, sprint, jump, interact, care actions, inventory, phone and map panels.
- Deterministic neighborhood scene variation based on the world seed and coordinates.
- Service-worker caching for the app shell and local Three.js engine.

## Run locally

Serve this folder over HTTP, for example:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000/` (or the appropriate `/infinite-life/` path if serving the repository root).

## Offline behavior

The first successful online visit is needed to download the app and install the service worker cache. After the cache is installed, the app shell and bundled Three.js engine are available offline. Saves remain local to the browser/device; there is no cloud synchronization or full background world simulation yet.

## Current limitations

This is an early prototype, not the finished infinite-world simulator. The outdoor 3D scene is a generated street segment that changes with the world seed/chunk; it is not yet a fully streamed, continuous city. Interiors are simple prototype spaces. NPCs, relationships, careers, economy, properties, vehicles, travel, law/crime, combat, and long-term independent world simulation remain incomplete. No verified Android APK has been built yet.

Three.js r128 is bundled locally under its MIT license; see [THREE-LICENSE.txt](THREE-LICENSE.txt).
