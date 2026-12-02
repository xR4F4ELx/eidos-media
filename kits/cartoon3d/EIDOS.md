# Eidos 2D-in-3D kit (setup notes)

Based on mromidev/claude-animated-shorts (MIT, see LICENSE and SKILL.md). Reference frames and contact sheets from the
studied channel are NOT included here (style study only). Text reports and STYLE_BIBLE.md are kept for the measured rules.

## Set up (Linux cloud container, no GPU)
    cd kits/cartoon3d && npm i
    node scripts/bridge-stills.mjs out/t_ 600 0.5      # one still of the sample short, ~15 s
Chrome is /usr/bin/google-chrome; GL defaults to "swangle" (software). Kenney CC0 props are missing (kenney.nl is not
reachable from the cloud); world.ts skips them, so trees, stalls and the windmill are absent. Draw replacements in code.

## Fix applied: src/videos/bridge/Kick.tsx
With remotion 4.0.548 + @react-three/postprocessing 3.x, the EffectComposer mounts after Remotion's first advance(), so
every frame rendered blank (plain background). Kick holds each frame with delayRender and advances 3 times. Keep <Kick />
inside every ThreeCanvas scene that uses EffectComposer.

## Render speed (2 CPU cores, software WebGL, measured 2 Dec 2026)
- Full look, MSAA 4, 1080x1920: ~13.5 s per frame -> 60 s Short (1,800 frames) ~ 7 h.
- inputProps {"msaa":0,"post":{"dpr":0.6667}} (720x1280 buffer): ~8 s per frame -> ~4 h.
- plus "lens":false: ~6 s per frame -> ~3 h. Upscale to 1080x1920 with ffmpeg afterwards.
A GPU machine (the kit's original setup) renders ~4 fps at 2K, about 10 minutes per Short.
