"""Records one Python lesson's real run as trace events (the Python twin of the MSVC-instrumented C runs).

Runs exams/<id>.display.txt -- the code exactly as printed on the paper -- under CPython with sys.settrace and writes:
  exams/<id>.events   one line per executed statement, in the format scripts/trace-build.ts reads for C:
                        S <line> <kind> <hex statement> name=<type>:<value> ...   (a step that may set variables)
                        O <line> <hex statement> <hex printed text>                (a print)
  exams/<id>.out      what the program printed (a plain run, no tracing)
  exams/<id>.pylog    the interpreter that recorded it
Step kinds come from Python's own parser (ast), never from guessing at the text:
  x = ...      decl on a name's first assignment, assign after       x += ...   update (E8)
  while/if/elif  cond, with cond=1/0 from the test as it ran          for x in ...  cond=1 then assign x; cond=0 at the end
  print(...)   out                                                     continue/break/pass  jump
Values: i:<int> f:<repr> b:<0|1> s:<hex utf-8> l:<hex JSON of the encoded items> u (unset, after del).
Run:  python -I scripts/py-trace.py <id>   (from courses/posn)
"""
import ast
import io
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / 'exams'
MAX_STEPS = 8000


def encode(value):
    """One value as the events file writes it; None for a value lessons do not show (functions, modules...)."""
    if isinstance(value, bool):
        return 'b:' + ('1' if value else '0')
    if isinstance(value, int):
        return f'i:{value}'
    if isinstance(value, float):
        return f'f:{value!r}'
    if isinstance(value, str):
        return 's:' + value.encode('utf-8').hex()
    if isinstance(value, (list, tuple)):
        items = [encode(item) for item in value]
        if any(item is None for item in items):
            return None
        return 'l:' + json.dumps(items, separators=(',', ':')).encode('utf-8').hex()
    return None


def snapshot(scope):
    out = {}
    for name, value in scope.items():
        if name.startswith('__'):
            continue
        made = encode(value)
        if made is not None:
            out[name] = made
    return out


class Statements:
    """The simple statement or loop/branch header that starts on each printed line."""

    def __init__(self, tree):
        self.at = {}
        for node in ast.walk(tree):
            if isinstance(node, ast.stmt):
                # The first statement on a line wins (the papers print one statement a line).
                self.at.setdefault(node.lineno, node)

    def __getitem__(self, line):
        return self.at[line]


def record(lesson_id):
    source_path = ROOT / f'{lesson_id}.display.txt'
    source = source_path.read_text(encoding='utf-8').replace('\r\n', '\n')
    lines = source.split('\n')
    tree = ast.parse(source, filename=lesson_id)
    statements = Statements(tree)
    code = compile(tree, lesson_id, 'exec')

    # The plain run: what the program prints with nothing watching it.
    plain = io.StringIO()
    real = sys.stdout
    sys.stdout = plain
    try:
        exec(code, {'__name__': '__main__'})
    finally:
        sys.stdout = real

    scope = {'__name__': '__main__'}
    printed = io.StringIO()
    events = []
    seen = set()
    pending = None  # (line, node, before, cond, printed position)

    def text_of(node):
        return ast.get_source_segment(source, node) or lines[node.lineno - 1].strip()

    def header(node):
        """The part of a header the step highlights: the test of while/if/elif, `x in ...` of a for."""
        if isinstance(node, (ast.While, ast.If)):
            return text_of(node.test)
        if isinstance(node, ast.For):
            return f'{text_of(node.target)} in {text_of(node.iter)}'
        return text_of(node)

    def in_body(node, line):
        return node.body[0].lineno <= line <= node.body[-1].end_lineno

    def finish(next_line):
        nonlocal pending
        if pending is None:
            return
        line, node, before, cond, mark = pending
        pending = None
        after = snapshot(scope)
        changed = {name: value for name, value in after.items() if before.get(name) != value}
        for name in before:
            if name not in after:
                changed[name] = 'u'
        hl = header(node).encode('utf-8').hex()
        sets = ' '.join(f'{name}={value}' for name, value in changed.items())
        if isinstance(node, (ast.While, ast.If)):
            events.append(f'S {line} cond {hl} cond={1 if cond else 0}')
        elif isinstance(node, ast.For):
            entered = next_line is not None and in_body(node, next_line)
            events.append(f'S {line} cond {hl} cond={1 if entered else 0}')
            if entered and sets:
                events.append(f'S {line} assign {hl} {sets}')
        elif isinstance(node, ast.Expr) and isinstance(node.value, ast.Call) and getattr(node.value.func, 'id', '') == 'print':
            out = printed.getvalue()[mark:]
            events.append(f'O {line} {hl} {out.encode("utf-8").hex()}')
        elif isinstance(node, (ast.Continue, ast.Break, ast.Pass)):
            events.append(f'S {line} jump {hl}')
        elif isinstance(node, ast.AugAssign):
            events.append(f'S {line} update {hl} {sets}'.rstrip())
        elif isinstance(node, (ast.Assign, ast.AnnAssign)):
            targets = node.targets if isinstance(node, ast.Assign) else [node.target]
            names = {t.id for t in targets if isinstance(t, ast.Name)}
            kind = 'decl' if names and not (names & seen) else 'assign'
            seen.update(names)
            events.append(f'S {line} {kind} {hl} {sets}'.rstrip())
        else:
            raise SystemExit(f'{lesson_id}: line {line} is a {type(node).__name__}, which lessons do not record yet')
        if len(events) > MAX_STEPS:
            raise SystemExit(f'{lesson_id}: over {MAX_STEPS} steps')

    def tracer(frame, event, arg):
        nonlocal pending
        if frame.f_code.co_filename != lesson_id:
            return None
        if frame.f_code.co_name != '<module>':
            raise SystemExit(f'{lesson_id}: functions are not recorded yet (line {frame.f_lineno})')
        if event == 'line':
            line = frame.f_lineno
            finish(line)
            node = statements[line]
            cond = None
            if isinstance(node, (ast.While, ast.If)):
                # The test as it is about to run (the papers' tests have no side effects).
                cond = bool(eval(compile(ast.Expression(node.test), lesson_id, 'eval'), scope))
            pending = (line, node, snapshot(scope), cond, len(printed.getvalue()))
        elif event == 'return':
            finish(None)
        return tracer

    sys.stdout = printed
    sys.settrace(tracer)
    try:
        exec(code, scope)
    finally:
        sys.settrace(None)
        sys.stdout = real
    if printed.getvalue() != plain.getvalue():
        raise SystemExit(f'{lesson_id}: the traced run printed something different from the plain run')

    (ROOT / f'{lesson_id}.events').write_text('\n'.join(events) + '\n', encoding='utf-8', newline='\n')
    (ROOT / f'{lesson_id}.out').write_text(plain.getvalue(), encoding='utf-8', newline='\n')
    (ROOT / f'{lesson_id}.pylog').write_text(f'CPython {sys.version.split()[0]}\n', encoding='utf-8', newline='\n')
    print(f'{lesson_id}: {len(events)} steps, printed {plain.getvalue()!r}')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit('usage: python -I scripts/py-trace.py <lesson id>')
    record(sys.argv[1])
