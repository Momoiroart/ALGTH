// The motion loader lives in the course SDK, so a course and the app share one GSAP loader and one calm rule
// (html[data-motion], set by devicePrefs).
// devicePrefs sets the calm flag the loader reads (lite mode or reduced motion), before any course asks for motion.
import './devicePrefs';
export { loadMotion, motionTokens } from '@algorithmics/course-sdk';
