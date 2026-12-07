#!/usr/bin/env python3
"""Verificador independiente de respaldos de Mon Français (formato 1).

Implementación separada de la app (Python, sin navegador). Sirve para auditar
un archivo exportado sin confiar en el código que lo generó.

Uso:
  python3 -I tests/verify_backup.py ARCHIVO.json [--schema BACKUP_SCHEMA.json] [--json]
  python3 -I tests/verify_backup.py --vectors      # imprime los vectores de checksum

Salida: una línea PASS/FAIL/WARN por comprobación; código 0 si no hay FAIL.
Solo usa la biblioteca estándar; si `jsonschema` está instalado, valida además
contra BACKUP_SCHEMA.json (si no, lo indica como SKIP, no como PASS).
"""
import json
import os
import sys

FORMAT = "mon-francais-backup"
SCHEMA_VERSION = 1
STORAGE_KEY = "monfrancais-v1"
DATA_VERSION = 1

VECTORS = ["", "a", "foobar", "é", "Elles parlent anglais.", "peux → pourrais", "😀", '{"stats":{"ok":0,"n":0}}']


def fnv1a32_utf16(s: str) -> str:
    """FNV-1a 32 bits sobre unidades de código UTF-16 (igual que bkHash en la app).

    h = 0x811c9dc5; por cada unidad u (0..0xFFFF): h ^= u; h = (h * 0x01000193) mod 2**32.
    Para texto ASCII coincide con FNV-1a estándar sobre bytes; para otros
    caracteres NO (se XOR-ea la unidad de 16 bits completa, no bytes UTF-8).
    """
    b = s.encode("utf-16-le", "surrogatepass")
    h = 0x811C9DC5
    for i in range(0, len(b), 2):
        h ^= b[i] | (b[i + 1] << 8)
        h = (h * 0x01000193) & 0xFFFFFFFF
    return "fnv1a32:%08x" % h


def js_stringify(obj) -> str:
    """Equivalente a JSON.stringify(obj) para los tipos del estado v1.

    Conserva el orden de claves del archivo, no escapa no-ASCII y no deja espacios.
    Limitación documentada: los números con decimales o exponentes pueden
    escribirse distinto que en JavaScript; el estado v1 solo contiene enteros,
    booleanos y cadenas, y check_numbers() lo comprueba.
    """
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":"), allow_nan=False)


def check_numbers(obj, path="data"):
    bad = []
    if isinstance(obj, float):
        bad.append(path)
    elif isinstance(obj, dict):
        for k, v in obj.items():
            bad += check_numbers(v, path + "." + k)
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            bad += check_numbers(v, "%s[%d]" % (path, i))
    return bad


def main(argv):
    if "--vectors" in argv:
        for v in VECTORS:
            print(json.dumps(v, ensure_ascii=False), fnv1a32_utf16(v))
        return 0
    args = [a for a in argv if not a.startswith("--")]
    if not args:
        print(__doc__)
        return 2
    path = args[0]
    here = os.path.dirname(os.path.abspath(__file__))
    schema_path = os.path.join(here, "..", "BACKUP_SCHEMA.json")
    if "--schema" in argv:
        schema_path = argv[argv.index("--schema") + 1]

    res = []

    def out(level, msg):
        res.append((level, msg))

    try:
        with open(path, encoding="utf-8") as f:
            j = json.load(f)
    except Exception as e:  # noqa: BLE001
        out("FAIL", "JSON válido: %s" % e)
        return report(res, argv)
    out("PASS", "JSON válido")

    if not isinstance(j, dict):
        out("FAIL", "la raíz es un objeto")
        return report(res, argv)

    if j.get("format") != FORMAT:
        if isinstance(j.get("stats"), dict):
            out("WARN", "formato antiguo (estado v1 sin cabecera, «Copiar copia de seguridad»): solo se valida data")
            j = {"data": j}
            raw = True
        else:
            out("FAIL", "format = %r (esperado %r)" % (j.get("format"), FORMAT))
            return report(res, argv)
    else:
        raw = False
        out("PASS", "format = %s" % FORMAT)
        for k, exp in (("schemaVersion", SCHEMA_VERSION), ("storageKey", STORAGE_KEY), ("dataVersion", DATA_VERSION)):
            out("PASS" if j.get(k) == exp else "FAIL", "%s = %r (esperado %r)" % (k, j.get(k), exp))
        data = j.get("data")
        if not isinstance(data, dict):
            out("FAIL", "data es un objeto")
            return report(res, argv)
        floats = check_numbers(data)
        out("PASS" if not floats else "WARN", "data solo contiene enteros (serialización idéntica a JavaScript)" + ("" if not floats else ": decimales en " + ", ".join(floats[:5])))
        cs = fnv1a32_utf16(js_stringify(data))
        if "checksum" not in j:
            out("WARN", "sin checksum: la app 1.1.0 lo aceptaría igualmente")
        else:
            out("PASS" if cs == j["checksum"] else "FAIL", "checksum recalculado %s / declarado %s" % (cs, j.get("checksum")))
        s = j.get("summary") or {}
        st = data.get("stats") or {}
        exp = {
            "topicStatuses": len(data.get("status") or {}),
            "futureStatuses": len(data.get("future") or {}),
            "exercises": st.get("n", 0),
            "correct": st.get("ok", 0),
            "history": len(data.get("hist") or []),
            "cards": len(data.get("cards") or {}),
            "savedAt": data.get("savedAt", 0),
        }
        diff = {k: (s.get(k), v) for k, v in exp.items() if s.get(k) != v}
        out("PASS" if not diff else "FAIL", "summary coincide con data" + ("" if not diff else ": %r" % diff))

    data = j["data"]
    # Regla mínima que aplica la propia app al restaurar
    out("PASS" if isinstance(data.get("stats"), dict) else "FAIL", "data.stats existe (regla de la app al restaurar)")

    # Coherencia semántica (no la comprueba la app)
    st = data.get("stats") or {}
    incoh = []
    if isinstance(st.get("ok"), int) and isinstance(st.get("n"), int) and st["ok"] > st["n"]:
        incoh.append("stats.ok > stats.n")
    for grp in ("topics", "verbs"):
        for k, v in (st.get(grp) or {}).items():
            if isinstance(v, dict) and v.get("ok", 0) > v.get("n", 0):
                incoh.append("stats.%s.%s ok > n" % (grp, k))
    hist = data.get("hist") or []
    ds = [h.get("d", 0) for h in hist if isinstance(h, dict)]
    if ds != sorted(ds, reverse=True):
        incoh.append("hist no está en orden descendente")
    out("PASS" if not incoh else "WARN", "coherencia semántica" + ("" if not incoh else ": " + "; ".join(incoh)))

    # Esquema
    try:
        import jsonschema  # type: ignore
    except ImportError:
        out("SKIP", "jsonschema no instalado: no se validó contra BACKUP_SCHEMA.json")
    else:
        with open(schema_path, encoding="utf-8") as f:
            schema = json.load(f)
        target = j if not raw else data
        sch = schema if not raw else dict(schema["$defs"]["stateV1"], **{"$defs": schema["$defs"]})
        v = jsonschema.Draft202012Validator(sch)
        errs = sorted(v.iter_errors(target), key=lambda e: list(e.path))
        if errs:
            for e in errs[:20]:
                out("FAIL", "esquema: %s → %s" % ("/".join(map(str, e.path)) or "(raíz)", e.message))
        else:
            out("PASS", "válido contra BACKUP_SCHEMA.json" + (" ($defs/stateV1)" if raw else ""))

    return report(res, argv)


def report(res, argv):
    if "--json" in argv:
        print(json.dumps([{"level": l, "check": m} for l, m in res], ensure_ascii=False, indent=1))
    else:
        for l, m in res:
            print("%-4s %s" % (l, m))
    return 1 if any(l == "FAIL" for l, _ in res) else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
