// Treat Python-owned state as untrusted display data, never as execution proof.
const patterns = new Set('up down left right tick cross triangle circle square heart clockwise anti-clockwise smile sad cry angry wink confused'.split(' '));
const textColors = new Set('white black red yellow blue green pink purple orange'.split(' '));
const lightColors = new Set('red green blue pink purple grey orange white yellow custom'.split(' '));
const directions = new Set('forward backward left right FL FR RL RR clockwise counterclockwise'.split(' '));
const eventTypes = new Set('display screen sound light move turn motor input camera'.split(' '));
const wheelNames = ['FL', 'FR', 'RL', 'RR'];

function object(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function integer(value, min, max) {
  return Number.isSafeInteger(value) && value >= min && value <= max;
}

function boundedText(value, limit) {
  return value.length <= limit ? value : `${value.slice(0, limit - 3)}...`;
}

function normalizeCoreState(value) {
    if (!object(value)) return null;
    const { screen, lights, cameraOn, pose, motors } = value;
    if (!object(screen) || typeof screen.text !== 'string'
      || !(screen.pattern === null || patterns.has(screen.pattern))
      || !['S', 'M', 'L'].includes(screen.size)
      || !textColors.has(screen.fontColor) || !['black', 'white'].includes(screen.bgColor)) return null;
    if (!object(lights) || typeof cameraOn !== 'boolean') return null;
    const cleanLights = {};
    for (const wheel of wheelNames) {
      const lamp = lights[wheel];
      if (!object(lamp) || typeof lamp.on !== 'boolean' || !lightColors.has(lamp.color)
        || !Array.isArray(lamp.rgb) || lamp.rgb.length !== 3
        || ![0, 1, 2].every(index => integer(lamp.rgb[index], 0, 255))
        || !integer(lamp.luminance, 0, 100)) return null;
      cleanLights[wheel] = { on: lamp.on, color: lamp.color, rgb: [...lamp.rgb], luminance: lamp.luminance };
    }
    if (!object(pose)
      || ![pose.x, pose.y].every(coordinate => typeof coordinate === 'number' && Number.isFinite(coordinate) && Math.abs(coordinate) <= 1e9)
      || typeof pose.heading !== 'number' || !Number.isFinite(pose.heading) || pose.heading < 0 || pose.heading >= 360) return null;
    if (!object(motors) || !['stopped', 'continuous'].includes(motors.mode)
      || !integer(motors.speed, 0, 100)
      || !(motors.direction === null || directions.has(motors.direction))) return null;
    if (motors.mode === 'stopped' && (motors.speed !== 0 || motors.direction !== null)) return null;
    if (motors.mode === 'continuous' && (motors.speed === 0 || motors.direction === null)) return null;
    return {
      screen: { text: boundedText(screen.text, 1000), pattern: screen.pattern, size: screen.size, fontColor: screen.fontColor, bgColor: screen.bgColor },
      lights: cleanLights,
      cameraOn,
      pose: { x: pose.x, y: pose.y, heading: pose.heading },
      motors: { mode: motors.mode, direction: motors.direction, speed: motors.speed },
    };
}

/** Return detached final state and post-action frames, or reject the entire result. */
export function normalizeSimulation(value) {
  try {
    const core = normalizeCoreState(value);
    if (!core) return null;
    const { events, eventsDropped } = value;
    if (!Array.isArray(events) || events.length > 200 || !integer(eventsDropped, 0, Number.MAX_SAFE_INTEGER)) return null;
    const cleanEvents = [];
    for (const event of events) {
      if (!object(event) || !eventTypes.has(event.type) || typeof event.message !== 'string'
        || typeof event.turnDegrees !== 'number' || !Number.isFinite(event.turnDegrees)
        || event.turnDegrees < -360 || event.turnDegrees > 360
        || (event.type !== 'turn' && event.turnDegrees !== 0)) return null;
      const state = normalizeCoreState(event.state);
      if (!state) return null;
      cleanEvents.push({ type: event.type, message: boundedText(event.message, 1200), turnDegrees: event.turnDegrees, state });
    }
    return { ...core, events: cleanEvents, eventsDropped };
  } catch {
    // Defensive for unexpected getters/proxies; normal worker messages are JSON.
    return null;
  }
}
