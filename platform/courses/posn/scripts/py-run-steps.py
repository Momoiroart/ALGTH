"""Records a Python step lesson's programs with real CPython (fastx phase 1; the Owner 16 Oct: every option and output
recorded with real Python, errors included).

Reads  src/pysteps/<id>.programs.json   {"<key>": {"code": "...", "input": ["5", "7"], "trace": true}}  ("show": true = display only)
Writes pysteps-keys/<id>.outputs.json (outside src: never in the app bundle)    {"python": "3.14.6", "<key>": {"hash", "out", "error", "steps"?}}
  out    what the program printed before it stopped (stdout, exact)
  error  the last traceback line ("TypeError: ...") or null
  steps  (trace: true) one entry per executed line: {"line", "vars": {name: repr}, "out"} before that line runs, then
         a final entry with line 0 for the state after the last line
  hash   sha-256 of code + input, so a test can tell a stale recording from a fresh one
Each program runs in its own `python -I` subprocess, input on stdin, a 5 s timeout and at most 2000 traced lines; a
program still running after 5 s is recorded as out '' and error 'timeout' (a card that never stops).
Run:  python -I scripts/py-run-steps.py <id>   (from courses/posn)
"""
import hashlib
import json
import subprocess
import sys
from pathlib import Path

DIR = Path(__file__).resolve().parent.parent / 'src' / 'pysteps'
KEYS = Path(__file__).resolve().parent.parent / 'pysteps-keys'
TIMEOUT_S = 5

HARNESS = r'''
import io, json, sys
code, trace = json.loads(sys.argv[1]), sys.argv[2] == '1'
try:
    compiled = compile(code, '<lesson>', 'exec')
except SyntaxError as exc:  # a wrong tile card can stop Python before it runs; record the traceback's last line
    real = sys.stdout
    real.write(json.dumps({'out': '', 'error': f'{type(exc).__name__}: {exc.msg}', 'steps': [] if trace else None}))
    raise SystemExit(0)
real = sys.stdout
buf = io.StringIO()
steps = []
def tracer(frame, event, arg):
    if frame.f_code is not compiled:
        return None
    if event == 'line':
        if len(steps) >= 2000:
            raise RuntimeError('too many steps')
        names = {k: repr(v) for k, v in frame.f_globals.items() if not k.startswith('__')}
        steps.append({'line': frame.f_lineno, 'vars': names, 'out': buf.getvalue()})
    return tracer
error = None
scope = {'__name__': '__main__'}
sys.stdout = buf
if trace:
    sys.settrace(tracer)
try:
    exec(compiled, scope)
except BaseException as exc:
    error = f'{type(exc).__name__}: {exc}'
finally:
    sys.settrace(None)
    sys.stdout = real
if trace:
    steps.append({'line': 0, 'vars': {k: repr(v) for k, v in scope.items() if not k.startswith('__')}, 'out': buf.getvalue()})
real.write(json.dumps({'out': buf.getvalue(), 'error': error, 'steps': steps if trace else None}))
'''


def digest(code: str, given: list) -> str:
    return hashlib.sha256(json.dumps([code, given], ensure_ascii=False, separators=(',', ':')).encode('utf-8')).hexdigest()


def first_lines(code: str, stdin: str, keep: int = 6) -> str:
    """The first whole lines an endless program prints (unbuffered, stopped after 1 s); '' when it prints nothing."""
    try:
        subprocess.run([sys.executable, '-I', '-u', '-c', code], input=stdin.encode('utf-8'), capture_output=True, timeout=1)
    except subprocess.TimeoutExpired as stopped:
        raw = stopped.output or b''
        text = raw.decode('utf-8', 'replace') if isinstance(raw, bytes) else raw
        return ''.join(line + '\n' for line in text.replace('\r\n', '\n').split('\n')[:-1][:keep])
    raise SystemExit('first_lines: the program ended within 1 s but timed out in the harness')


def record(program: dict) -> dict:
    given = program.get('input', [])
    stdin = ''.join(f'{line}\n' for line in given)
    try:
        run = subprocess.run([sys.executable, '-I', '-c', HARNESS, json.dumps(program['code']), '1' if program.get('trace') else '0'],
                             input=stdin, capture_output=True, text=True, encoding='utf-8', timeout=TIMEOUT_S)
    except subprocess.TimeoutExpired:  # an endless loop (M3 L5): the player shows these lines, then its timeout line
        return {'hash': digest(program['code'], given), 'out': first_lines(program['code'], stdin), 'error': 'timeout'}
    if run.returncode != 0 or not run.stdout:
        raise SystemExit(f'harness failed: {run.stderr.strip()}')
    result = json.loads(run.stdout)
    entry = {'hash': digest(program['code'], given), 'out': result['out'], 'error': result['error']}
    if result['steps'] is not None:
        entry['steps'] = result['steps']
    return entry


def main() -> None:
    lesson = sys.argv[1]
    programs = json.loads((DIR / f'{lesson}.programs.json').read_text(encoding='utf-8'))
    outputs = {'python': sys.version.split()[0]}
    for key, program in programs.items():
        if not program.get('show'):  # a display-only copy (a tile's gap): never run
            outputs[key] = record(program)
    KEYS.mkdir(exist_ok=True)
    (KEYS / f'{lesson}.outputs.json').write_text(json.dumps(outputs, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'{lesson}: {len(programs)} programs recorded with CPython {outputs["python"]}')


if __name__ == '__main__':
    main()
