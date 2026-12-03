"""№3 зертханалық жұмыстың есебін ортақ модельден құрастырады."""
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from math import atan2, cos, sin, pi
from report_lib import Report

ROOT = Path(__file__).resolve().parent
MODEL = json.loads((ROOT / "labs" / "lab3-data.json").read_text(encoding="utf-8"))
SHARED = json.loads((ROOT / "labs" / "data.json").read_text(encoding="utf-8"))
ASSET = next(a for a in SHARED["ASSETS"] if a["id"] == "A01")
assert ASSET["name"] == MODEL["asset"]["name"]
ASSETS = {a["id"]: a for a in SHARED["ASSETS"]}
ATTACKERS = {a["id"]: a["name"] for a in MODEL["attackers"]}
THREATS = {t["id"]: t for t in MODEL["threats"]}
OUT = ROOT / "report_assets"
OUT.mkdir(exist_ok=True)
FONT = Path("C:/Windows/Fonts/arial.ttf")
BOLD = Path("C:/Windows/Fonts/arialbd.ttf")


def font(size, bold=False):
    return ImageFont.truetype(str(BOLD if bold else FONT), size)


def label(draw, xy, text, size=15, fill="#20313a", anchor="mm", bold=False):
    draw.text(xy, text, font=font(size, bold), fill=fill, anchor=anchor)


def dashed_box(draw, box, color="#ba5264", width=3, dash=18, gap=11):
    x1, y1, x2, y2 = box
    for y in (y1, y2):
        x = x1
        while x < x2:
            draw.line((x, y, min(x+dash, x2), y), fill=color, width=width)
            x += dash + gap
    for x in (x1, x2):
        y = y1
        while y < y2:
            draw.line((x, y, x, min(y+dash, y2)), fill=color, width=width)
            y += dash + gap


def draw_dfd():
    image = Image.new("RGB", (2160, 820), "white")
    d = ImageDraw.Draw(image)
    zones = [(10, 310, "Интернет"), (335, 165, "DMZ"),
             (515, 175, "Ішкі желі"), (705, 360, "Дерекқор аймағы")]
    d.rectangle((650, 12, 2145, 795), fill="#fff8f9")
    dashed_box(d, (650, 12, 2145, 795), color="#963c4a", width=4, dash=26, gap=14)
    for x, w, title in zones:
        d.rounded_rectangle((2*x, 44, 2*(x+w), 774), radius=24, fill="#f5f8fa")
        dashed_box(d, (2*x, 44, 2*(x+w), 774))
        label(d, (2*x+25, 98), title, 22, "#8d3342", "lm", True)
    nodes = {n["id"]: n for n in MODEL["nodes"]}
    for idx, flow in enumerate(MODEL["flows"]):
        a, b = nodes[flow["from"]], nodes[flow["to"]]
        off = -8 if idx % 2 else 8
        start = (2*(a["x"]+35), 2*(a["y"]+off))
        end = (2*(b["x"]-35), 2*(b["y"]+off))
        d.line((start, end), fill="#4e8592", width=3)
        angle = atan2(end[1]-start[1], end[0]-start[0])
        left = (end[0]-20*cos(angle-pi/6), end[1]-20*sin(angle-pi/6))
        right = (end[0]-20*cos(angle+pi/6), end[1]-20*sin(angle+pi/6))
        d.polygon((end, left, right), fill="#4e8592")
        label(d, (a["x"]+b["x"], a["y"]+b["y"]-25-idx%2*18), flow["id"], 20, "#9d3446", bold=True)
    for n in MODEL["nodes"]:
        color = "#fff0e9" if n["kind"] == "Сыртқы субъект" else "#e9f3f6"
        x, y = n["x"]*2, n["y"]*2
        d.rounded_rectangle((x-112,y-42,x+112,y+42), radius=15, fill=color, outline="#578d9b", width=3)
        label(d, (x,y), n["name"], 15, bold=True)
    for b in MODEL["boundaries"]:
        label(d, (b["x"]*2, 27), b["id"], 21, "#9d3446", bold=True)
    label(d, (1810, 27), "Жүйе шекарасы", 19, "#963c4a", bold=True)
    path = OUT / "lab3_dfd.png"
    image.save(path)
    return path


def draw_matrix():
    image = Image.new("RGB", (1050, 750), "white")
    d = ImageDraw.Draw(image)
    label(d, (525, 30), "Тәуекел матрицасы", 30, bold=True)
    for p in range(1, 4):
        for i in range(1, 4):
            score = p * i
            color = "#f7c9d0" if score >= 6 else "#f8e4b8" if score >= 3 else "#d5ecde"
            x, y = 140+(i-1)*285, 95+(3-p)*185
            d.rounded_rectangle((x,y,x+275,y+175), radius=14, fill=color)
            ids = [t["id"] for t in MODEL["threats"] if t["p"] == p and t["i"] == i]
            label(d, (x+137,y+35), f"{score} ұпай", 25, bold=True)
            for j, id_ in enumerate(ids):
                label(d, (x+137,y+76+j*24), id_, 20)
            label(d, (100,y+88), f"Ықт. {p}", 22)
    for i in range(1,4): label(d, (140+(i-1)*285+137, 675), f"Әсер {i}", 22)
    path = OUT / "lab3_risk_matrix.png"
    image.save(path)
    return path


def main():
    dfd, matrix = draw_dfd(), draw_matrix()
    r = Report(3, "Қауіптер мен ықтимал бұзушыны модельдеу")
    r.title_page(extra_lines=["(зерттеу нысаны: оқу ұйымы)"])
    r.h1("1 Зертханалық жұмыстың атауы мен мақсаты")
    r.p("Жұмыстың атауы: Қауіптер мен ықтимал бұзушыны модельдеу.")
    r.p("Мақсаты: қорғалатын жүйенің шекарасын анықтап, қауіп көздерін, осалдықтарды және шабуыл сценарийлерін байланыстыру арқылы негізделген қауіптер моделін әзірлеу.")
    r.p("Жұмыс тек оқу деректері мен сызбалар негізінде орындалды. Нақты жүйелерді рұқсатсыз сканерлеу, тіркелгілерді тексеру немесе баптауларды өзгерту қарастырылмайды.")

    r.h1("2 Таңдалған зерттеу нысанының қысқаша сипаттамасы")
    r.p(f"Қорғалатын актив — {ASSET['id']} «{ASSET['name']}». Иесі — {ASSET['owner']}; құпиялылығы {ASSET['c']}/3, тұтастығы {ASSET['i']}/3, қолжетімділігі {ASSET['a']}/3. №2 жұмыстағы жиынтық бағасы {ASSET['sum']}/9, санаты — жоғары.")
    r.p("Активке A04 оқу порталы (LMS) қызмет етеді. Портал A05 ДҚБЖ арқылы дерекке жүгінеді, ал ДҚБЖ A06 дерекқор серверінде орналасады. Қолданба және ДҚБЖ әрекеттері аудит журналына беріледі.")
    r.table(["Актив", "Атауы", "Иесі", "Міндеті"], [
        ("A01", ASSET["name"], ASSET["owner"], "Қорғалатын студент деректері"),
        ("A04", ASSETS["A04"]["name"], ASSETS["A04"]["owner"], "Пайдаланушы сұрауын қабылдау"),
        ("A05", ASSETS["A05"]["name"], ASSETS["A05"]["owner"], "ДҚ сұрауын орындау"),
        ("A06", ASSETS["A06"]["name"], ASSETS["A06"]["owner"], "Дерекқорды орналастыру")
    ], [0.6, 2.0, 1.25, 2.2], font_size=9)

    r.h1("3 Жүйенің контекстік немесе деректер ағыны сызбасы")
    r.p("Сызбада сыртқы субъектілер, браузер, DMZ аймағындағы веб-сервер, ішкі қолданба, ДҚБЖ, дерекқор және аудит журналы көрсетілген. Үзік аймақтар TB1–TB3 сенім шекараларын белгілейді.")
    r.image(dfd, width_in=6.2, caption="1-сурет. Оқу порталы мен студенттер дерекқорының деректер ағыны")
    r.table(["Ағын", "Дереккөз → мақсат", "Мазмұны", "Хаттама/порт", "Шекара"], [
        (f["id"], f"{next(n['name'] for n in MODEL['nodes'] if n['id']==f['from'])} → {next(n['name'] for n in MODEL['nodes'] if n['id']==f['to'])}", f["name"], f"{f['protocol']}/{f['port']}", ", ".join(f["boundaries"]) or "Ішкі")
        for f in MODEL["flows"]
    ], [0.45, 2.15, 1.35, 1.3, 0.8], font_size=8)
    r.table(["Шекара", "Аймақтар", "Тексеру мақсаты"], [
        (b["id"], b["name"], b["description"]) for b in MODEL["boundaries"]
    ], [0.7, 2.1, 3.25], font_size=9)

    r.h1("4 Бұзушылар профильдері")
    r.table(["Бұзушы", "Мақсаты", "Қолжетімділігі", "Білімі", "Ресурсы", "Мүмкіндігі"], [
        (a["name"], a["motive"], a["access"], a["knowledge"], a["resources"], a["capability"])
        for a in MODEL["attackers"]
    ], [0.9, 1.15, 1.0, 1.0, 0.95, 1.05], font_size=7.4)

    r.h1("5 Қауіптер тізілімі мен басым сценарийлердің негіздемесі")
    r.p("STRIDE тәсілі әр деректер ағыны мен әр сенім шекарасына қолданылды. Ықтималдық пен әсер 1–3 шкаласында бағаланды; ұпай олардың көбейтіндісіне тең.")
    properties = {"S": "Түпнұсқалық", "T": "Тұтастық", "R": "Есеп берушілік",
                  "I": "Құпиялылық", "D": "Қолжетімділік", "E": "Авторизация"}
    r.table(["Санат", "Мағынасы", "Қорғалатын қасиет"], [
        (code, name, properties[code]) for code, name in MODEL["stride"].items()
    ], [0.8, 2.85, 2.4], font_size=9)
    r.table(["ID", "Қауіп сценарийі", "Бұзушы", "Осалдық", "Ықт./әсер", "STRIDE", "Қорғаныс шарасы"], [
        (t["id"], t["name"], ATTACKERS[t["attacker"]], t["vulnerability"], f"{t['p']}/{t['i']}", t["stride"], t["measures"]["prevent"])
        for t in MODEL["threats"]
    ], [0.42, 1.15, 0.72, 1.28, 0.6, 0.45, 1.43], font_size=7.4)
    r.h2("Қауіп көзінен активке салдарға дейінгі тізбек")
    for t in MODEL["threats"]:
        r.p(f"{t['id']} · {ATTACKERS[t['attacker']]} → {t['vulnerability']} → {t['action']} → {t['impact']} ({t['flow']}, {t['boundary']}; {t['stride']}; {t['p']} × {t['i']} = {t['score']}).", after=4)
    r.image(matrix, width_in=5.7, caption="2-сурет. Ықтималдық пен әсер бойынша тәуекел матрицасы")
    r.h2("Басым бес сценарий")
    r.p("Сценарийлер ұпайы бойынша кему ретімен таңдалды. Ұпай тең болса, әсері жоғары сценарий алға қойылды; қалған тең жағдайда ID реті қолданылды.")
    for pos, id_ in enumerate(MODEL["topFive"], 1):
        t = THREATS[id_]
        r.h2(f"{pos}. {id_} — {t['name']} ({t['score']} ұпай)")
        r.p(f"Негіздеме: {ATTACKERS[t['attacker']]} → {t['vulnerability']} → {t['action']} → {t['impact']}. Ықтималдық {t['p']}/3, әсер {t['i']}/3; {t['flow']} және {t['boundary']} аймақтарымен байланысты.")
        r.p(f"Алдын алу: {t['measures']['prevent']}. Анықтау: {t['measures']['detect']}. Қалпына келтіру: {t['measures']['recover']}.")

    r.h1("6 Бақылау сұрақтарына жауаптар")
    for q in MODEL["qa"]:
        r.qa(f"{q['n']}. {q['question']}", q["answer"])

    r.h1("7 Орындалған жұмыс бойынша қорытынды және ұсынымдар")
    r.p("Студенттер дерекқорының сегіз ағыны мен үш сенім шекарасы бойынша 12 қауіп анықталды. Басым тәуекелдер тіркелгіні иелену, сұрауды теріс пайдалану, артық ДҚ құқығы, аудит ізінің жоғалуы және мердігердің дерек көшіруі. MFA, ең аз құқық, параметрленген сұраулар, тәуелсіз журнал және тексерілген резервтік көшірме бірінші кезекте енгізілуі тиіс. Модель жүйе өзгерген сайын қайта қаралады.")
    r.references([
        "NIST SP 800-154 (алғашқы жоба). Деректерге негізделген жүйелік қауіптерді модельдеу нұсқаулығы. https://csrc.nist.gov/pubs/sp/800/154/ipd",
        "ISO/IEC 27005:2022. Ақпараттық қауіпсіздік тәуекелдерін басқару жөніндегі нұсқаулық. https://www.iso.org/standard/80585.html",
        "ISO/IEC 27001:2022. Ақпараттық қауіпсіздікті басқару жүйесіне қойылатын талаптар.",
        "ISO/IEC 27002:2022. Ақпараттық қауіпсіздік бақылау шаралары."
    ])
    r.save()


if __name__ == "__main__":
    main()
