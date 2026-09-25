# Motor audio provenance

- Asset: `src/assets/motor-recording.wav` (derived from the published high-quality MP3 preview).
- Creator: derjuli. Title: ElectricMotor.wav. Published August 30, 2025.
- Source and license declaration: https://freesound.org/people/derjuli/sounds/824119/
- Download: https://cdn.freesound.org/previews/824/824119_2573247-hq.mp3
- License: CC0 1.0, https://creativecommons.org/publicdomain/zero/1.0/
- Verified September 25, 2026. Source describes an electric motor recorded with a Zoom H1, original 48 kHz/16-bit stereo WAV, 46.560 seconds. The MP3 preview was decoded in Chromium, cropped to seconds 1-5, reduced to its first channel, peak-normalized to 0.75, given 5 ms edge fades, and encoded as 48 kHz/16-bit mono PCM WAV. This removes the quiet onset for short replay movements. It is not the original source WAV.
- SHA-256: `1276c65134df976f4f26583b79db32e4cf3dccc011d7f60fbf5f67a0a61b64c2`.

This is a real generic electric-motor recording. Neither the source nor this app verifies its motor size, gearbox, or correspondence to AlphaPi/Walnut hardware. Playback loops the recording and changes its playback rate with simulated speed; that is an educational approximation, not measured RPM calibration. No vendor application assets are redistributed.

Sound starts only after the learner enables audio. Replay pause, reset, hidden workspace, and teardown use existing stop/dispose controls. Recording fetch failure uses the existing quiet synthesized motor fallback. Named robot sound effects remain original synthesized teaching tones, not recorded firmware sounds. The recording is downloaded locally with the app; runtime playback makes no Freesound request.

Browser validation: Chromium decoded the source and verified motor BufferSource playback, stop/dispose cleanup, and failed-fetch synthetic status. Waveform inspection identified and removed the quiet first 300 ms. No human listening assessment was performed.
