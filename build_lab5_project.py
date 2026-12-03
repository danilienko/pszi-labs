"""Тек №5 зертханалық жұмысқа арналған жеке жоба папкасын жинайды: ../ПСЗИ Лаба 5.

Ішінде: index.html (№5 беттің 3D-сайты, басқа зертханаларға сілтемесіз), қажетті CSS/JS файлдары,
Word есебі, Netlify үшін _headers және жергілікті ашуға арналған start-site.bat.
Іске қосу:  python build_lab5_project.py
"""
import re
import shutil
import subprocess
import sys
from pathlib import Path

from make_netlify import build_headers, refs_of

ROOT = Path(__file__).resolve().parent
TARGET = ROOT.parent / "ПСЗИ Лаба 5"
DOCX = "Есеп №5 Мансур Д.К. СИБ-23-3.docx"

if TARGET.exists():
    shutil.rmtree(TARGET)
TARGET.mkdir()

# 1) lab5.html бетінен басталатын барлық тәуелді файлдар
files, queue = set(), ["lab5.html"]
while queue:
    rel = queue.pop()
    src = ROOT / rel
    if not src.is_file() or src.suffix.lower() not in (".html", ".css", ".js", ".mjs"):
        continue
    for ref in refs_of(rel, src.read_text(encoding="utf-8")):
        if ref.endswith(".html") or ref in files:      # басқа беттер (lab1…lab6, index, reports) кірмейді
            continue
        files.add(ref)
        queue.append(ref)
for rel in sorted(files):
    if (ROOT / rel).is_file():
        (TARGET / rel).parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(ROOT / rel, TARGET / rel)

# 2) index.html: жалғыз зертхана, басқа беттерге сілтемелер алынады, есеп сілтемесі — жергілікті файл
html = (ROOT / "lab5.html").read_text(encoding="utf-8")
html = html.replace('<a class="brand" href="index.html">Мансур Данил</a>', '<a class="brand" href="index.html">№5 · Қорғалған желілік архитектураны жобалау</a>')
html = re.sub(r'<nav class="lab-pager"[^>]*>.*?</nav>', '<nav class="lab-pager" aria-label="Зертханалық жұмыс"><a class="on" href="index.html">5</a></nav>', html, flags=re.S)
html = re.sub(r'\s*<a class="lab-link" href="lab6\.html">.*?</a>', '', html, flags=re.S)
html = html.replace('href="reports.html#lab5"', 'href="esep-5.docx" download="Есеп №5 Қорғалған желілік архитектура.docx"')
html = html.replace('<b>№5 есепті оқу немесе жүктеп алу</b>', '<b>№5 есепті жүктеп алу</b>')
assert not re.search(r"Мансур|СИБ-23|Данил", html)          # сайтта аты-жөні мен тобы көрсетілмейді
assert "lab6.html" not in html and "reports.html" not in html
(TARGET / "index.html").write_text(html, encoding="utf-8")

# 3) Word есебі (жаңартылған нұсқа) және сайттағы ASCII көшірмесі
subprocess.run([sys.executable, str(ROOT / "build_lab5_report.py"), str(TARGET / DOCX)], check=True, cwd=ROOT)
shutil.copy2(TARGET / DOCX, TARGET / "esep-5.docx")

# 4) Netlify үшін CSP тақырыптары және жергілікті ашу файлы
(TARGET / "_headers").write_text(build_headers([html]), encoding="utf-8")
(TARGET / "start-site.bat").write_text(
    '@echo off\r\nrem Opens Lab 5 locally: starts a small web server and the browser.\r\n'
    'cd /d "%~dp0"\r\nstart "" "http://localhost:8005/index.html"\r\npython -m http.server 8005\r\n', encoding="ascii")

print("Дайын:", TARGET)
print("Файлдар:", len(list(TARGET.rglob("*"))))
