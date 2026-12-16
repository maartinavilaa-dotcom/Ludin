#!/usr/bin/env python3
"""Verificador independiente de respaldos de Mon Français (formatos 1 y 2).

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
# D5 · formato 2 (estado v2): misma cabecera con schemaVersion/dataVersion 2 y storageKey monfrancais-v2; esquema BACKUP_SCHEMA_V2.json
V2 = {"schemaVersion": 2, "storageKey": "monfrancais-v2", "dataVersion": 2}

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


def verdict(doc, schema_path):
    """True si el documento no produce ningún FAIL (lo que la app debería aceptar)."""
    import tempfile
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as f:
        f.write(doc)
        name = f.name
    try:
        import io
        import contextlib
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            code = main([name, "--schema", schema_path])
        return code == 0
    finally:
        os.unlink(name)


def main(argv):
    if "--batch" in argv:
        # Entrada: archivo JSON con una lista de cadenas (cada una, un documento a restaurar).
        # Salida: lista JSON de booleanos (true = sin FAIL).
        here = os.path.dirname(os.path.abspath(__file__))
        sp = os.path.join(here, "..", "BACKUP_SCHEMA.json")
        with open(argv[argv.index("--batch") + 1], encoding="utf-8") as f:
            docs = json.load(f)
        print(json.dumps([verdict(d, sp) for d in docs]))
        return 0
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

    ver = 1
    if j.get("format") != FORMAT:
        if isinstance(j.get("stats"), dict):
            ver = 2 if isinstance(j.get("meta"), dict) and j["meta"].get("schemaVersion") == 2 else 1
            out("WARN", "estado sin cabecera («Copiar copia de seguridad», v%d): solo se valida data" % ver)
            j = {"data": j}
            raw = True
        else:
            out("FAIL", "format = %r (esperado %r)" % (j.get("format"), FORMAT))
            return report(res, argv)
    else:
        raw = False
        out("PASS", "format = %s" % FORMAT)
        ver = 2 if j.get("schemaVersion") == 2 else 1
        out("INFO", "formato %d" % ver)
        exps = (("schemaVersion", SCHEMA_VERSION), ("storageKey", STORAGE_KEY), ("dataVersion", DATA_VERSION)) if ver == 1 else tuple(V2.items())
        for k, exp in exps + (("app", "Mon Français"),):
            out("PASS" if j.get(k) == exp else "FAIL", "%s = %r (esperado %r)" % (k, j.get(k), exp))
        data = j.get("data")
        if not isinstance(data, dict):
            out("FAIL", "data es un objeto")
            return report(res, argv)
        floats = check_numbers(data)
        out("PASS" if not floats else "WARN", "data solo contiene enteros (serialización idéntica a JavaScript)" + ("" if not floats else ": decimales en " + ", ".join(floats[:5])))
        cs = fnv1a32_utf16(js_stringify(data))
        if "checksum" not in j:
            out("FAIL", "falta checksum (la app 1.1.1 lo rechaza; la 1.1.0 lo aceptaba)")
        else:
            out("PASS" if cs == j["checksum"] else "FAIL", "checksum recalculado %s / declarado %s" % (cs, j.get("checksum")))
        s = j.get("summary") if isinstance(j.get("summary"), dict) else {}
        st = data.get("stats") if isinstance(data.get("stats"), dict) else {}

        def ln(x):
            return len(x) if isinstance(x, (dict, list)) else 0

        exp = {
            "topicStatuses": ln(data.get("status")),
            "futureStatuses": ln(data.get("future")),
            "exercises": st.get("n", 0),
            "correct": st.get("ok", 0),
            "history": ln(data.get("hist")),
            "cards": ln(data.get("cards")),
            "savedAt": data.get("savedAt", 0),
        }
        diff = {k: (s.get(k), v) for k, v in exp.items() if s.get(k) != v}
        out("PASS" if not diff else "FAIL", "summary coincide con data" + ("" if not diff else ": %r" % diff))

    data = j["data"]
    if not isinstance(data, dict):
        out("FAIL", "data es un objeto")
        return report(res, argv)
    # Regla mínima que aplica la propia app al restaurar
    out("PASS" if isinstance(data.get("stats"), dict) else "FAIL", "data.stats existe (regla de la app al restaurar)")

    # Coherencia semántica (no la comprueba la app; solo avisa)
    st = data.get("stats") if isinstance(data.get("stats"), dict) else {}
    incoh = []
    try:
        _semantic(st, data, incoh)
    except (TypeError, AttributeError):
        incoh.append("no evaluable (tipos incorrectos; ver esquema)")
    out("PASS" if not incoh else "WARN", "coherencia semántica" + ("" if not incoh else ": " + "; ".join(incoh)))
    if ver == 2:
        _v2_check(data, out)
        if os.path.basename(schema_path) == "BACKUP_SCHEMA.json":   # el de formato 1 no sirve para el 2
            schema_path = os.path.join(os.path.dirname(schema_path), "BACKUP_SCHEMA_V2.json")
    _schema_check(j, data, raw, schema_path, out, ver)
    return report(res, argv)


def _semantic(st, data, incoh):
    if isinstance(st.get("ok"), int) and isinstance(st.get("n"), int) and st["ok"] > st["n"]:
        incoh.append("stats.ok > stats.n")
    for grp in ("topics", "verbs"):
        g = st.get(grp)
        for k, v in (g.items() if isinstance(g, dict) else []):
            if isinstance(v, dict) and isinstance(v.get("ok"), int) and isinstance(v.get("n"), int) and v["ok"] > v["n"]:
                incoh.append("stats.%s.%s ok > n" % (grp, k))
    hist = data.get("hist") if isinstance(data.get("hist"), list) else []
    ds = [h.get("d") for h in hist if isinstance(h, dict) and isinstance(h.get("d"), int)]
    if ds != sorted(ds, reverse=True):
        incoh.append("hist no está en orden descendente")


def _v2_check(data, out):
    """Reglas del estado v2 comprobadas sin el esquema (independientes de jsonschema)."""
    import re
    m = data.get("meta")
    ok = isinstance(m, dict) and m.get("schemaVersion") == 2 and isinstance(m.get("migrations"), list) and set(m) <= {"schemaVersion", "migrations", "extra"}
    out("PASS" if ok else "FAIL", "meta del estado v2 (schemaVersion 2, migrations, extra opcional)")
    known = {"status", "future", "stats", "hist", "cards", "prefs", "savedAt", "meta"}
    out("PASS" if set(data) <= known else "FAIL", "sin campos desconocidos en el estado v2" + ("" if set(data) <= known else ": " + ", ".join(sorted(set(data) - known))))
    cards = data.get("cards") if isinstance(data.get("cards"), dict) else {}
    bad = [k for k in cards if not re.match(r"^card:[a-z]+:[a-z0-9:-]+$", k)]
    out("PASS" if not bad else "FAIL", "ids de carta canónicos" + ("" if not bad else ": " + ", ".join(bad[:5])))
    lab = (data.get("prefs") or {}).get("lab") if isinstance(data.get("prefs"), dict) else None
    out("PASS" if not (isinstance(lab, dict) and lab.get("modal") == "faut") else "FAIL", "prefs.lab.modal usa el lexema canónico (falloir, no el alias faut)")


def _schema_check(j, data, raw, schema_path, out, ver=1):
    try:
        import jsonschema  # type: ignore
    except ImportError:
        out("SKIP", "jsonschema no instalado: no se validó contra BACKUP_SCHEMA.json")
    else:
        with open(schema_path, encoding="utf-8") as f:
            schema = json.load(f)
        target = j if not raw else data
        sch = schema if not raw else dict(schema["$defs"]["stateV%d" % ver], **{"$defs": schema["$defs"]})
        v = jsonschema.Draft202012Validator(sch)
        errs = sorted(v.iter_errors(target), key=lambda e: list(e.path))
        if errs:
            for e in errs[:20]:
                out("FAIL", "esquema: %s → %s" % ("/".join(map(str, e.path)) or "(raíz)", e.message))
        else:
            out("PASS", "válido contra %s" % os.path.basename(schema_path) + (" ($defs/stateV%d)" % ver if raw else ""))


def report(res, argv):
    if "--json" in argv:
        print(json.dumps([{"level": l, "check": m} for l, m in res], ensure_ascii=False, indent=1))
    else:
        for l, m in res:
            print("%-4s %s" % (l, m))
    return 1 if any(l == "FAIL" for l, _ in res) else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
