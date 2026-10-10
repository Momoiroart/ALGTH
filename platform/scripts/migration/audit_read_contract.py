"""Source-only policy checks. Requires pglast; never connects to PostgreSQL.

Run: python -B scripts/migration/audit_read_contract.py (from platform).
Actual RLS/InitPlan/performance evidence belongs to Relief's DB review.
"""
from pathlib import Path
import unittest

from pglast import ast, parse_sql
from pglast.enums import BoolExprType, SubLinkType
from pglast.visitors import Visitor

MIGRATIONS = Path(__file__).resolve().parents[2] / 'supabase' / 'migrations'
NAME = '20261010130000_audit_admin_read_initplan.sql'
SQL = (MIGRATIONS / NAME).read_text(encoding='utf-8')


class Columns(Visitor):
    def __init__(self):
        super().__init__()
        self.names = []

    def visit_ColumnRef(self, ancestors, node):
        self.names.append(tuple(field.sval for field in node.fields))


def scalar_function(node, name):
    assert isinstance(node, ast.SubLink)
    assert node.subLinkType == SubLinkType.EXPR_SUBLINK
    query = node.subselect
    assert isinstance(query, ast.SelectStmt)
    assert not query.fromClause and not query.whereClause
    assert len(query.targetList) == 1
    refs = Columns()
    refs(query)
    assert not refs.names, 'the scalar gate must not reference an audit row'
    call = query.targetList[0].val
    assert isinstance(call, ast.FuncCall)
    assert tuple(part.sval for part in call.funcname) == ('public', name)
    return call


def contract(sql):
    statements = tuple(raw.stmt for raw in parse_sql(sql))
    assert len(statements) == 2
    drop, create = statements
    assert isinstance(drop, ast.DropStmt)
    assert tuple(part.sval for part in drop.objects[0]) == ('public', 'audit_log', 'audit_admin_read')
    assert isinstance(create, ast.CreatePolicyStmt)
    assert create.policy_name == 'audit_admin_read'
    assert (create.table.schemaname, create.table.relname) == ('public', 'audit_log')
    assert create.cmd_name == 'select' and create.permissive
    assert tuple(role.rolename for role in create.roles) == ('authenticated',)
    assert create.with_check is None
    gate = create.qual
    assert isinstance(gate, ast.BoolExpr) and gate.boolop == BoolExprType.AND_EXPR
    assert len(gate.args) == 2
    row, role = gate.args
    assert isinstance(row, ast.A_Expr)
    assert tuple(part.sval for part in row.name) == ('=',)
    assert isinstance(row.lexpr, ast.ColumnRef)
    assert tuple(part.sval for part in row.lexpr.fields) == ('org_id',)
    assert not scalar_function(row.rexpr, 'current_org').args
    call = scalar_function(role, 'has_role')
    assert len(call.args) == 2
    assert isinstance(call.args[0], ast.A_Const) and call.args[0].val.sval == 'admin'
    assert not scalar_function(call.args[1], 'current_org').args


class AuditReadContract(unittest.TestCase):
    def test_current_migration_preserves_access_and_has_uncorrelated_gates(self):
        contract(SQL)

    def test_no_later_policy_replacement_is_silently_ignored(self):
        for path in sorted(MIGRATIONS.glob('*.sql')):
            if path.name > NAME:
                for raw in parse_sql(path.read_text(encoding='utf-8')):
                    if isinstance(raw.stmt, ast.CreatePolicyStmt):
                        self.assertNotEqual(raw.stmt.policy_name, 'audit_admin_read', path.name)

    def test_rejects_correlated_role_argument(self):
        with self.assertRaises(AssertionError):
            contract(SQL.replace("'admin', (select public.current_org())", "'admin', org_id"))

    def test_rejects_cross_org_or_gate(self):
        with self.assertRaises(AssertionError):
            contract(SQL.replace('and (select public.has_role', 'or (select public.has_role'))

    def test_rejects_non_admin_and_additional_grants(self):
        for mutated in (SQL.replace("'admin'", "'teacher'"), SQL + '\ngrant select on public.audit_log to anon;'):
            with self.assertRaises(AssertionError):
                contract(mutated)

    def test_invalid_sql_negative_control(self):
        with self.assertRaises(Exception):
            parse_sql('create policy broken on using (')


if __name__ == '__main__':
    unittest.main()
