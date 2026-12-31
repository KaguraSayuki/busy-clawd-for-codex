# Clawd renderer

The user supplied `busy-clawd-main.zip` from [samyin999/busy-clawd at c807f8c](https://github.com/samyin999/busy-clawd/tree/c807f8cd94f3ebf221ee2487e8ae5aa5dfc30289). The [MIT license](LICENSE) and copyright notice accompany this source.

The 32 TypeScript modules in `hooks` are the original drawing, animation and wardrobe dependencies. A local change in `hooks/pixels.ts` and `hooks/thoughts.ts` tags the rectangles of the thought bubble and its animated effects for the desktop halo layer without changing the original pixel coordinates. The directory keeps the upstream name to preserve imports. The archive's `types/index.d.ts` is stored as `types.d.ts`. The local `hooks/aside.d.ts` and `src/types/gesture.d.ts` supply the two type-only interfaces used by the renderer. Claude's launcher, session integrations and hook definitions are excluded.

`src/clawd.ts` exposes the drawing functions to the local engine. `src/web.ts` selects a renderer for the overlay. The Codex plugin supplies the activity state and handles startup. The original blue companion remains available from the wardrobe.
