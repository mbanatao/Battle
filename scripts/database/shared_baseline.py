"""Print one reviewed Batalla migration for an existing, multi-application database.

Run each file in sorted filename order in its own transaction. The digest
pins the complete input set; new upstream migrations require a fresh review.
Only expose the batalla schema after the whole baseline passes its checks.
"""
from hashlib import sha256
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[2]
FILES = sorted((ROOT / "supabase/migrations").glob("*.sql"))
BASELINE = "148a209c9ebe38bd103d98b261188d717ff9ebc278bafb01fc67d4847a68deb7"


def project(path):
    sql = path.read_text()
    # Schema identifiers, distinct from the PUBLIC grantee and the storage
    # bucket's boolean public column. Preserve those PostgreSQL meanings.
    sql = re.sub(r"\b(public|private)\.", lambda m: {"public": "batalla.", "private": "batalla_private."}[m[1]], sql)
    sql = re.sub(r"(schema (?:if not exists )?)(public|private)\b",
                 lambda m: m[1] + {"public": "batalla", "private": "batalla_private"}[m[2]], sql)
    sql = re.sub(r"(search_path\s*=\s*)([a-z_, ]+)",
                 lambda m: m[1] + re.sub(r"\b(public|private)\b", lambda n: {"public": "batalla", "private": "batalla_private"}[n[1]], m[2]), sql)
    sql = sql.replace("nspname = 'public'", "nspname = 'batalla'")
    sql = sql.replace("n.nspname in ('public', 'storage')",
                      "(n.nspname = 'batalla' or (n.nspname = 'storage' and c.relname = 'objects' and p.polname in ('batalla_doc_select','batalla_doc_insert','batalla_doc_delete')))")
    for name in ("select", "insert", "delete"):
        sql = sql.replace("policy matter_documents_" + name, "policy batalla_doc_" + name)
    sql = sql.replace("require_permanent_user_for_matter_documents", "batalla_doc_permanent_user")
    sql = sql.replace("'matter-documents'", "'batalla-matter-documents'")

    if path == FILES[0]:
        # The invitation claim provisions a profile when the person actually
        # joins this office. Other products' Auth signups are unrelated.
        start = sql.index("create or replace function batalla.handle_new_auth_user()")
        end = sql.index("create or replace function batalla.is_firm_member(", start)
        sql = sql[:start] + sql[end:]
        sql = """create schema batalla;
create schema batalla_private;
revoke all on schema batalla, batalla_private from public, anon, authenticated;
grant usage on schema batalla to anon, authenticated, service_role;
""" + sql
    # The shared installation omits the project-wide signup trigger and its function.
    sql = sql.replace("revoke all on function batalla.handle_new_auth_user() from public, anon, authenticated;", "")
    return sql


if __name__ == "__main__":
    digest = sha256()
    for item in FILES:
        digest.update(item.name.encode() + b"\0" + item.read_bytes() + b"\0")
    if digest.hexdigest() != BASELINE:
        raise SystemExit("Unreviewed migration set")
    by_name = {item.name: item for item in FILES}
    if len(sys.argv) != 2 or sys.argv[1] not in by_name:
        raise SystemExit("Supply one reviewed migration filename")
    print(project(by_name[sys.argv[1]]))
