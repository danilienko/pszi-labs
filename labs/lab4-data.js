// №4 жұмыс: рөлдер, құқықтар және тексеру ережелері.
import { ASSETS } from './data.js';

export const ROLES = [
  { id: 'user', name: 'Пайдаланушы', description: 'Оқытушы электрондық журналдағы оқу жазбаларын қарайды.', mfa: true, privileged: false, session: 'Қалыпты, 30 минут', pam: false },
  { id: 'operator', name: 'Оператор', description: 'Тіркеуші офис операторы студент жазбасын енгізеді.', mfa: true, privileged: false, session: '15 минут, қайта растау', pam: false },
  { id: 'manager', name: 'Бөлім басшысы', description: 'Оқу және қаржы құжаттарын бекітеді.', mfa: true, privileged: false, session: '15 минут, қайта растау', pam: false },
  { id: 'sysadmin', name: 'Жүйе әкімшісі', description: 'Оқу порталының техникалық жұмысын басқарады.', mfa: true, privileged: true, session: '10 минут, әрекет жазбасы', pam: true },
  { id: 'secadmin', name: 'Қауіпсіздік әкімшісі', description: 'Қауіпсіздік саясаты мен журнал сақтауын басқарады.', mfa: true, privileged: true, session: '10 минут, әрекет жазбасы', pam: true },
  { id: 'auditor', name: 'Аудитор', description: 'Бақылау іздерін тәуелсіз оқып, сәйкестікті тексереді.', mfa: true, privileged: false, session: '15 минут, қайта растау', pam: false }
];

const asset = id => ASSETS.find(a => a.id === id);
export const RESOURCES = [
  { id: 'students', name: asset('A01').name, assetId: 'A01' },
  { id: 'grades', name: asset('A02').name, assetId: 'A02' },
  { id: 'finance', name: asset('A03').name, assetId: 'A03' },
  { id: 'portal', name: 'Оқу порталын әкімшілендіру', assetId: 'A04' },
  { id: 'logs', name: 'Қауіпсіздік және аудит журналдары', assetId: null }
];
export const OPS = [
  { id: 'read', name: 'Оқу' }, { id: 'create', name: 'Құру' },
  { id: 'edit', name: 'Өзгерту' }, { id: 'delete', name: 'Жою' },
  { id: 'approve', name: 'Бекіту' }, { id: 'admin', name: 'Әкімшілендіру' }
];

const grant = (ops, why) => ({ ops, why });
const none = () => grant([], 'Бұл қызметке осы ресурс қажет емес.');
export const MATRIX = Object.fromEntries(ROLES.map(role => [role.id,
  Object.fromEntries(RESOURCES.map(resource => [resource.id, none()]))
]));
function put(role, resource, ops, why) { MATRIX[role][resource] = grant(ops, why); }
put('user', 'grades', ['read'], 'Оқытушы бекітілген оқу жазбасын қарайды.');
put('operator', 'students', ['read', 'create', 'edit'], 'Тіркеуші офис деректі оқып, студентті тіркеп, қатені түзетеді.');
put('operator', 'grades', ['read', 'create', 'edit'], 'Оператор оқу жазбасын оқып, жобасын құрып, қатесін түзетеді.');
put('manager', 'students', ['read', 'approve'], 'Басшы студент дерегінің өзгерісін тексеріп, бекітеді.');
put('manager', 'grades', ['read', 'approve'], 'Басшы оқу жазбасын тәуелсіз бекітеді.');
put('manager', 'finance', ['read', 'approve'], 'Басшы қаржы құжатын қарап, бекітеді.');
put('sysadmin', 'portal', ['read', 'edit', 'admin'], 'Жүйе әкімшісі баптауды оқып, өзгертіп, порталды әкімшілендіреді.');
put('secadmin', 'logs', ['read', 'admin'], 'Қауіпсіздік әкімшісі журналды оқып, сақтау саясатын әкімшілендіреді.');
put('auditor', 'students', ['read'], 'Аудитор деректі оқып, өзгерістерді салыстырады.');
put('auditor', 'finance', ['read'], 'Аудитор қаржы құжаттарының ізін тексереді.');
put('auditor', 'logs', ['read'], 'Аудитор оқиғаларды тәуелсіз қарайды.');

export const SOD_RULES = [
  { id: 'SOD-01', name: 'Құру мен бекітуді бөлу', description: 'Бір ресурсқа құру және бекіту құқығы қатар берілмейді.', kind: 'sameResource', ops: ['create', 'approve'] },
  { id: 'SOD-02', name: 'Өзгерту мен бекітуді бөлу', description: 'Бір ресурсқа өзгерту және бекіту құқығы қатар берілмейді.', kind: 'sameResource', ops: ['edit', 'approve'] },
  { id: 'SOD-03', name: 'Жою мен бекітуді бөлу', description: 'Қаржы құжатын жою мен бекіту қатар берілмейді.', kind: 'resource', resource: 'finance', ops: ['delete', 'approve'] },
  { id: 'SOD-04', name: 'Әкімшілік пен аудитті бөлу', description: 'Әкімшілік құқық пен журналды аудиттеу қатар берілмейді.', kind: 'crossResource', first: { resource: 'portal', op: 'admin' }, second: { resource: 'logs', op: 'read' } },
  { id: 'SOD-05', name: 'Әкімші рөлдерін бөлу', description: 'Жүйе және қауіпсіздік әкімшісі рөлдері бір адамға берілмейді.', kind: 'rolePair', roles: ['sysadmin', 'secadmin'] },
  { id: 'SOD-06', name: 'Әкімші мен аудиторды бөлу', description: 'Әкімші мен аудитор рөлдері бір адамға берілмейді.', kind: 'rolePair', roles: ['auditor', 'sysadmin'], alternative: 'secadmin' }
];

export function checkSod(permissions, roles = []) {
  const has = (resource, op) => (permissions[resource] || []).includes(op);
  return SOD_RULES.filter(rule => {
    if (rule.kind === 'sameResource') return RESOURCES.some(r => rule.ops.every(op => has(r.id, op)));
    if (rule.kind === 'resource') return rule.ops.every(op => has(rule.resource, op));
    if (rule.kind === 'crossResource') return has(rule.first.resource, rule.first.op) && has(rule.second.resource, rule.second.op);
    return roles.includes(rule.roles[0]) && (roles.includes(rule.roles[1]) || (rule.alternative && roles.includes(rule.alternative)));
  });
}

export const LIFECYCLE = [
  { stage: 'Қабылдау және ашу', trigger: 'Жұмысқа қабылдау бұйрығы', responsible: 'Кадр бөлімі және жүйе әкімшісі', actions: 'Жеке тіркелгі ашу, рөлді басшы бекіту, MFA тіркеу' },
  { stage: 'Ауыстыру және өзгерту', trigger: 'Лауазым ауысуы', responsible: 'Бөлім басшысы және жүйе әкімшісі', actions: 'Ескі құқықты қайтарып, жаңа рөлді беру' },
  { stage: 'Мерзімді қайта қарау', trigger: 'Әр тоқсан', responsible: 'Бөлім басшысы және аудитор', actions: 'Құқықты міндетпен салыстырып, артық рұқсатты жою' },
  { stage: 'Жұмыстан шығару және бұғаттау', trigger: 'Еңбек қатынасының аяқталуы', responsible: 'Кадр бөлімі және жүйе әкімшісі', actions: 'Тіркелгіні дереу бұғаттау, сессияны тоқтату' },
  { stage: 'Жою', trigger: 'Сақтау мерзімі аяқталуы', responsible: 'Жүйе әкімшісі және аудитор', actions: 'Дерек сақтау талабын тексеріп, тіркелгіні жою' }
];
export const LOG_EVENTS = [
  { event: 'Кіру және сәтсіз кіру', source: 'Сәйкестендіру қызметі', reviewer: 'Қауіпсіздік әкімшісі', retention: '12 ай' },
  { event: 'MFA растауы немесе қатесі', source: 'MFA қызметі', reviewer: 'Қауіпсіздік әкімшісі', retention: '12 ай' },
  { event: 'Рөл беру не қайтару', source: 'Есептік жазба қызметі', reviewer: 'Аудитор', retention: '24 ай' },
  { event: 'Рұқсат берілген не тыйым салынған сұрау', source: 'Қолжетімділік қозғалтқышы', reviewer: 'Қауіпсіздік әкімшісі', retention: '12 ай' },
  { event: 'Әкімшілік баптау өзгерісі', source: 'Оқу порталы', reviewer: 'Аудитор', retention: '24 ай' },
  { event: 'Журнал сақтау саясатының өзгерісі', source: 'Журнал қызметі', reviewer: 'Аудитор', retention: '24 ай' }
];

export function decide(user, resource, op) {
  const roles = user.roles || [user.role];
  if (!user.active) return { allowed: false, reason: 'Есептік жазба бұғатталған.', ruleId: 'ID-01', needsMfa: false, failStep: 0 };
  if (!user.authenticated) return { allowed: false, reason: 'Пайдаланушы расталмаған.', ruleId: 'AUTH-01', needsMfa: false, failStep: 1 };
  const assigned = roles.map(id => ROLES.find(r => r.id === id));
  if (!assigned.length || assigned.some(r => !r) || !RESOURCES.some(r => r.id === resource) || !OPS.some(o => o.id === op))
    return { allowed: false, reason: 'Рөл, ресурс немесе операция белгісіз.', ruleId: 'RBAC-00', needsMfa: false, failStep: 2 };
  const needsMfa = assigned.some(r => r.mfa);
  if (needsMfa && !user.mfaVerified)
    return { allowed: false, reason: 'Бұл рөлге MFA растауы қажет.', ruleId: 'MFA-01', needsMfa: true, failStep: 1 };
  const permissions = Object.fromEntries(RESOURCES.map(r => [r.id,
    [...new Set(roles.flatMap(id => MATRIX[id][r.id].ops))]
  ]));
  const conflicts = checkSod(permissions, roles);
  if (conflicts.length) return { allowed: false, reason: conflicts[0].description, ruleId: conflicts[0].id, needsMfa, failStep: 3 };
  const grantingRole = roles.find(id => MATRIX[id][resource].ops.includes(op));
  if (!grantingRole) return { allowed: false, reason: 'Бұл операция қызметтік міндетке берілмеген.', ruleId: 'RBAC-01', needsMfa, failStep: 4 };
  return { allowed: true, reason: MATRIX[grantingRole][resource].why, ruleId: 'RBAC-OK', needsMfa, failStep: -1 };
}

export const TEST_USERS = [
  { id: 'aigerim', name: 'Айгерім', role: 'operator', active: true, authenticated: true, mfaVerified: true, tests: [
    { resource: 'students', op: 'create', expected: true, reason: 'Оператор студент дерегін тіркейді.' }, { resource: 'grades', op: 'edit', expected: true, reason: 'Оператор оқу жазбасын түзетеді.' },
    { resource: 'grades', op: 'approve', expected: false, reason: 'Бекіту бөлім басшысына берілген.' }, { resource: 'logs', op: 'read', expected: false, reason: 'Операторға аудит журналы қажет емес.' }
  ] },
  { id: 'bolat', name: 'Болат', role: 'manager', active: true, authenticated: true, mfaVerified: true, tests: [
    { resource: 'grades', op: 'approve', expected: true, reason: 'Басшы оқу жазбасын бекітеді.' }, { resource: 'finance', op: 'read', expected: true, reason: 'Басшы қаржы құжатын қарайды.' },
    { resource: 'finance', op: 'create', expected: false, reason: 'Бекітуші құжатты өзі құрмайды.' }, { resource: 'portal', op: 'admin', expected: false, reason: 'Порталды жүйе әкімшісі басқарады.' }
  ] },
  { id: 'dana', name: 'Дана', role: 'auditor', active: true, authenticated: true, mfaVerified: true, tests: [
    { resource: 'logs', op: 'read', expected: true, reason: 'Аудитор оқиғаларды тәуелсіз қарайды.' }, { resource: 'finance', op: 'read', expected: true, reason: 'Аудитор қаржы ізін тексереді.' },
    { resource: 'logs', op: 'delete', expected: false, reason: 'Аудитор журналды жоя алмайды.' }, { resource: 'students', op: 'edit', expected: false, reason: 'Аудитор деректі өзгертпейді.' }
  ] }
];
