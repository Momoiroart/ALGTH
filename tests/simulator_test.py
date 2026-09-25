"""Semantic tests use CPython; browser-worker timing is tested separately."""
import contextlib
import io
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
SOURCE = (ROOT / 'src/runtime/buggy_simulator.py').read_text(encoding='utf-8')
LESSONS = json.loads((ROOT / 'src/data/lessons.json').read_text(encoding='utf-8'))


class SimulatorTests(unittest.TestCase):
    def setUp(self):
        self.env = {}
        exec(compile(SOURCE, 'buggy_simulator.py', 'exec'), self.env)

    def run_program(self, code, inputs=None):
        self.env['__sim_setup'](json.dumps(inputs or {}))
        exec(code, self.env)
        return json.loads(self.env['__sim_result_json']())

    def test_every_worked_program_and_accepted_puzzle_executes(self):
        for lesson in LESSONS:
            for values in ({}, {'distanceMm': 150, 'buttonA': True, 'buttonB': True, 'lineSensors': [0, 0, 1, 1, 0, 1, 0], 'cameraColor': 'red'}):
                with self.subTest(lesson=lesson['id'], inputs=values):
                    for step in lesson['steps']:
                        if step.get('language') == 'python' and step.get('code'):
                            self.run_program(step['code'], values)
                    practice = lesson['steps'][2]['practice']
                    if practice['language'] == 'python':
                        blocks = {b['id']: b['text'] for b in practice['blocks']}
                        self.run_program('\n'.join(blocks[key] for key in practice['solution']), values)

    def test_welcome_order_and_final_screen(self):
        result = self.run_program(LESSONS[0]['steps'][0]['code'])
        self.assertEqual(result['screen']['text'], 'Ready')
        self.assertIsNone(result['screen']['pattern'])
        self.assertEqual([e['type'] for e in result['events']], ['display', 'sound', 'screen', 'screen'])

    def test_pose_rotates_forward_direction_and_stops(self):
        result = self.run_program('move("forward",20,speed=15)\nturn(90,speed=20)\nmove("forward",20,speed=15)')
        self.assertEqual(result['pose'], {'x': 20.0, 'y': 20.0, 'heading': 90.0})
        self.assertEqual(result['motors']['mode'], 'stopped')
        result = self.run_program('turn(-90)\nmove("forward",10)')
        self.assertEqual(result['pose']['x'], -10)

    def test_zero_speed_and_continuous_commands_do_not_invent_time(self):
        result = self.run_program('move("forward",20,speed=0)\nturn(90,speed=0)\nrun("forward",15)')
        self.assertEqual(result['pose'], {'x': 0, 'y': 0, 'heading': 0})
        self.assertEqual(result['motors']['mode'], 'continuous')

    def test_distance_boundary_and_missing_reading(self):
        code = next(l for l in LESSONS if l['id'] == 'sense-the-distance')['steps'][1]['code']
        for distance, message in [(150, 'Nearby'), (200, 'Reading recorded'), (3001, 'Out of range')]:
            self.assertEqual(self.run_program(code, {'distanceMm': distance})['screen']['text'], message)

    def test_camera_none_and_color_both_end_off(self):
        code = next(l for l in LESSONS if l['id'] == 'robot-vision')['steps'][1]['code']
        for color, message in [(None, 'Try a card'), ('blue', 'blue')]:
            result = self.run_program(code, {'cameraColor': color})
            self.assertFalse(result['cameraOn'])
            self.assertEqual(result['screen']['text'], message)

    def test_input_reads_are_snapshots(self):
        result = self.run_program('a=read_LTS()\na[0]=1\nprint_data(read_LTS())')
        self.assertEqual(result['screen']['text'], '[0, 0, 0, 0, 0, 0, 0]')
        result = self.run_program('print_data(is_on_line("all"))', {'lineSensors': [1]*7})
        self.assertEqual(result['screen']['text'], 'True')

    def test_outputs_are_independent_and_animation_finishes(self):
        result = self.run_program('print_data("Ready")\nlight_on("front","green",30)\nlight_off()')
        self.assertEqual(result['screen']['text'], 'Ready')
        self.assertTrue(all(not v['on'] for v in result['lights'].values()))
        result = self.run_program('display("smile")')
        self.assertIsNone(result['screen']['pattern'])
        result = self.run_program('light_color("rear",160,0,200)')
        self.assertEqual(result['lights']['RL']['rgb'], [160, 0, 200])
        self.assertFalse(result['lights']['FL']['on'])

    def test_counter_and_bug_differ(self):
        lesson = next(l for l in LESSONS if l['id'] == 'count-your-discoveries')
        self.assertEqual(self.run_program(lesson['steps'][1]['code'])['screen']['text'], '3')
        pr = lesson['steps'][2]['practice']; blocks = {b['id']: b['text'] for b in pr['blocks']}
        self.assertEqual(self.run_program('\n'.join(blocks[k] for k in pr['solution']))['screen']['text'], '2')
        self.assertEqual(self.run_program('\n'.join(blocks[k] for k in ['b4', 'b2', 'b5', 'b1']))['screen']['text'], '1')

    def test_argument_errors_and_unsupported_api(self):
        for code in ['display("hearrt")', 'move("forward",101)', 'turn(361)', 'light_on("all","black")', 'is_on_line(3)', 'light_on("all",luminance=True)', 'print_data("x",size="XL")']:
            with self.subTest(code=code), self.assertRaises(ValueError):
                self.run_program(code)
        with self.assertRaises(NameError):
            self.run_program('invented_robot_api()')

    def test_setup_rejects_bad_inputs(self):
        for inputs in [{'distanceMm': 0}, {'buttonA': 1}, {'lineSensors': [1]}, {'lineSensors': [True]*7}, {'cameraColor': 'pink'}, {'remoteKey': 'invalid'}]:
            with self.subTest(inputs=inputs), self.assertRaises(ValueError):
                self.env['__sim_setup'](json.dumps(inputs))

    def test_events_and_screen_are_bounded(self):
        result = self.run_program('for n in range(205):\n    clear()\nprint_data("x"*10000)')
        self.assertEqual(len(result['events']), 200)
        self.assertEqual(result['eventsDropped'], 6)
        self.assertLessEqual(len(result['screen']['text']), 1000)
        with self.assertRaises(RuntimeError):
            self.run_program('for n in range(5001):\n    clear()')

    def test_setup_reset_and_console_separation(self):
        self.run_program('move("forward",30)\nlight_on("all")')
        stdout = io.StringIO()
        with contextlib.redirect_stdout(stdout):
            result = self.run_program('print("console only")')
        self.assertEqual(stdout.getvalue(), 'console only\n')
        self.assertEqual(result['events'], [])
        self.assertEqual(result['screen']['text'], '')
        self.assertEqual(result['pose']['y'], 0)


if __name__ == '__main__':
    unittest.main()
