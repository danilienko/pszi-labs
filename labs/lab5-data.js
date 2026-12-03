import { ASSETS, ORG } from './data.js';

const asset = id => ASSETS.find(a => a.id === id).name;
export const ORGANIZATION = ORG.name;
export const INITIAL = {
  workstations: 30,
  description: '30 жұмыс станциясы, веб-сервер, қолданба сервері, дерекқор сервері, файлдық сервер және әкімші жұмыс орны бір ішкі желіде орналасқан.',
  hosts: ['30 жұмыс станциясы', 'Веб-сервер', 'Қолданба сервері', asset('A06'), 'Файлдық сервер', 'Әкімші жұмыс орны']
};

export const ZONES = [
  { id: 'internet', name: 'Интернет', trust: 0, members: ['Сыртқы пайдаланушылар', 'Қашықтағы қызметкер', 'Мердігер', asset('A12')], controls: 'Шекаралық маршрутизатор, негізгі және резервтік арна' },
  { id: 'dmz', name: 'DMZ', trust: 1, members: [asset('A04') + ' веб-сервері', 'WAF және кері прокси', 'VPN шлюзі'], controls: 'Межелік экран, WAF, IDS/IPS' },
  { id: 'users', name: 'Пайдаланушылар желісі', trust: 2, members: ['30 жұмыс станциясы', asset('A09'), asset('A10')], controls: 'L3-коммутатор, құрылғыны қорғау' },
  { id: 'servers', name: 'Серверлер аймағы', trust: 3, members: ['Қолданба сервері', asset('A05'), asset('A06'), 'Файлдық сервер'], controls: 'Ішкі межелік экран, қызметке нақты рұқсат' },
  { id: 'management', name: 'Әкімшілік басқару аймағы', trust: 4, members: [asset('A11'), 'Әкімші жұмыс орны', 'Басқару аралық торабы', 'Журнал жинау сервері', 'NTP уақыт көзі'], controls: 'VPN, MFA, бөлек басқару сегменті' },
  { id: 'backup', name: 'Резервтік көшіру аймағы', trust: 4, members: [asset('A07')], controls: 'Оқшауланған көшіру арнасы, шифрлау' }
];

export const DEVICES = [
  { id: 'router', name: 'Маршрутизатор', zone: 'internet', role: 'Екі байланыс арнасын қабылдайды' },
  { id: 'l3', name: 'L3-коммутатор', zone: 'users', role: 'Ішкі сегменттерді бөледі' },
  { id: 'firewall', name: 'Межелік экран', zone: 'dmz', role: 'Аймақаралық ережелерді орындайды' },
  { id: 'waf', name: 'WAF және кері прокси', zone: 'dmz', role: 'Веб-сұрауды сүзеді' },
  { id: 'vpn', name: 'VPN шлюзі', zone: 'dmz', role: 'Қашықтағы тұлғаны тексереді' },
  { id: 'ids', name: 'IDS/IPS', zone: 'dmz', role: 'Шекарадағы шабуылды анықтап, бұғаттайды' },
  { id: 'log', name: 'Журнал жинау сервері', zone: 'management', role: 'Оқиға жазбаларын біріктіреді' },
  { id: 'ntp', name: 'NTP уақыт көзі', zone: 'management', role: 'Журнал уақытын сәйкестендіреді' },
  { id: 'jump', name: 'Басқару аралық торабы', zone: 'management', role: 'Шектеулі әкімшілік сессияны өткізеді' }
];

// Ережелер жоғарыдан төмен қарай тексеріледі. Соңғы ереже барлық қалған сұрауды тоқтатады.
export const RULES = [
  { id: 1, src: 'internet', dst: 'waf', proto: 'TCP', port: 443, action: 'allow', log: 'full', justification: 'Сыртқы оқу порталына шифрланған кіру', owner: 'ІТ-бөлім' },
  { id: 2, src: 'internet', dst: 'vpn', proto: 'UDP', port: 1194, action: 'allow', log: 'full', justification: 'Қашықтағы тұлғаның VPN қосылымы', owner: 'ІТ-бөлім' },
  { id: 3, src: 'waf', dst: 'web', proto: 'TCP', port: 443, action: 'allow', log: 'full', justification: 'Сүзілген сұрауды веб-серверге жеткізу', owner: 'ІТ-бөлім' },
  { id: 4, src: 'web', dst: 'app', proto: 'TCP', port: 8443, action: 'allow', log: 'full', justification: 'Порталдың қолданба қызметіне сұрауы', owner: 'ІТ-бөлім' },
  { id: 5, src: 'web', dst: 'db', proto: '*', port: '*', action: 'deny', log: 'full', justification: 'DMZ-ден дерекқорға тікелей жол жоқ', owner: 'Қауіпсіздік бөлімі' },
  { id: 6, src: 'app', dst: 'db', proto: 'TCP', port: 5432, action: 'allow', log: 'full', justification: 'Қолданбаның ДҚБЖ-ға қажетті сұрауы', owner: 'ІТ-бөлім' },
  { id: 7, src: 'users', dst: 'waf', proto: 'TCP', port: 443, action: 'allow', log: 'full', justification: 'Ішкі пайдаланушының оқу порталына кіруі', owner: 'ІТ-бөлім' },
  { id: 8, src: 'users', dst: 'files', proto: 'TCP', port: 445, action: 'allow', log: 'full', justification: 'Ішкі файлдық қызмет', owner: 'ІТ-бөлім' },
  { id: 9, src: 'users', dst: 'db', proto: '*', port: '*', action: 'deny', log: 'full', justification: 'Жұмыс станциясына дерекқорға тікелей жол қажет емес', owner: 'Қауіпсіздік бөлімі' },
  { id: 10, src: 'vpn-admin', dst: 'jump', proto: 'TCP', port: 443, action: 'allow', log: 'full', justification: 'MFA өткен әкімшінің басқару торабына кіруі', owner: 'Қауіпсіздік бөлімі' },
  { id: 11, src: 'admin-jump', dst: 'servers', proto: 'TCP', port: 22, action: 'allow', log: 'full', justification: 'Тек әкімші рөліне бекітілген басқару сессиясы', owner: 'ІТ-бөлім' },
  { id: 12, src: 'vpn-employee', dst: 'waf', proto: 'TCP', port: 443, action: 'allow', log: 'full', justification: 'MFA өткен қашықтағы қызметкердің порталы', owner: 'ІТ-бөлім' },
  { id: 13, src: 'vpn-contractor', dst: 'jump', proto: 'TCP', port: 443, action: 'allow', log: 'full', justification: 'Мердігерге бекітілген аралық торап', owner: 'ІТ-бөлім' },
  { id: 14, src: 'vpn-contractor', dst: 'servers', proto: '*', port: '*', action: 'deny', log: 'full', justification: 'Мердігер серверлерге тікелей кірмейді', owner: 'Қауіпсіздік бөлімі' },
  { id: 15, src: 'servers', dst: 'backup', proto: 'TCP', port: 443, action: 'allow', log: 'full', justification: 'Шифрланған резервтік көшірме', owner: 'ІТ-бөлім' },
  { id: 16, src: 'backup', dst: 'servers', proto: '*', port: '*', action: 'deny', log: 'full', justification: 'Көшірме аймағынан кері бастаманы тоқтату', owner: 'Қауіпсіздік бөлімі' },
  { id: 17, src: 'dmz', dst: 'log', proto: 'TCP', port: 6514, action: 'allow', log: 'full', justification: 'Шекара оқиғаларын орталыққа жіберу', owner: 'Қауіпсіздік бөлімі' },
  { id: 18, src: 'servers', dst: 'log', proto: 'TCP', port: 6514, action: 'allow', log: 'full', justification: 'Сервер журналдарын орталыққа жіберу', owner: 'Қауіпсіздік бөлімі' },
  { id: 19, src: 'users', dst: 'ntp', proto: 'UDP', port: 123, action: 'allow', log: 'none', justification: 'Бір уақыт көзімен синхрондау', owner: 'ІТ-бөлім' },
  { id: 20, src: 'servers', dst: 'ntp', proto: 'UDP', port: 123, action: 'allow', log: 'none', justification: 'Журнал уақытын біріздендіру', owner: 'ІТ-бөлім' },
  { id: 21, src: 'dmz', dst: 'ntp', proto: 'UDP', port: 123, action: 'allow', log: 'none', justification: 'DMZ құрылғыларының уақытын біріздендіру', owner: 'ІТ-бөлім' },
  { id: 22, src: 'users', dst: 'cloud', proto: 'TCP', port: 443, action: 'allow', log: 'full', justification: 'Бұлттық файлдық сақтауға шифрланған кіру', owner: 'ІТ-бөлім' },
  { id: 23, src: '*', dst: '*', proto: '*', port: '*', action: 'deny', log: 'full', justification: 'Әдепкі бойынша тыйым салу', owner: 'Қауіпсіздік бөлімі' }
];

export const HOSTS = [
  { id: 'waf', name: 'WAF және кері прокси', zone: 'dmz' }, { id: 'vpn', name: 'VPN шлюзі', zone: 'dmz' },
  { id: 'web', name: asset('A04') + ' веб-сервері', zone: 'dmz' }, { id: 'app', name: 'Қолданба сервері', zone: 'servers' },
  { id: 'db', name: asset('A06') + ' / ' + asset('A05'), zone: 'servers' }, { id: 'files', name: 'Файлдық сервер', zone: 'servers' },
  { id: 'jump', name: 'Басқару аралық торабы', zone: 'management' }, { id: 'log', name: 'Журнал жинау сервері', zone: 'management' },
  { id: 'ntp', name: 'NTP уақыт көзі', zone: 'management' }, { id: 'backup', name: asset('A07'), zone: 'backup' },
  { id: 'cloud', name: asset('A12'), zone: 'internet' }
];

export const SOURCES = [
  ...ZONES.map(z => ({ id: z.id, name: z.name })),
  { id: 'waf', name: 'WAF және кері прокси' }, { id: 'web', name: asset('A04') + ' веб-сервері' },
  { id: 'app', name: 'Қолданба сервері' }, { id: 'admin-jump', name: 'Әкімші сессиясы · аралық торап' },
  { id: 'vpn-admin', name: 'MFA өткен әкімші' }, { id: 'vpn-employee', name: 'MFA өткен қызметкер' },
  { id: 'vpn-contractor', name: 'Мердігер' }
];

export const SERVICES = [
  { id: 'https', name: 'HTTPS · TCP/443', proto: 'TCP', port: 443 },
  { id: 'app', name: 'Қолданба · TCP/8443', proto: 'TCP', port: 8443 },
  { id: 'db', name: 'ДҚБЖ · TCP/5432', proto: 'TCP', port: 5432 },
  { id: 'files', name: 'Файл · TCP/445', proto: 'TCP', port: 445 },
  { id: 'ssh', name: 'Басқару · TCP/22', proto: 'TCP', port: 22 },
  { id: 'vpn', name: 'VPN · UDP/1194', proto: 'UDP', port: 1194 },
  { id: 'logs', name: 'Журнал · TCP/6514', proto: 'TCP', port: 6514 },
  { id: 'ntp', name: 'Уақыт · UDP/123', proto: 'UDP', port: 123 }
];

export const ACCESS_PATHS = [
  { id: 'admin', name: 'Әкімші', path: 'Сыртқы орын → VPN → MFA → басқару аралық торабы → сервер', scope: 'Тек бекітілген әкімшілік порттар; барлық сессия журналданады.' },
  { id: 'employee', name: 'Қашықтағы қызметкер', path: 'Сыртқы орын → VPN → MFA → WAF → оқу порталы', scope: 'Порталға HTTPS арқылы ғана кіреді; серверді басқармайды.' },
  { id: 'contractor', name: 'Мердігер', path: 'Сыртқы орын → VPN → MFA → басқару аралық торабы', scope: 'Уақытпен шектелген бөлек рөл; серверлерге өтуге рұқсат жоқ.' }
];

export const ATTACKS = [
  { id: 1, name: 'Веб-серверді бұзу', path: 'Интернет → WAF → DMZ веб-сервері → дерекқорға әрекет', boundary: 'DMZ → дерекқор: №5 ереже бұғаттайды', residual: 'Рұқсат етілген қолданба арнасын теріс пайдалану қаупі қалады.', detection: 'WAF, IDS/IPS және DMZ журналы' },
  { id: 2, name: 'Жұмыс станциясындағы зиянды БҚ', path: 'Жұмыс станциясы → пайдаланушылар желісі → ДҚ сервері', boundary: 'Пайдаланушылар → дерекқор: №9 ереже бұғаттайды', residual: 'Рұқсат етілген файлдық қызмет арқылы таралу мүмкін.', detection: 'Құрылғы қорғанысы, L3 және межелік экран журналы' },
  { id: 3, name: 'Әкімші тіркелгісін иелену', path: 'Ұрланған құпиясөз → VPN → басқару аймағы', boundary: 'VPN мен MFA тексеруі екінші факторсыз өткізбейді', residual: 'Екі фактор да қолға түссе, тіркелетін сессияны дереу тексеру керек.', detection: 'VPN, MFA және басқару аралық торабы журналы' }
];

export function evaluate(src, dst, proto, port) {
  return RULES.find(r => (r.src === '*' || r.src === src) && (r.dst === '*' || r.dst === dst) &&
    (r.proto === '*' || r.proto === proto) && (r.port === '*' || r.port === Number(port))) || RULES[RULES.length - 1];
}
