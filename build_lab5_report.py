# -*- coding: utf-8 -*-
"""№5 зертханалық жұмыс есебін ортақ желі деректерінен құрастыру."""
import json
import sys
from html.parser import HTMLParser
from pathlib import Path

import networkx as nx
from PIL import Image, ImageDraw, ImageFont

from report_lib import Report


ROOT = Path(__file__).resolve().parent
ASSETS = {a['id']: a for a in json.loads((ROOT / 'labs/data.json').read_text(encoding='utf-8'))['ASSETS']}
DATA = json.loads((ROOT / 'labs/lab5-data.json').read_text(encoding='utf-8'))
OUT = ROOT / 'report_assets'
OUT.mkdir(exist_ok=True)


class Questions(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_qa = self.in_article = False
        self.field = None
        self.pairs = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'div' and a.get('id') == 'lab5-qa':
            self.in_qa = True
        elif self.in_qa and tag == 'article':
            self.in_article = True
            self.pairs.append(['', ''])
        elif self.in_article and tag in ('h3', 'p'):
            self.field = 0 if tag == 'h3' else 1

    def handle_endtag(self, tag):
        if tag in ('h3', 'p'):
            self.field = None
        elif tag == 'article':
            self.in_article = False
        elif tag == 'div' and self.in_qa and not self.in_article and len(self.pairs) == 7:
            self.in_qa = False

    def handle_data(self, data):
        if self.in_article and self.field is not None:
            self.pairs[-1][self.field] += data


qa_parser = Questions()
qa_parser.feed((ROOT / 'lab5.html').read_text(encoding='utf-8'))
assert len(qa_parser.pairs) == 7


def font(size=24, bold=False):
    face = 'arialbd.ttf' if bold else 'arial.ttf'
    return ImageFont.truetype(str(Path('C:/Windows/Fonts') / face), size)


def draw_box(draw, xy, title, subtitle='', fill='#e9f2ff'):
    x, y, w, h = xy
    draw.rounded_rectangle((x, y, x + w, y + h), radius=18, fill=fill, outline='#4975ad', width=3)
    draw.text((x + w / 2, y + 17), title, anchor='ma', font=font(23, True), fill='#17365d')
    if subtitle:
        draw.text((x + w / 2, y + 54), subtitle, anchor='ma', font=font(18), fill='#36516e')


def initial_diagram(path):
    image = Image.new('RGB', (1500, 900), '#ffffff')
    d = ImageDraw.Draw(image)
    graph = nx.Graph()
    graph.add_node('Коммутатор')
    for i in range(DATA['INITIAL']['workstations']):
        graph.add_edge('Коммутатор', f'Ж{i + 1}')
    servers = ['Веб-сервер', 'Қолданба сервері', ASSETS['A06']['name'], 'Файлдық сервер', 'Әкімші жұмыс орны']
    for name in servers:
        graph.add_edge('Коммутатор', name)
    assert graph.number_of_edges() == 35
    draw_box(d, (600, 390, 300, 95), 'Бір коммутатор', 'Бір ішкі сегмент', '#dce9ff')
    for i in range(30):
        x = 94 + (i % 10) * 144
        y = 75 + (i // 10) * 96
        d.line((750, 390, x + 46, y + 26), fill='#aac1de', width=2)
        d.rounded_rectangle((x, y, x + 92, y + 50), radius=8, fill='#e9f2ff', outline='#7596bd', width=2)
        d.text((x + 46, y + 12), str(i + 1), anchor='ma', font=font(18), fill='#17365d')
    d.text((750, 37), '30 жұмыс станциясы', anchor='ma', font=font(28, True), fill='#17365d')
    for i, name in enumerate(servers):
        x = 45 + i * 296
        d.line((750, 485, x + 132, 650), fill='#aac1de', width=3)
        draw_box(d, (x, 650, 264, 105), name, fill='#f3f7fc')
    image.save(path)


def proposed_diagram(path):
    image = Image.new('RGB', (1500, 950), '#ffffff')
    d = ImageDraw.Draw(image)
    zone_pos = [(50, 85), (570, 85), (1090, 85), (50, 605), (570, 605), (1090, 605)]
    graph = nx.Graph()
    graph.add_nodes_from(z['id'] for z in DATA['ZONES'])
    graph.add_edges_from([('internet', 'dmz'), ('dmz', 'users'), ('dmz', 'servers'), ('users', 'servers'), ('servers', 'management'), ('servers', 'backup')])
    centers = {z['id']: (zone_pos[i][0] + 180, zone_pos[i][1] + 80) for i, z in enumerate(DATA['ZONES'])}
    for a, b in graph.edges():
        d.line((*centers[a], *centers[b]), fill='#7a9ed0', width=7)
    for i, z in enumerate(DATA['ZONES']):
        x, y = zone_pos[i]
        title = z['name']
        draw_box(d, (x, y, 360, 160), title, 'Сенім деңгейі ' + str(z['trust']), '#e5efff' if i > 0 else '#f0f3f7')
    draw_box(d, (505, 330, 490, 140), 'Межелік экран · WAF · IDS/IPS', 'Әр аймақаралық ағын тексеріледі', '#d5e5ff')
    d.text((750, 35), 'Негізгі және резервтік арна · VPN және MFA', anchor='ma', font=font(29, True), fill='#17365d')
    d.text((750, 870), 'Журнал жинау сервері · NTP уақыт көзі · резервтік көшірме', anchor='ma', font=font(25), fill='#17365d')
    image.save(path)


before = OUT / 'lab5_before.png'
after = OUT / 'lab5_after.png'
initial_diagram(before)
proposed_diagram(after)

# Әдістемелік нұсқаулықтағы бақылау сұрақтары (сөзбе-сөз)
METHOD_Q = [
    'Желілік сегменттеу қандай тәуекелдерді азайтады?',
    'DMZ аймағының мақсаты қандай?',
    '«Әдепкі бойынша тыйым салу» қағидаты қалай іске асырылады?',
    'IDS пен IPS функцияларының айырмашылығы қандай?',
    'Әкімшілік басқару трафигін неге бөлек сегментке шығару керек?',
    'Zero Trust архитектурасында желілік орналасу неге жеткіліксіз?',
    'Межелік экран ережелерін қайта қарау және жою процесі қалай ұйымдастырылады?',
]
ZONE_NAME = {z['id']: z['name'] for z in DATA['ZONES']}

# Шығыс жолы: аргумент берілсе — сол файлға (жеке №5 жоба папкасы үшін)
report = Report(5, 'Қорғалған желілік архитектураны жобалау', out_name=sys.argv[1] if len(sys.argv) > 1 else None)
report.title_page(extra_lines=["(зерттеу нысаны: оқу ұйымы)"])
report.h1('1 Зертханалық жұмыстың атауы мен мақсаты')
report.p('Жұмыстың атауы: Қорғалған желілік архитектураны жобалау.')
report.p('Жұмыстың мақсаты: желіні қауіпсіздік аймақтарына бөлу, сенім шекараларын белгілеу және аймақаралық трафикті ең аз қажеттілік қағидатымен басқару арқылы қорғалған архитектура әзірлеу.')
report.p('Қысқаша теориялық мәлімет: желілік сегменттеу бұзушының жүйе ішінде көлденең жылжуын шектейді және әртүрлі сенім деңгейіндегі ресурстарды ажыратады. Типтік аймақтарға Интернет, DMZ, пайдаланушылар желісі, серверлер аймағы, әкімшілік басқару аймағы, резервтік көшіру аймағы және өндірістік/OT сегменті жатады. Әр аймақаралық байланыс «әдепкі бойынша тыйым салу» қағидатымен негізделеді. Zero Trust тұжырымдамасында желі ішінде орналасу автоматты сенім бермейді; әр сұрау субъект, құрылғы және контекст бойынша тексеріледі.')
report.p('Жабдықтар мен бағдарламалық құралдар: дербес компьютер, желілік диаграмма құралы, оқытушы ұсынған бастапқы желі сызбасы.')
report.p('Орындау кезіндегі шектеулер: жұмыс тек оқу деректері мен сызба негізінде орындалды. Нақты ұйымдардың жүйелерін рұқсатсыз сканерлеу, есептік жазбаларды тексеру немесе конфигурациясын өзгерту жүргізілген жоқ.')

report.h1('2 Таңдалған зерттеу нысанының қысқаша сипаттамасы')
report.p('Зерттеу нысаны — «Оқу ұйымы». Бұл жоба алдыңғы зертханалардағы ортақ активтерді пайдаланады: ' + ', '.join(ASSETS[k]['name'] for k in ['A04', 'A05', 'A06', 'A07', 'A08', 'A09', 'A11', 'A12']) + '.')
report.p(DATA['INITIAL']['description'] + ' Желіде сенім шекарасы жоқ, сондықтан бір құрылғыдағы оқиға басқа активтерге таралуы мүмкін.')

report.p('Практикалық тапсырманың сегіз талабы есептің мына бөлімдерінде орындалды:')
report.table(['№', 'Тапсырма талабы', 'Орындалуы'], [
    ['1', 'Кемінде 30 жұмыс станциясы, веб-сервер, қолданба сервері, дерекқор, файлдық сервер және әкімшілік жұмыс орны бар бастапқы инфрақұрылым', '2 және 3-бөлім, 1-сурет'],
    ['2', 'Активтерді кемінде бес қауіпсіздік аймағына бөліп, сенім деңгейін көрсету', '6 аймақ, 4-бөлім (аймақтар кестесі)'],
    ['3', 'Маршрутизатор, L3-коммутатор, межелік экран, WAF/reverse proxy, VPN шлюзі, IDS/IPS және журнал серверінің орны', '3-бөлім, құрылғылар кестесі'],
    ['4', 'Әр аймақаралық ағынға хаттама мен порт, негізделмеген трафикке тыйым', '5-бөлім, 23 ереже'],
    ['5', 'Әкімшілік қолжетімділік: жеке басқару сегменті, VPN және MFA', '4-бөлім, ереже 10–11'],
    ['6', 'Қашықтағы қызметкер мен мердігерге бөлек сценарий', '4-бөлім, ереже 12–14'],
    ['7', 'Негізгі және резервтік арна, журналдау нүктелері, уақытты синхрондау көзі', '5-бөлім, арна мен журнал кестесі'],
    ['8', 'Үш шабуыл: веб-серверді бұзу, зиянды БҚ, әкімші тіркелгісін иелену', '6-бөлім'],
], [0.4, 4.3, 2.2], 9.5)

report.h1('3 Бастапқы және жобаланған желі сызбалары')
report.image(before, 6.2, '1-сурет. Бастапқы бір сегментті желі')
report.p('Бастапқы сызбада 30 жұмыс станциясы және бес арнайы торап бір коммутаторға қосылған. Оқу порталы, ДҚБЖ және әкімшілік орынға арналған бөлек қорғаныс шекарасы жоқ.')
report.image(after, 6.2, '2-сурет. Алты қауіпсіздік аймағына бөлінген желі')
report.p('Жобада негізгі және резервтік сыртқы арна маршрутизаторға келіп, межелік экран арқылы өтеді. WAF, VPN және IDS/IPS DMZ шекарасында; L3-коммутатор пайдаланушылар сегментінде; журнал мен NTP көзі басқару аймағында орналасқан.')
report.p('Қорғаныс құрылғыларының орналасуы:')
report.table(['Құрылғы', 'Аймақ', 'Қызметі'],
             [[d['name'], ZONE_NAME.get(d['zone'], d['zone']), d['role']] for d in DATA['DEVICES']],
             [2.2, 1.9, 2.8], 9.5)

report.h1('4 Қауіпсіздік аймақтарының сипаттамасы')
report.p('Оқу ұйымында өндірістік/OT жүйелері жоқ, сондықтан бұл типтік сегмент жобаға енгізілмеді. Активтер алты қауіпсіздік аймағына бөлінді (талап — кемінде бесеу). Сенім деңгейі 0-ден (Интернет) 4-ке (ең қорғалған аймақ) дейін көрсетілген.')
report.table(['Аймақ', 'Сенім', 'Құрам', 'Бақылау'],
             [[z['name'], str(z['trust']) + ' / 4', ', '.join(z['members']), z['controls']] for z in DATA['ZONES']],
             [1.35, 0.65, 2.85, 2.05], 9.1)
report.p('Әкімші VPN және MFA тексеруінен кейін ғана жеке басқару сегментіндегі аралық торапқа кіреді. Қашықтағы қызметкер порталмен ғана жұмыс істейді. Мердігердің уақытша рұқсаты аралық тораппен шектеледі.')
for path in DATA['ACCESS_PATHS']:
    report.bullet(path['name'] + ': ' + path['path'] + '. ' + path['scope'])

report.h1('5 Аймақаралық трафик матрицасы')
report.p('Әр ереже дереккөзді, мақсатты, хаттама мен портты (Қызмет), бағытты (дереккөзден мақсатқа қарай), бизнес-негіздемені, журналдау талабын және ереже иесін қамтиды. Ережелер жоғарыдан төмен қарай қолданылады; бірінші сәйкес ереже шешім қабылдайды. Негізделмеген барлық трафик соңғы жалпы тыйым ережесімен (№23) бұғатталады.')
names = {x['id']: x['name'] for x in DATA['ZONES'] + DATA['HOSTS'] + DATA['SOURCES']}
names['*'] = 'Барлығы'
report.table(['№', 'Дереккөз', 'Мақсат', 'Қызмет', 'Әрекет', 'Журнал', 'Негіздеме', 'Иесі'],
             [[str(r['id']), names.get(r['src'], r['src']), names.get(r['dst'], r['dst']),
               'Барлығы' if r['proto'] == '*' else r['proto'] + '/' + str(r['port']),
               'Рұқсат' if r['action'] == 'allow' else 'Бұғаттау',
               'Толық' if r['log'] == 'full' else 'Жоқ', r['justification'], r['owner']] for r in DATA['RULES']],
             [0.3, 0.95, 0.95, 0.7, 0.68, 0.5, 2.0, 0.82], 7.8)
report.p('WAF пен VPN, межелік экран, L3-коммутатор және сервер оқиғалары орталық журналға жиналады. Уақыт белгілерін NTP көзі сәйкестендіреді. Негізгі байланыс үзілгенде резервтік арна қолданылады.')
report.table(['Элемент', 'Жобалық шешім'], [
    ['Негізгі байланыс арнасы', 'Бірінші провайдердің арнасы шекаралық маршрутизаторға қосылады, одан кейін межелік экран арқылы өтеді.'],
    ['Резервтік байланыс арнасы', 'Екінші провайдердің арнасы сол маршрутизаторға қосылады; негізгі арна үзілгенде трафик автоматты түрде ауысады.'],
    ['Журналдау нүктелері', 'Межелік экран, WAF, VPN шлюзі, IDS/IPS, L3-коммутатор, серверлер және аралық торап; оқиғалар журнал жинау серверіне TCP/6514 арқылы жіберіледі (ереже 17–18).'],
    ['Уақытты синхрондау көзі', 'Басқару аймағындағы NTP көзі; пайдаланушылар, серверлер және DMZ UDP/123 арқылы синхрондалады (ереже 19–21).'],
], [2.0, 4.9], 9.5)

report.h1('6 Шабуыл сценарийлері бойынша қорғаныс талдауы')
report.table(['Шабуыл', 'Жол', 'Тоқтататын шекара', 'Қалған тәуекел', 'Анықтау'],
             [[a['name'], a['path'], a['boundary'], a['residual'], a['detection']] for a in DATA['ATTACKS']],
             [1.0, 1.25, 1.5, 1.6, 1.55], 9.0)
report.p('Веб-сервер бұзылса, ДҚ серверіне тікелей өту бұғатталады, бірақ рұқсат етілген қолданба арнасы қосымша бақылауды қажет етеді. Жұмыс станциясындағы зиянды бағдарлама ДҚ-ға тікелей жете алмайды, алайда файл қызметі арқылы таралу қаупі сақталады. Ұрланған әкімші құпиясөзі VPN және MFA тексеруінен өтпесе, басқару сегментіне жол ашылмайды.')

report.h1('7 Бақылау сұрақтарына жауаптар')
for i, ((question, answer), q) in enumerate(zip(qa_parser.pairs, METHOD_Q), 1):
    report.qa(str(i) + '. ' + q, answer.strip())

report.h1('8 Орындалған жұмыс бойынша қорытынды және ұсынымдар')
report.p('Оқу ұйымының бастапқы бір сегментті желісі алты сенім аймағына бөлінді. 23 ереже қажетті хаттама мен порттарды ғана өткізеді және негізделмеген ағынды тоқтатады. Әкімшілік басқару бөлек сегмент, VPN, MFA және журналданатын аралық торап арқылы орындалады.')
report.p('Ереже иелері қолданылмайтын рұқсаттарды тоқсан сайын қайта қарап, өзгеріс рәсімімен жоюы керек. Негізгі және резервтік арнаға ауысуды, журналдардың толықтығын, NTP уақытын және резервтік көшірмеден қалпына келтіруді жүйелі сынау ұсынылады.')
report.h1('Пайдаланылған дереккөздер')
references = [
    'ISO/IEC 27033-1:2015. Network security — Overview and concepts. https://www.iso.org/standard/63461.html',
    'NIST SP 800-207. Zero Trust Architecture. https://csrc.nist.gov/pubs/sp/800/207/final',
    'ISO/IEC 27000. Ақпараттық қауіпсіздікті басқару: шолу және терминология.',
    'ISO/IEC 27001. Ақпараттық қауіпсіздікті басқару жүйесіне қойылатын талаптар.',
    'ISO/IEC 27002. Ақпараттық қауіпсіздікті бақылау шаралары.',
    '№5 зертханалық жұмыстың әдістемелік нұсқаулығы. Ақпаратты қорғау жүйелерін жобалау.'
]
for index, reference in enumerate(references, 1):
    report.p(str(index) + '. ' + reference, after=4, first=0, size=11, line=1.15)
report.save()
