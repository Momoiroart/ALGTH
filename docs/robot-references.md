# Robot visual and sound references

## Strongest visual reference

Read-only extracted vendor product render: `tmp/robot-references/Sprite--6057289905933510242.png` (1138 x 1095, transparent). Source: `WalnutRobotic/Windows/walnut_education_en_Data/StreamingAssets/Bundles/Windows/texture/hardware/images/alphapibuggyultra.png.ab`. The companion Texture2D extraction is an atlas, so prefer the Sprite. These ignored files are inspection references only, not product assets or redistribution permission.

Visually confirmed: silver and black rectangular chassis; four black Mecanum wheels with diagonal rollers; twin circular ultrasonic transducers on the front silver plate; tall upright rectangular screen panel on two dark struts; a circular camera aperture above its screen; orange perforated construction beams; a raised angled silver rear cover with exposed stacked electronics and ports. The reference base configuration has no gripper. Do not represent it as the earlier flat green-board cartoon or the standard two-wheel Buggy. An original simplified drawing can retain these distinctive shapes without reproducing the vendor bitmap.

Additional local visual reference, not executed: `WalnutRobotic/Windows/walnut_education_en_Data/StreamingAssets/videos/android_buggyultra_guide.mp4`.

Official product identity: [Walnut Education Ultra announcement](https://www.linkedin.com/posts/walnutcoding_youre-invited-the-live-unveiling-of-alphapi-activity-7475078165883678720-XVtQ). Standard model comparison: [Walnut presentation hosted by SEAMEO](https://www.seameo.org/event/cdm/networking/_Files/pdf/Walnut_Education_CDM2025_r1.pdf) describes the separate AlphaPi Buggy with two motors, 5x5 display and five line sensors.

## Wheel and movement accuracy

Supplied `Buggy_Ultra_Python_API_Manual_Fixed.pdf`, page 3, explicitly calls single_wheel a Mecanum-wheel API and names FL/FR/RL/RR; all_wheel controls four wheels. move supports forward/backward/left/right and diagonal FL/FR/RL/RR movement. turn uses positive clockwise and negative counterclockwise angles. These support an original four-wheel Mecanum visual and signed body rotation.

The manual does not establish exact roller geometry, mounting handedness, per-wheel motor polarity, gear ratio, wheel circumference, or RPM-to-speed calibration. Wheel animation should be labeled illustrative, not calibrated wheel telemetry. A sideways chassis motion must not be drawn as steering front wheels. Continuous movement lacks elapsed-time position integration in this simulator; do not invent a path. Reduced motion should suppress wheel animation as well as body interpolation.

## Sounds

Manual page 1 documents play_sound names: happy, angry, yawn, correct, error, current, du, alarm, crash, drop, pass, massage, startup, shutdown. It specifies default 80 percent volume and blocking playback before the next instruction. Preserve these names exactly; do not silently change massage to message.

The downloaded package contains many UI sound bundles under StreamingAssets/Bundles/Windows/audio (button_click, reward, lesson and navigation sounds) and compiled buggyUltraAudio resources. This inventory does not prove any UI recording equals the onboard play_sound recording. No exact onboard waveform mapping or license authorizing redistribution was established, and no vendor audio was executed or shipped.

Use an explicitly labeled synthesized sound preview if actual recordings and permission are unavailable. It must not claim the same tone, duration or loudness as hardware. Make sound opt-in with a mute control, begin AudioContext only after a user gesture, stop scheduled notes on pause/reset/source change/unmount, and do not play while scrubbing unless explicitly requested. Web playback timing is teaching timing, separate from the manual's hardware blocking behavior.
