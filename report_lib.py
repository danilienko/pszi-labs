"""Барлық зертханалық есептерге ортақ оформление (Word .docx).

Қолдану:
    from report_lib import Report
    r = Report(lab_no=2, title="Ақпараттық активтерді түгендеу және жіктеу")
    r.title_page()
    r.h1("Кіріспе"); r.p("..."); r.table(headers, rows, widths)
    r.image("path.png", width_in=6.0, caption="1-сурет. ...")
    r.save()   # → "Есеп №2 Мансур Д.К. СИБ-23-3.docx" (жоба түбірінде)
"""
from pathlib import Path

from docx import Document
from docx.enum.section import WD_ORIENT, WD_SECTION
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

ROOT = Path(__file__).resolve().parent
AUTHOR = "Мансур Д.К."
GROUP = "СИБ-23-3"
TEACHER = "Шегетаева А.К."
YEAR = "2026"
CITY = "Қарағанды"
UNIVERSITY = "АБЫЛҚАС САҒЫНОВ АТЫНДАҒЫ ҚАРАҒАНДЫ ТЕХНИКАЛЫҚ УНИВЕРСИТЕТІ"
DEPARTMENT = "Киберқауіпсіздік және жасанды интеллект кафедрасы"
SUBJECT = "Ақпаратты қорғау жүйелерін жобалау"

NAVY = "17365D"
LIGHT = "EDF2F7"
BORDER = "D9D9D9"
FONT = "Times New Roman"


def _shade(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = tc_pr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        tc_pr.append(shd)
    shd.set(qn("w:fill"), fill)
    shd.set(qn("w:val"), "clear")


def _borders(cell, color=BORDER):
    tc_pr = cell._tc.get_or_add_tcPr()
    borders = tc_pr.first_child_found_in("w:tcBorders")
    if borders is None:
        borders = OxmlElement("w:tcBorders")
        tc_pr.append(borders)
    for side in ("top", "left", "bottom", "right", "insideH", "insideV"):
        el = borders.find(qn(f"w:{side}"))
        if el is None:
            el = OxmlElement(f"w:{side}")
            borders.append(el)
        el.set(qn("w:val"), "single")
        el.set(qn("w:sz"), "6")
        el.set(qn("w:space"), "0")
        el.set(qn("w:color"), color)


def _margins(cell, top=90, start=100, bottom=90, end=100):
    tc_pr = cell._tc.get_or_add_tcPr()
    mar = tc_pr.first_child_found_in("w:tcMar")
    if mar is None:
        mar = OxmlElement("w:tcMar")
        tc_pr.append(mar)
    for m, v in (("top", top), ("start", start), ("bottom", bottom), ("end", end)):
        node = mar.find(qn(f"w:{m}"))
        if node is None:
            node = OxmlElement(f"w:{m}")
            mar.append(node)
        node.set(qn("w:w"), str(v))
        node.set(qn("w:type"), "dxa")


def _width(cell, inches):
    cell.width = Inches(inches)
    tc_pr = cell._tc.get_or_add_tcPr()
    tc_w = tc_pr.find(qn("w:tcW"))
    if tc_w is None:
        tc_w = OxmlElement("w:tcW")
        tc_pr.append(tc_w)
    tc_w.set(qn("w:w"), str(int(inches * 1440)))
    tc_w.set(qn("w:type"), "dxa")


def _repeat_header(row):
    pr = row._tr.get_or_add_trPr()
    el = OxmlElement("w:tblHeader")
    el.set(qn("w:val"), "true")
    pr.append(el)


def _no_split(row):
    pr = row._tr.get_or_add_trPr()
    pr.append(OxmlElement("w:cantSplit"))


def font_run(run, size=12, bold=False, color="000000", italic=False):
    run.font.name = FONT
    rpr = run._element.rPr
    for attr in ("ascii", "hAnsi", "eastAsia", "cs"):
        rpr.rFonts.set(qn(f"w:{attr}"), FONT)
    run.font.size = Pt(size)
    run.bold = bold
    run.italic = italic
    run.font.color.rgb = RGBColor.from_string(color)


class Report:
    def __init__(self, lab_no, title, out_name=None):
        self.lab_no = lab_no
        self.title = title
        self.out = ROOT / (out_name or f"Есеп №{lab_no} {AUTHOR} {GROUP}.docx")
        self.doc = Document()
        self._fig = 0
        self._break_next = False   # титулдан кейінгі бірінші абзац жаңа беттен басталады
        sec = self.doc.sections[0]
        sec.page_width, sec.page_height = Inches(8.5), Inches(11)
        sec.top_margin, sec.bottom_margin = Inches(0.75), Inches(0.7)
        sec.left_margin, sec.right_margin = Inches(0.85), Inches(0.75)
        normal = self.doc.styles["Normal"]
        normal.font.name = FONT
        normal._element.rPr.rFonts.set(qn("w:ascii"), FONT)
        normal._element.rPr.rFonts.set(qn("w:hAnsi"), FONT)
        normal.font.size = Pt(12)
        for name in ("Heading 1", "Heading 2", "Title"):
            st = self.doc.styles[name]
            st.font.name = FONT
            st._element.rPr.rFonts.set(qn("w:ascii"), FONT)
            st._element.rPr.rFonts.set(qn("w:hAnsi"), FONT)
            st.font.color.rgb = RGBColor(0, 0, 0)

    # ---------- Негізгі блоктар ----------
    def p(self, text="", align=WD_ALIGN_PARAGRAPH.JUSTIFY, before=0, after=6, first=0.3, size=12, line=1.3, bold=False, italic=False):
        para = self.doc.add_paragraph()
        para.alignment = align
        pf = para.paragraph_format
        pf.space_before, pf.space_after = Pt(before), Pt(after)
        pf.first_line_indent = Inches(first) if first else None
        pf.line_spacing = line
        font_run(para.add_run(text), size, bold=bold, italic=italic)
        self._new_page_if_needed(para)
        return para

    def _new_page_if_needed(self, para):
        # Бос бет шықпауы үшін бет үзілімі абзацтың өз қасиеті ретінде қойылады (page_break_before)
        if self._break_next:
            para.paragraph_format.page_break_before = True
            self._break_next = False

    def h1(self, text):
        return self._heading(text, 1)

    def h2(self, text):
        return self._heading(text, 2)

    def _heading(self, text, level):
        para = self.doc.add_paragraph()
        para.style = f"Heading {level}"
        para.alignment = WD_ALIGN_PARAGRAPH.LEFT
        pf = para.paragraph_format
        pf.space_before = Pt(14 if level == 1 else 9)
        pf.space_after = Pt(7)
        pf.keep_with_next = True
        font_run(para.add_run(text), 14 if level == 1 else 12, bold=True)
        self._new_page_if_needed(para)
        return para

    def bullet(self, text, level=0):
        para = self.doc.add_paragraph(style="List Bullet")
        pf = para.paragraph_format
        pf.left_indent = Inches(0.35 + level * 0.2)
        pf.first_line_indent = Inches(-0.18)
        pf.space_after = Pt(3)
        pf.line_spacing = 1.2
        font_run(para.add_run(text), 12)
        return para

    def qa(self, question, answer):
        para = self.doc.add_paragraph()
        para.paragraph_format.space_before = Pt(5)
        para.paragraph_format.space_after = Pt(3)
        para.paragraph_format.line_spacing = 1.25
        para.paragraph_format.keep_with_next = True
        font_run(para.add_run(question), 12, bold=True)
        return self.p(answer, after=5, line=1.25)

    def table(self, headers, rows, widths, font_size=10.5, first_col_center=True):
        t = self.doc.add_table(rows=1, cols=len(headers))
        t.alignment = WD_TABLE_ALIGNMENT.CENTER
        t.autofit = False
        hdr = t.rows[0]
        _repeat_header(hdr)
        for i, header in enumerate(headers):
            c = hdr.cells[i]
            _width(c, widths[i]); _shade(c, NAVY); _borders(c); _margins(c)
            c.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            para = c.paragraphs[0]
            para.alignment = WD_ALIGN_PARAGRAPH.CENTER
            para.paragraph_format.space_after = Pt(0)
            para.paragraph_format.line_spacing = 1.0
            font_run(para.add_run(header), font_size, bold=True, color="FFFFFF")
        for ridx, row in enumerate(rows):
            r = t.add_row()
            _no_split(r)
            for i, value in enumerate(row):
                c = r.cells[i]
                _width(c, widths[i]); _shade(c, "FFFFFF" if ridx % 2 == 0 else LIGHT); _borders(c); _margins(c)
                c.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
                para = c.paragraphs[0]
                para.alignment = WD_ALIGN_PARAGRAPH.CENTER if (i == 0 and first_col_center) else WD_ALIGN_PARAGRAPH.LEFT
                para.paragraph_format.space_after = Pt(0)
                para.paragraph_format.line_spacing = 1.05
                font_run(para.add_run(str(value)), font_size)
        self.doc.add_paragraph().paragraph_format.space_after = Pt(2)
        return t

    def image(self, path, width_in=6.0, caption=None):
        """PNG суретін ортаға қояды. caption берілмесе, нөмірленген тақырып қойылмайды."""
        para = self.doc.add_paragraph()
        para.alignment = WD_ALIGN_PARAGRAPH.CENTER
        para.paragraph_format.keep_with_next = bool(caption)
        para.add_run().add_picture(str(path), width=Inches(width_in))
        if caption:
            self._fig += 1
            cap = self.doc.add_paragraph()
            cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
            cap.paragraph_format.space_after = Pt(8)
            font_run(cap.add_run(caption), 11, italic=True)

    def page_break(self):
        self.doc.add_page_break()

    # ---------- Титул және сақтау ----------
    def _title_line(self, text, size=14, bold=False, before=0, indent=None):
        para = self.doc.add_paragraph()
        para.alignment = WD_ALIGN_PARAGRAPH.LEFT if indent else WD_ALIGN_PARAGRAPH.CENTER
        pf = para.paragraph_format
        pf.space_before, pf.space_after = Pt(before), Pt(0)
        pf.first_line_indent = None
        pf.left_indent = Inches(indent) if indent else None
        pf.line_spacing = 1.15
        font_run(para.add_run(text), size, bold=bold)
        return para

    def title_page(self, extra_lines=None):
        """Титул: университет, кафедра, жұмыс, пән, тақырып, тапсырған/қабылдаған, «Қарағанды, 2026».
        Министрлік жолы жоқ. Бос жолдар орнына абзац аралықтары қолданылады; қала мен жыл бірінші беттің
        төменгі колонтитулында тұрады, сондықтан титул ешқашан екінші бетке ауыспайды."""
        self._title_line(UNIVERSITY, bold=True)
        self._title_line(DEPARTMENT, before=6)
        self._title_line(f"ЗЕРТХАНАЛЫҚ ЖҰМЫС № {self.lab_no}", 16, bold=True, before=190)
        self._title_line(f"«{SUBJECT}» пәні бойынша", before=6)
        self._title_line(f"Тақырыбы: {self.title}", bold=True, before=14)
        for line in extra_lines or []:
            self._title_line(line, 13, before=4)
        self._title_line(f"Тапсырған: {AUTHOR}", before=170, indent=3.7)
        self._title_line(f"{GROUP} тобының студенті", indent=3.7)
        self._title_line(f"Қабылдаған: {TEACHER}", before=10, indent=3.7)
        sec = self.doc.sections[0]
        sec.different_first_page_header_footer = True   # титулда бет нөмірі көрсетілмейді
        foot = sec.first_page_footer.paragraphs[0]
        foot.alignment = WD_ALIGN_PARAGRAPH.CENTER
        font_run(foot.add_run(f"{CITY}, {YEAR}"), 14)
        self._break_next = True

    def body_section(self, width_in, height_in, left=None, right=None, top=None, bottom=None):
        """Титулдан кейін басқа бет пішімі керек болса (мысалы, альбомдық кесте), жаңа бөлім ашады.
        Титул кітаптық күйінде қалады; бөлім жаңа беттен басталатындықтан қосымша бет үзілімі қойылмайды."""
        sec = self.doc.add_section(WD_SECTION.NEW_PAGE)
        sec.orientation = WD_ORIENT.LANDSCAPE if width_in > height_in else WD_ORIENT.PORTRAIT
        sec.page_width, sec.page_height = Inches(width_in), Inches(height_in)
        for name, value in (("left_margin", left), ("right_margin", right), ("top_margin", top), ("bottom_margin", bottom)):
            if value is not None:
                setattr(sec, name, Inches(value))
        sec.different_first_page_header_footer = False   # «Қарағанды, 2026» тек титулда
        self._break_next = False
        return sec

    def references(self, items):
        self.h1("Пайдаланылған әдебиеттер")
        for i, ref in enumerate(items, 1):
            self.p(f"{i}. {ref}", after=4, first=0, size=11, line=1.15)

    def save(self):
        for i, section in enumerate(self.doc.sections):
            if i and section.footer.is_linked_to_previous:
                continue   # байланысқан колонтитулға бет нөмірі екінші рет қосылмайды
            para = section.footer.paragraphs[0]
            para.alignment = WD_ALIGN_PARAGRAPH.CENTER
            para.paragraph_format.space_before = Pt(3)
            run = para.add_run()
            font_run(run, 10)
            fld = OxmlElement("w:fldSimple")
            fld.set(qn("w:instr"), "PAGE")
            run._r.addnext(fld)
        props = self.doc.core_properties
        props.title = f"Зертханалық жұмыс №{self.lab_no}"
        props.author = AUTHOR
        props.subject = self.title
        self.doc.save(self.out)
        print(self.out)
        return self.out
