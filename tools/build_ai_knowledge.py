"""ИИ-көмекшіге арналған білім базасын алты Word есептен жинайды.

Нәтиже: netlify/lib/knowledge.mjs (бір мәтін жолы, функция оны жүйелік нұсқаулыққа қосады).
Есептер өзгерсе, қайта іске қосыңыз:  python tools/build_ai_knowledge.py
"""
import json
import sys
from pathlib import Path

from docx import Document
from docx.table import Table
from docx.text.paragraph import Paragraph

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "netlify" / "lib" / "knowledge.mjs"
PAGES = {n: f"lab{n}.html" for n in range(1, 7)}


def blocks(doc):
    """Құжат денесіндегі абзацтар мен кестелер, бастапқы ретімен."""
    for child in doc.element.body.iterchildren():
        tag = child.tag.rsplit("}", 1)[-1]
        if tag == "p":
            yield Paragraph(child, doc)
        elif tag == "tbl":
            yield Table(child, doc)


def table_text(table):
    lines = []
    for row in table.rows:
        cells = []
        for cell in row.cells:
            text = " ".join(cell.text.split())
            if not cells or cells[-1] != text:  # біріктірілген ұяшықтар қайталанбасын
                cells.append(text)
        lines.append("| " + " | ".join(cells) + " |")
    return "\n".join(lines)


def report_text(n):
    path = ROOT / f"Есеп №{n} Мансур Д.К. СИБ-23-3.docx"
    doc = Document(str(path))
    out, started = [], False
    for block in blocks(doc):
        if isinstance(block, Paragraph):
            text = " ".join(block.text.split())
            style = block.style.name if block.style is not None else ""
            if not started:
                # Титул парағын өткізіп жібереміз: мазмұн бірінші тақырыптан басталады
                if style.startswith("Heading"):
                    started = True
                else:
                    continue
            if not text:
                continue
            if style.startswith("Heading"):
                level = 3 if style.endswith("1") else 4
                out.append("\n" + "#" * level + " " + text)
            else:
                out.append(text)
        elif started:
            out.append(table_text(block))
    return "\n".join(out).strip()


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    parts = []
    for n in range(1, 7):
        title = None
        text = report_text(n)
        for line in text.splitlines():
            if line.startswith("Жұмыстың атауы:"):
                title = line.split(":", 1)[1].strip().rstrip(".")
                break
        head = f"## Зертханалық жұмыс №{n}" + (f": {title}" if title else "")
        parts.append(f"{head}\nСайттағы беті: {PAGES[n]} · Word есебі: reports/esep-{n}.docx\n\n{text}")
    knowledge = "\n\n".join(parts) + "\n"
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(
        "// Автоматты түрде жасалған: python tools/build_ai_knowledge.py. Қолмен өзгертпеңіз.\n"
        f"export default {json.dumps(knowledge, ensure_ascii=False)};\n",
        encoding="utf-8",
    )
    print(f"{OUT.relative_to(ROOT)}: {len(knowledge)} таңба, {len(knowledge.split())} сөз")


if __name__ == "__main__":
    main()
