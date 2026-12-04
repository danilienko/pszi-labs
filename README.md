# Ақпаратты қорғау жүйелерін жобалау · Зертханалық жұмыстар

«Ақпаратты қорғау жүйелерін жобалау» пәні бойынша алты зертханалық жұмыс: интерактивті 3D сайт және Word есептері. Барлық жұмыс бір зерттеу нысанына — «Оқу ұйымына» арналған. Ортақ 12 ақпараттық актив `labs/data.js` ішінде сақталады, 3–6 жұмыстар соларды қайта пайдаланады.

**Сайт:** https://danilienko.github.io/pszi-labs/

| № | Тақырыбы | Бет | Есеп |
|---|---|---|---|
| 1 | Ақпараттық қауіпсіздік терминдері мен анықтамаларын талдау | [lab1.html](lab1.html) | [esep-1.docx](reports/esep-1.docx) |
| 2 | Ақпараттық активтерді түгендеу және жіктеу | [lab2.html](lab2.html) | [esep-2.docx](reports/esep-2.docx) |
| 3 | Қауіптер мен ықтимал бұзушыны модельдеу | [lab3.html](lab3.html) | [esep-3.docx](reports/esep-3.docx) |
| 4 | Сәйкестендіру және қолжетімділікті басқару жүйесін жобалау | [lab4.html](lab4.html) | [esep-4.docx](reports/esep-4.docx) |
| 5 | Қорғалған желілік архитектураны жобалау | [lab5.html](lab5.html) | [esep-5.docx](reports/esep-5.docx) |
| 6 | АКТ үздіксіздігін және апаттан кейін қалпына келтіруді жобалау | [lab6.html](lab6.html) | [esep-6.docx](reports/esep-6.docx) |

## Құрылымы

- `index.html`, `lab1.html` … `lab6.html`, `reports.html` — сайт беттері. Three.js 0.186.1 және anime.js 4.5 CDN-нен importmap арқылы жүктеледі, npm қажет емес.
- `labs/` — әр жұмыстың 3D сахнасы, интерфейсі және деректері.
- `build_labN_report.py`, `report_lib.py` — Word есептерін python-docx арқылы құрастырады.
- `report_assets/` — есептердегі сызбалар.
- `reports/` — дайын есептер.
- `make_netlify.py` — Netlify үшін таза `netlify-deploy/` қалтасын және CSP тақырыптары бар `_headers` файлын жасайды.
- `tools/check_lab.mjs` — беттердің біркелкілігін тексереді.
- `ai.js`, `ai.css` — әр беттегі «ИИ-көмекші» чат терезесі.
- `netlify/functions/ask.mjs` — чат сұрақтарын Claude Haiku 5.5-ке жіберетін Netlify функциясы.
- `netlify/lib/knowledge.mjs` — алты есептің мәтіні (көмекшінің білім базасы), `tools/build_ai_knowledge.py` жасайды.

## ИИ-көмекші

Әр беттің оң жақ төменгі бұрышында «Көмекші» батырмасы бар. Ол зертханалар бойынша сұрақтарға қазақша немесе орысша жауап береді және тиісті бетке сілтеме ұсынады. Жауаптар алты Word есептің мәтініне негізделеді.

Claude API кілті сайт кодында жоқ: оны тек Netlify сақтайды. Сайт Netlify-да `netlify.toml` бойынша жиналады, ал кілт **Site configuration → Environment variables** бөлімінде `CLAUDE_API_KEY` атымен беріледі. `ANTHROPIC_API_KEY` атауы әдейі қолданылмайды: оны Netlify AI Gateway өзі қояды және ақысын Netlify кредиттерінен алады, ал функция өз кілтімен тікелей `api.anthropic.com`-ға жүгінеді. GitHub Pages нұсқасы да сол Netlify функциясына сұрау жібереді. Функция тек рұқсат етілген сайттардан келген сұрауды қабылдайды, хабарлама ұзындығын және сұрау жиілігін шектейді.

Есептер өзгерсе, білім базасын жаңартыңыз:

```
python tools/build_ai_knowledge.py
```

## Іске қосу

Сайтты жергілікті ашу (ES-модульдер `file://` арқылы жұмыс істемейді, сондықтан сервер керек):

```
python -m http.server 8000
```

Содан кейін http://localhost:8000 ашыңыз.

Есептерді қайта құрастыру (Python 3, `python-docx`, `Pillow`, `networkx`):

```
pip install python-docx Pillow networkx
python build_lab1_report.py
python make_netlify.py
```
