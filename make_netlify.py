"""Netlify Drop үшін таза папка жинайды: netlify-deploy/.

Түбірдегі барлық *.html беттерден бастап, оларда сілтеме жасалған файлдарды рекурсивті жинайды:
  · HTML: src / href
  · CSS: url(...) және @import
  · JS (ES-модульдер): from './x.js', import './x.js', import('./x.js')
(Есептер reports/esep-N.docx ретінде кіреді; .msi, .py, _legacy/, docs/ және қолданылмайтын медиа кірмейді.)
Сонымен қатар _headers жазады: "Powered by Netlify" белгісі inline-скрипт арқылы жұмыс істейтіндіктен,
script-src ішінде 'unsafe-inline' жоқ, ал сайттың өз inline-блоктары (importmap) хеш арқылы рұқсат етіледі.

Іске қосу:  python make_netlify.py  → netlify-deploy папкасын app.netlify.com/drop бетіне сүйреңіз.
"""
import base64
import hashlib
import re
import shutil
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "netlify-deploy"
EXTERNAL = re.compile(r"^(https?:|data:|mailto:|tel:|//|#|javascript:)")


def norm(base: str, ref: str):
    """Сілтемені түбірге қатысты POSIX жолына айналдырады."""
    ref = ref.strip().strip("'\"").split("#")[0].split("?")[0]
    if not ref or EXTERNAL.match(ref):
        return None
    parts = list(PurePosixPath(base).parent.parts) if not ref.startswith("/") else []
    for seg in ref.lstrip("/").split("/"):
        if seg == "..":
            if parts:
                parts.pop()
        elif seg and seg != ".":
            parts.append(seg)
    return "/".join(parts)


def refs_of(rel: str, text: str):
    ext = Path(rel).suffix.lower()
    found = []
    if ext in (".html", ".htm"):
        found += re.findall(r'(?:src|href)="([^"]+)"', text)
        found += re.findall(r"url\(([^)]+)\)", text)
    elif ext == ".css":
        found += re.findall(r"url\(([^)]+)\)", text)
        found += re.findall(r"@import\s+(?:url\()?['\"]([^'\"]+)['\"]", text)
    elif ext in (".js", ".mjs"):
        found += re.findall(r"""(?:from|import)\s*['"](\.{1,2}/[^'"]+)['"]""", text)
        found += re.findall(r"""import\(\s*['"](\.{1,2}/[^'"]+)['"]\s*\)""", text)
    for ref in found:
        path = norm(rel, ref)
        if path:
            yield path


def build_headers(pages):
    """Барлық беттердегі inline-скрипттердің SHA-256 хештері (бірдей блоктар бір рет)."""
    hashes = []
    for html in pages:
        for block in re.findall(r"<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>", html, flags=re.S):
            h = "'sha256-" + base64.b64encode(hashlib.sha256(block.encode("utf-8")).digest()).decode() + "'"
            if h not in hashes:
                hashes.append(h)
    csp = "; ".join([
        "default-src 'self'",
        "script-src 'self' https://cdn.jsdelivr.net " + " ".join(hashes),
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src https://fonts.gstatic.com",
        "img-src 'self' data: blob:",
        "media-src 'self' blob: https://d8j0ntlcm91z4.cloudfront.net",
        "connect-src 'self' https://cdn.jsdelivr.net",
        "object-src 'none'",
        "base-uri 'self'",
    ])
    return f"/*\n  Content-Security-Policy: {csp}\n"


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()

    # Word есептері: түбірдегі «Есеп №N Мансур Д.К. СИБ-23-3.docx» → reports/esep-N.docx (сілтемелер ASCII атпен)
    (ROOT / "reports").mkdir(exist_ok=True)
    for n in range(1, 7):
        src = ROOT / f"Есеп №{n} Мансур Д.К. СИБ-23-3.docx"
        if src.is_file():
            shutil.copy2(src, ROOT / "reports" / f"esep-{n}.docx")

    entry = sorted(p.name for p in ROOT.glob("*.html") if not p.name.startswith("_"))
    files, queue, missing, pages = set(entry), list(entry), [], []
    while queue:
        rel = queue.pop()
        src = ROOT / rel
        if not src.is_file():
            missing.append(rel)
            files.discard(rel)
            continue
        if src.suffix.lower() not in (".html", ".htm", ".css", ".js", ".mjs"):
            continue
        text = src.read_text(encoding="utf-8")
        if src.suffix.lower() in (".html", ".htm"):
            pages.append(text)
        for ref in refs_of(rel, text):
            if ref not in files:
                files.add(ref)
                queue.append(ref)

    for rel in sorted(files):
        src = ROOT / rel
        if src.is_file():
            dst = OUT / rel
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dst)

    (OUT / "_headers").write_text(build_headers(pages), encoding="utf-8")

    total = sum(f.stat().st_size for f in OUT.rglob("*") if f.is_file())
    print(f"Дайын: {OUT}")
    print(f"Беттер: {len(entry)}, файлдар: {len(files)}, көлемі: {total / 1024 / 1024:.1f} МБ")
    if missing:
        print("Табылмады:", ", ".join(sorted(set(missing))))


if __name__ == "__main__":
    main()
