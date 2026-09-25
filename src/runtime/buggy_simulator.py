"""Educational Buggy Ultra model. No device, network, or physical-time access."""
import json as _sim_json
import math as _sim_math
import reprlib as _sim_reprlib
import copy as _sim_copy

_SIM_PATTERNS = set('up down left right tick cross triangle circle square heart clockwise anti-clockwise smile sad cry angry wink confused'.split())
_SIM_ANIMATIONS = set('smile sad cry angry wink confused'.split())
_SIM_SOUNDS = set('happy angry yawn correct error current du alarm crash drop pass massage startup shutdown'.split())
_SIM_TEXT_COLORS = set('white black red yellow blue green pink purple orange'.split())
_SIM_RGB = {'red': [255, 0, 0], 'green': [0, 255, 0], 'blue': [0, 0, 255], 'pink': [255, 192, 203], 'purple': [128, 0, 128], 'grey': [128, 128, 128], 'orange': [255, 165, 0], 'white': [255, 255, 255], 'yellow': [255, 255, 0]}
_SIM_GROUPS = {'FL': ['FL'], 'FR': ['FR'], 'RL': ['RL'], 'RR': ['RR'], 'all': ['FL', 'FR', 'RL', 'RR'], 'front': ['FL', 'FR'], 'rear': ['RL', 'RR'], 'left': ['FL', 'RL'], 'right': ['FR', 'RR']}
_SIM_DIRECTIONS = {'forward': (0, 1), 'backward': (0, -1), 'left': (-1, 0), 'right': (1, 0), 'FL': (-1, 1), 'FR': (1, 1), 'RL': (-1, -1), 'RR': (1, -1)}
_SIM_CAMERA_COLORS = set('red green blue yellow black white'.split())
_SIM_REMOTE_KEYS = set('up down left right triangle circle cross square previous next start L1 L2 R1 R2 left_stick right_stick none'.split())


def _sim_int(value, name, low, high):
    if type(value) is not int or not low <= value <= high:
        raise ValueError(f'{name} must be an integer from {low} to {high}')
    return value


def _sim_choice(value, name, choices):
    if not isinstance(value, str) or value not in choices:
        raise ValueError(f'{name} must be one of: {", ".join(sorted(choices))}')
    return value


def __sim_setup(inputs_json='{}'):
    """Reset the model using a bounded JSON object. Inputs stay fixed for a run."""
    global _sim_inputs, _sim_state, _sim_calls
    if not isinstance(inputs_json, str) or len(inputs_json) > 10000:
        raise ValueError('Simulator inputs must be a JSON string under 10000 characters')
    raw = _sim_json.loads(inputs_json)
    if not isinstance(raw, dict):
        raise ValueError('Simulator inputs must be an object')
    distance = raw.get('distanceMm', 3001)
    _sim_int(distance, 'distanceMm', 50, 3001)
    for name in ('buttonA', 'buttonB'):
        if type(raw.get(name, False)) is not bool:
            raise ValueError(f'{name} must be true or false')
    sensors = raw.get('lineSensors', [0] * 7)
    if not isinstance(sensors, list) or len(sensors) != 7:
        raise ValueError('lineSensors must contain exactly seven 0/1 integers')
    for value in sensors:
        _sim_int(value, 'line sensor value', 0, 1)
    color = raw.get('cameraColor')
    if color is not None:
        _sim_choice(color, 'cameraColor', _SIM_CAMERA_COLORS)
    key = raw.get('remoteKey', 'none')
    _sim_choice(key, 'remoteKey', _SIM_REMOTE_KEYS)
    _sim_inputs = {'distanceMm': distance, 'buttonA': raw.get('buttonA', False), 'buttonB': raw.get('buttonB', False), 'lineSensors': sensors[:], 'cameraColor': color, 'remoteKey': key}
    _sim_calls = 0
    _sim_state = {
        'screen': {'text': '', 'pattern': None, 'size': 'S', 'fontColor': 'white', 'bgColor': 'black'},
        'lights': {key: {'on': False, 'color': 'white', 'rgb': [255, 255, 255], 'luminance': 0} for key in ('FL', 'FR', 'RL', 'RR')},
        'cameraOn': False,
        'pose': {'x': 0.0, 'y': 0.0, 'heading': 0.0},
        'motors': {'mode': 'stopped', 'direction': None, 'speed': 0},
        'events': [], 'eventsDropped': 0,
    }


def _sim_event(kind, message, turn_degrees=0, motion=None, sound=None):
    global _sim_calls
    _sim_calls += 1
    if _sim_calls > 5000:
        raise RuntimeError('Simulation API budget reached (5000 calls). Use a smaller loop.')
    if len(_sim_state['events']) < 200:
        ticket = len(_sim_state['events'])
        _sim_state['events'].append({'type': kind, 'message': message[:1200], 'turnDegrees': turn_degrees, 'motion': _sim_copy.deepcopy(motion), 'sound': sound})
        return ticket
    else:
        _sim_state['eventsDropped'] += 1
    return None


def _sim_capture(ticket):
    """Capture only this action's reserved slot, never the previous capped event."""
    if ticket is not None:
        core = {name: _sim_state[name] for name in ('screen', 'lights', 'cameraOn', 'pose', 'motors')}
        _sim_state['events'][ticket]['state'] = _sim_copy.deepcopy(core)


def __sim_result_json():
    return _sim_json.dumps(_sim_state, allow_nan=False)


def display(pattern):
    _sim_choice(pattern, 'pattern', _SIM_PATTERNS)
    _sim_ticket = _sim_event('display', f'Display {pattern}' + (' once, then clear (animation)' if pattern in _SIM_ANIMATIONS else ''))
    _sim_state['screen']['text'] = ''
    _sim_state['screen']['pattern'] = None if pattern in _SIM_ANIMATIONS else pattern
    _sim_capture(_sim_ticket)


def clear():
    _sim_ticket = _sim_event('screen', 'Clear screen')
    _sim_state['screen']['text'] = ''
    _sim_state['screen']['pattern'] = None
    _sim_capture(_sim_ticket)


def print_data(content, size='S', font_color='white', bg_color='black'):
    _sim_choice(size, 'size', {'S', 'M', 'L'})
    _sim_choice(font_color, 'font_color', _SIM_TEXT_COLORS)
    _sim_choice(bg_color, 'bg_color', {'black', 'white'})
    if isinstance(content, str):
        value = content[:1000]
        if len(content) > 1000:
            value = value[:997] + '...'
    else:
        formatter = _sim_reprlib.Repr()
        formatter.maxlevel = 4
        formatter.maxlist = formatter.maxtuple = formatter.maxset = formatter.maxfrozenset = formatter.maxdict = 20
        formatter.maxstring = 500
        formatter.maxother = 500
        formatter.maxlong = 100
        value = formatter.repr(content)[:1000]
    _sim_ticket = _sim_event('screen', f'Print {value}')
    _sim_state['screen'] = {'text': value, 'pattern': None, 'size': size, 'fontColor': font_color, 'bgColor': bg_color}
    _sim_capture(_sim_ticket)


def play_sound(sound_name):
    _sim_choice(sound_name, 'sound_name', _SIM_SOUNDS)
    _sim_ticket = _sim_event('sound', f'Play {sound_name}; complete before next instruction (logical trace, no audio wait)', sound=sound_name)
    _sim_capture(_sim_ticket)


def light_on(light, color='white', luminance=20):
    _sim_choice(light, 'light', _SIM_GROUPS)
    _sim_choice(color, 'color', _SIM_RGB)
    _sim_int(luminance, 'luminance', 0, 100)
    _sim_ticket = _sim_event('light', f'{light} lights: {color}, brightness {luminance}')
    for key in _SIM_GROUPS[light]:
        _sim_state['lights'][key] = {'on': luminance > 0, 'color': color, 'rgb': _SIM_RGB[color][:], 'luminance': luminance}
    _sim_capture(_sim_ticket)


def light_color(light, R_value, G_value, B_value):
    _sim_choice(light, 'light', _SIM_GROUPS)
    rgb = [_sim_int(v, n, 0, 255) for v, n in zip((R_value, G_value, B_value), ('R_value', 'G_value', 'B_value'))]
    _sim_ticket = _sim_event('light', f'{light} lights: RGB {rgb}')
    for key in _SIM_GROUPS[light]:
        _sim_state['lights'][key] = {'on': any(rgb), 'color': 'custom', 'rgb': rgb[:], 'luminance': 100}
    _sim_capture(_sim_ticket)


def light_off():
    _sim_ticket = _sim_event('light', 'All chassis lights off')
    for lamp in _sim_state['lights'].values():
        lamp['on'] = False
        lamp['luminance'] = 0
    _sim_capture(_sim_ticket)


def stop_moving():
    _sim_ticket = _sim_event('motor', 'Stop all motors')
    _sim_state['motors'] = {'mode': 'stopped', 'direction': None, 'speed': 0}
    _sim_capture(_sim_ticket)


def run(direction, speed=30):
    _sim_choice(direction, 'direction', _SIM_DIRECTIONS)
    _sim_int(speed, 'speed', 0, 100)
    _sim_ticket = _sim_event('motor', f'Continuous {direction} at {speed}; no elapsed-time position integration', motion={'direction': direction, 'speed': speed, 'distanceCm': None, 'angleDegrees': None})
    _sim_state['motors'] = {'mode': 'continuous' if speed else 'stopped', 'direction': direction if speed else None, 'speed': speed}
    _sim_capture(_sim_ticket)


def move(direction, distance, speed=15):
    _sim_choice(direction, 'direction', _SIM_DIRECTIONS)
    _sim_int(distance, 'distance', 0, 100)
    _sim_int(speed, 'speed', 0, 100)
    _sim_ticket = _sim_event('move', f'Move {direction} {distance} cm at {speed}; idealized, then stop', motion={'direction': direction, 'speed': speed, 'distanceCm': distance, 'angleDegrees': None})
    if speed:
        x, y = _SIM_DIRECTIONS[direction]
        scale = distance / _sim_math.hypot(x, y)
        theta = _sim_math.radians(_sim_state['pose']['heading'])
        _sim_state['pose']['x'] = round(_sim_state['pose']['x'] + scale * (x * _sim_math.cos(theta) + y * _sim_math.sin(theta)), 6)
        _sim_state['pose']['y'] = round(_sim_state['pose']['y'] + scale * (-x * _sim_math.sin(theta) + y * _sim_math.cos(theta)), 6)
    _sim_state['motors'] = {'mode': 'stopped', 'direction': None, 'speed': 0}
    _sim_capture(_sim_ticket)


def turn(angle=90, speed=20):
    _sim_int(angle, 'angle', -360, 360)
    _sim_int(speed, 'speed', 0, 100)
    _sim_ticket = _sim_event('turn', f'Turn {angle} degrees at {speed}; idealized, then stop', turn_degrees=angle if speed else 0, motion={'direction': 'counterclockwise' if angle < 0 else 'clockwise', 'speed': speed, 'distanceCm': None, 'angleDegrees': angle})
    if speed:
        _sim_state['pose']['heading'] = (_sim_state['pose']['heading'] + angle) % 360
    _sim_state['motors'] = {'mode': 'stopped', 'direction': None, 'speed': 0}
    _sim_capture(_sim_ticket)


def turn_left(speed=20):
    _sim_int(speed, 'speed', 0, 100)
    _sim_ticket = _sim_event('motor', f'Continuous counterclockwise turn at {speed}; no elapsed-time rotation', motion={'direction': 'counterclockwise', 'speed': speed, 'distanceCm': None, 'angleDegrees': None})
    _sim_state['motors'] = {'mode': 'continuous' if speed else 'stopped', 'direction': 'counterclockwise' if speed else None, 'speed': speed}
    _sim_capture(_sim_ticket)


def turn_right(speed=20):
    _sim_int(speed, 'speed', 0, 100)
    _sim_ticket = _sim_event('motor', f'Continuous clockwise turn at {speed}; no elapsed-time rotation', motion={'direction': 'clockwise', 'speed': speed, 'distanceCm': None, 'angleDegrees': None})
    _sim_state['motors'] = {'mode': 'continuous' if speed else 'stopped', 'direction': 'clockwise' if speed else None, 'speed': speed}
    _sim_capture(_sim_ticket)


def is_pressed(button):
    _sim_choice(button, 'button', {'A', 'B', 'none', 'any'})
    a, b = _sim_inputs['buttonA'], _sim_inputs['buttonB']
    value = {'A': a, 'B': b, 'none': not (a or b), 'any': a or b}[button]
    _sim_ticket = _sim_event('input', f'Button {button}: {value} (configured input)')
    _sim_capture(_sim_ticket)
    return value


def get_remote_key():
    value = _sim_inputs['remoteKey']
    _sim_ticket = _sim_event('input', f'Remote key: {value} (configured input)')
    _sim_capture(_sim_ticket)
    return value


def get_US_distance():
    value = _sim_inputs['distanceMm']
    _sim_ticket = _sim_event('input', f'Distance: {value}' + (' (out of range)' if value == 3001 else ' mm (configured input)'))
    _sim_capture(_sim_ticket)
    return value


def read_LTS():
    value = _sim_inputs['lineSensors'][:]
    _sim_ticket = _sim_event('input', f'Line sensors: {value} (configured input)')
    _sim_capture(_sim_ticket)
    return value


def is_on_line(sensor_id):
    _sim_choice(sensor_id, 'sensor_id', set('0123456') | {'all'})
    values = _sim_inputs['lineSensors']
    value = all(values) if sensor_id == 'all' else bool(values[int(sensor_id)])
    _sim_ticket = _sim_event('input', f'Line sensor {sensor_id}: {value} (configured input)')
    _sim_capture(_sim_ticket)
    return value


def camera_on():
    _sim_ticket = _sim_event('camera', 'Onboard camera on (simulated)')
    _sim_state['cameraOn'] = True
    _sim_capture(_sim_ticket)


def camera_off():
    _sim_ticket = _sim_event('camera', 'Onboard camera off (simulated)')
    _sim_state['cameraOn'] = False
    _sim_capture(_sim_ticket)


def detect_color():
    value = _sim_inputs['cameraColor']
    _sim_ticket = _sim_event('input', f'Camera color: {value} (configured input; no image recognition)')
    _sim_state['cameraOn'] = True
    _sim_capture(_sim_ticket)
    return value


__sim_setup()
