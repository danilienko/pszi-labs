# -*- coding: utf-8 -*-
"""№6 зертханалық жұмыстың деректерге сүйенген есебін құрастыру."""
import json
import re
from html import unescape
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

from report_lib import Report


ROOT = Path(__file__).resolve().parent
ASSETS = {a["id"]: a for a in json.loads((ROOT / "labs/data.json").read_text(encoding="utf-8"))["ASSETS"]}
DATA = json.loads((ROOT / "labs/lab6-data.json").read_text(encoding="utf-8"))
OUT_DIR = ROOT / "report_assets"
OUT_DIR.mkdir(exist_ok=True)


def draw_scheme():
    path = OUT_DIR / "lab6_321.png"
    image = Image.new("RGB", (1600, 490), "#ffffff")
    d = ImageDraw.Draw(image)
    font_path = Path("C:/Windows/Fonts/arial.ttf")
    bold_path = Path("C:/Windows/Fonts/arialbd.ttf")
    f = ImageFont.truetype(str(font_path), 27)
    fb = ImageFont.truetype(str(bold_path), 39)
    small = ImageFont.truetype(str(font_path), 23)
    blocks = [
        (45, "1", "Негізгі дерек", "Жұмыс ортасы", "#174366"),
        (555, "2", "A07 көшірмесі", "Бөлек диск", "#996015"),
        (1065, "3", "Өзгермейтін бұлт", "Бөлек құқық пен кілт", "#176855"),
    ]
    for x, number, title, sub, color in blocks:
        d.rounded_rectangle((x, 85, x + 445, 315), radius=28, fill=color)
        d.text((x + 24, 112), number, font=fb, fill="white")
        d.text((x + 24, 178), title, font=f, fill="white")
        d.text((x + 24, 232), sub, font=small, fill="white")
    for x in (500, 1010):
        d.line((x, 198, x + 43, 198), fill="#56646d", width=7)
        d.polygon([(x + 43, 198), (x + 26, 185), (x + 26, 211)], fill="#56646d")
    d.text((70, 365), "3 дана", font=fb, fill="#17365d")
    d.text((590, 365), "2 түрлі орта", font=fb, fill="#17365d")
    d.text((1100, 365), "1 оқшау дана", font=fb, fill="#17365d")
    image.save(path)
    return path


def questions_from_page():
    source = (ROOT / "lab6.html").read_text(encoding="utf-8")
    section = source.split('<div class="qa-list">', 1)[1].split('</div></section>', 1)[0]
    pairs = re.findall(r'<article><span>\d+</span><div><h3>(.*?)</h3><p>(.*?)</p></div></article>', section, re.S)
    if len(pairs) != 7:
        raise ValueError("Бақылау сұрақтарының саны жеті болуы тиіс")
    return [(unescape(re.sub(r'<[^>]*>', '', q)), unescape(re.sub(r'<[^>]*>', '', a))) for q, a in pairs]


def h(value):
    return f"{value} сағ."


r = Report(6, "АКТ үздіксіздігін және апаттан кейін қалпына келтіруді жобалау")
r.title_page(extra_lines=["(зерттеу нысаны: оқу ұйымы)"])

r.h1("1 Зертханалық жұмыстың атауы мен мақсаты")
r.p("Жұмыстың атауы: АКТ үздіксіздігін және апаттан кейін қалпына келтіруді жобалау.")
r.p("Мақсаты: Оқу ұйымының маңызды қызметтері үзілгендегі салдарды бағалау, RTO және RPO мақсаттарын негіздеу, резервтік көшіру мен қалпына келтіру тәртібін әзірлеу.")

r.h1("2 Таңдалған зерттеу нысанының қысқаша сипаттамасы")
r.p("Зерттеу нысаны — Оқу ұйымы. Талдау №2 жұмыстың 12 активінен алынды; негізгі қызметтерге портал, студенттерді тіркеу және бухгалтерия жатады. Жүйелердің ортақ тәуелділігі — A08 желі, A06 сервер және A05 ДҚБЖ. A07 резервтік көшіру сервері қалпына келтіру үшін қолданылады.")
process_rows = []
for p in DATA["PROCESSES"]:
    process_rows.append((p["name"], ", ".join(x + " " + ASSETS[x]["name"] for x in p["systems"]), p["extra"]))
r.table(["Процесс", "Қолдайтын жүйелер", "Қосымша тәуелділік"], process_rows, [1.7, 3.65, 1.45], 9.5, False)

r.h1("3 Бизнеске әсерді талдау (BIA) кестесі")
r.p("Әсер 0–3 шкаласымен бағаланды: 0 — жоқ, 1 — төмен, 2 — елеулі, 3 — ауыр. Ақшалай сомалар оқу мысалы, нақты қаржылық болжам емес. Төрт ұзақтықтың әрқайсысы үш процесс үшін көрсетілген.")
impact_rows = []
for p in DATA["PROCESSES"]:
    for duration in (2, 8, 24, 72):
        x = DATA["IMPACT"][p["id"]][str(duration)]
        impact_rows.append((p["name"], h(duration), x["operational"], x["financial"], x["legal"], x["reputational"], f'{x["cost"]} мың ₸', x["consequence"]))
r.table(["Процесс", "Үзіліс", "Опер.", "Қаржы", "Құқық", "Бедел", "Шығын, мысал", "Салдар"], impact_rows, [1.13, 0.58, 0.48, 0.48, 0.48, 0.48, 0.78, 2.32], 8.3, False)
r.p("BIA нәтижесінде ең қысқа MTPD желіге берілді: A08 үзілсе барлық үш қызмет бір мезгілде тоқтайды. ДҚБЖ мен сервер портал және журнал үшін алдын ала қалпына келтіріледі.")
bia_rows = []
for b in DATA["BIA"]:
    bia_rows.append((b["id"] + " " + b["name"], b["consequence"], h(b["mtpdH"]), h(b["rtoH"]), h(b["rpoH"]), ", ".join(b["dependencies"]), b["strategy"]))
r.table(["Процесс/жүйе", "Салдар", "MTPD", "RTO", "RPO", "Тәуелділік", "Стратегия"], bia_rows, [1.17, 1.29, 0.52, 0.42, 0.42, 1.13, 1.84], 8.6, False)

r.h1("4 RTO/RPO негіздемесі және резервтік көшіру сызбасы")
r.p("Барлық жүйеде RTO MTPD-дан қысқа. Жоспарланған қалпына келтіру сынағында нақты уақыт RTO-дан аспауы керек. Деректерге арналған көшіру аралығы тиісті RPO-дан аспайды: A01, A02 және A05 — 1 сағат, A03, A04 және A12 — 4 сағат, A08 баптамасы — 24 сағат. Электр мен желі үзілісінде деректер өзгермесе, RPO нәтижесі нөл болады.")
r.p("A04 порталының мақсаты — RTO 8 сағат, RPO 4 сағат, MTPD 24 сағат. Оның A05, A06, A08 және DNS тәуелділіктері бірінші қалпына келтіріледі. A05 үшін қатаңырақ RPO 1 сағат таңдалған, себебі портал мен журнал осы ортақ деректерге сүйенеді.")
r.image(draw_scheme(), width_in=6.3, caption="1-сурет. Оқу ұйымының 3–2–1 резервтік көшіру сызбасы")
r.p("Үш данаға негізгі дерек, A07 жергілікті көшірмесі және сыртқы оқшау көшірме кіреді. Екі түрлі сақтау ортасы — сервер дискісі мен өзгермейтін бұлттық нысан қоймасы. Оқшау дананың тіркелгісі мен шифрлау кілті негізгі ортадан бөлінген.")
backup_rows = [(b["id"] + " " + b["name"], b["frequency"], b["retention"], b["type"]) for b in DATA["BACKUP"]]
r.table(["Деректер", "Жиілік", "Сақтау мерзімі", "Көшірме түрі"], backup_rows, [1.5, 1.15, 1.05, 3.1], 9.3, False)
backup_controls = [(b["id"], b["location"], b["encryption"], b["owner"]) for b in DATA["BACKUP"]]
r.table(["Дерек", "Орналасуы", "Шифрлау", "Жауапты"], backup_controls, [0.6, 3.1, 1.55, 1.55], 9.3, False)

r.h1("5 Кемінде бес үзілу сценарийіне арналған әрекет жоспары")
for i, s in enumerate(DATA["SCENARIOS"], 1):
    r.h2(f'{i}. {s["name"]}')
    r.p(f'Іске қосу: {s["trigger"]}. Анықтау: {s["detection"]}. Мақсатты RTO: {h(s["expectedRtoH"])}. Нәтижелік RPO: {h(s["rpoH"])}.')
    rows = [(j, x["action"], x["role"], x["dependency"], x["check"]) for j, x in enumerate(s["steps"], 1)]
    r.table(["№", "Қалпына келтіру қадамы", "Жауапты рөл", "Тәуелділік", "Тексеру критерийі"], rows, [0.32, 2.08, 1.05, 1.22, 2.13], 9.1)
r.h2("Қалпына келтіру жоспарының міндетті бөлімдері")
for i, section in enumerate(DATA["PLAN_SECTIONS"], 1):
    r.p(f'{i}. {section["title"]}. {section["text"]}', first=0)

r.h1("6 Оқу-жаттығу хаттамасы мен қабылдау критерийлері")
exercise = DATA["EXERCISE"]
r.p(exercise["scenario"])
r.table(["Минут", "Жаттығу хабары"], [(x["minute"], x["text"]) for x in exercise["injects"]], [0.8, 6.0], 10, False)
r.table(["Өлшем", "Мақсат, минут", "Қабылдау критерийі"], [(x["name"], x["targetMin"], x["criterion"]) for x in exercise["metrics"]], [1.65, 1.05, 4.1], 9.6, False)
r.p("Хаттамаға нақты анықтау, шешім, оқшаулау және қалпына келу уақыттары, шешім қабылдаған тұлға, пайдаланылған көшірменің уақыты мен хэші жазылады. A05 қызметі 4 сағат ішінде қалпына келіп, жоғалған дерек 1 сағаттан аспаса және функционалдық, қауіпсіздік сынақтары өтсе, нәтиже қабылданады. Шектен асқан әр ауытқуға жауапты адам мен түзету мерзімі тағайындалады.")

r.h1("7 Бақылау сұрақтарына жауаптар")
for question, answer in questions_from_page():
    r.qa(question, answer)

r.h1("8 Орындалған жұмыс бойынша қорытынды және ұсынымдар")
r.p("Оқу ұйымының үш маңызды процесі мен сегіз жүйесі үшін BIA жасалды. Желі мен ДҚ қалпына келтіруде бірінші орында: оларға портал, тіркеу және төлемдер тәуелді. Көшірмелерді 3–2–1 қағидасымен оқшаулап, шифрлап, ай сайын қалпына келтіруді сынау ұсынылады. Жаттығу нәтижесіндегі нақты уақыттар RTO мен RPO мақсаттарын қайта қарауға негіз болады.")
r.bullet("Желі, сервер және ДҚБЖ тәуелділіктерін қалпына келтіру ретін тоқсан сайын тексеру.")
r.bullet("A07 және сыртқы оқшау көшірмені ай сайын сынақ ортаға ашып, хэш пен қызмет жұмысын растау.")
r.bullet("Байланыс тізімін тоқсан сайын, үстелдік жаттығуды жарты жылда бір рет жаңарту.")

references = [
    "ISO/IEC 27031:2025. АКТ даярлығы және бизнес үздіксіздігі. https://www.iso.org/standard/27031",
    "NIST SP 800-34 Rev. 1. Ақпараттық жүйелерге арналған үздіксіздік жоспары. https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final",
    "ISO/IEC 27000:2021. Ақпараттық қауіпсіздік менеджменті: шолу және терминология.",
    "ISO/IEC 27001:2022. Ақпараттық қауіпсіздікті басқару жүйесіне қойылатын талаптар.",
    "ISO/IEC 27002:2022. Ақпараттық қауіпсіздік бақылау шаралары."
]
r.h1("Пайдаланылған дереккөздер")
for i, reference in enumerate(references, 1):
    r.p(f"{i}. {reference}", after=4, first=0, size=11, line=1.15)
r.save()
