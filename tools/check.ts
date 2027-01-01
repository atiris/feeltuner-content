/**
 * Checks every content file without the app: `node tools/check.ts` (Node 24+, no build,
 * no dependencies). Prints every problem and exits 1 when there is one.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  ARTICLE_CODE,
  ARTICLE_TAG_GROUPS,
  articleGroups,
  UNTOLD_ORDER,
  articleShapeErrors,
  sourceUrls,
  QUESTION_CATEGORY,
  articleLinkCodes,
  parseArticle,
  parseActivities,
  parseCards,
  parseQuestions,
  diceErrors,
  readDiceCard,
  readLotteryCard,
  readMatchCard,
  readSecretCard,
  safetyErrors,
  safetyFixtureErrors,
  tipErrors,
  type Article,
  type Activities,
  type Activity,
  type QuestionCategory,
  type SafetyFixtures,
  type SafetyList,
} from './files.ts';
import { appStepKeys, ideaErrors, introErrors, type AppStep, type Idea } from './idea.ts';
import {
  CHILDREN,
  MAX_DEPTH,
  TIER_PRIOR,
  answerFactor,
  basicIds,
  childrenOf,
  conceptDepth,
  drillChildren,
  modelErrors,
  modelTextKeys,
  scenarioIntroKey,
  tierOf,
  visibleTo,
  type Audience,
  type Concept,
  type Model,
  type Scenario,
  type ScenarioFixture,
  type ScenarioFixtures,
} from './model.ts';
import {
  AREAS,
  BODY_REGIONS,
  BODY_SENSATIONS,
  ENV_CHIPS,
  GROUPS,
  LANGS,
  LAZY_NAMESPACES,
  MODEL_KEY_PREFIXES,
  PLAYS_WITHOUT_CARDS,
  LOTTERY_REWARDS,
  LOTTERY_THINGS,
  UNACTED_FEELINGS,
  RELATIONSHIP_NEEDS,
  SOURCE_TAGS,
  VALUES,
} from './vocab.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const problems: string[] = [];
const fail = (where: string, msg: string): number => problems.push(`${where}: ${msg}`);
const read = (path: string): string => readFileSync(ROOT + path, 'utf8');
const json = <T>(path: string): T => JSON.parse(read(path)) as T;
const dirs = (path: string): string[] => readdirSync(ROOT + path, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
const files = (path: string, ext: string): string[] => readdirSync(ROOT + path, { withFileTypes: true }).filter((d) => d.isFile() && d.name.endsWith(ext)).map((d) => d.name).sort();
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Problems of a help text against the allowed markdown subset: one `#` title first,
 * `##`/`###` headings, paragraphs, `- ` and `1. ` lists, `**bold**`, `*italic*` and links to `#/...` or `https://...`; nothing else. */
export function markdownProblems(text: string): string[] {
  const out: string[] = [];
  const lines = text.split('\n');
  if (!/^# \S/.test(lines[0] ?? '')) out.push('must start with a "# " title');
  lines.forEach((line, i) => {
    const at = `line ${i + 1}`;
    if (line !== line.trimEnd()) out.push(`${at}: trailing space`);
    if (i > 0 && line.startsWith('# ')) out.push(`${at}: second title`);
    if (/^#{4,}/.test(line) || /^#+[^#\s]/.test(line)) out.push(`${at}: bad heading`);
    if (/^\s+\S/.test(line)) out.push(`${at}: indentation`);
    if (/^(\* |\+ |> |\||```|---|___)/.test(line)) out.push(`${at}: unsupported block`);
    const body = line
      .replace(/^(#{1,3} |- |\d+\. )/, '')
      .replace(/\[\[article:[a-z0-9-]+(\|[^\]]+)?\]\]/g, '')
      .replace(/\[[^\]]+\]\((#\/[a-z0-9_/]*(?:\?[a-z]+=[a-z0-9_]+)?|https:\/\/[^\s)]+)\)/g, '');
    if (/[<>`[\]_\\]|!\[|https?:/.test(body)) out.push(`${at}: unsupported inline syntax`);
    const stars = body.replace(/\*\*[^*]+\*\*/g, '').replace(/\*[^*\s][^*]*\*/g, '');
    if (stars.includes('*')) out.push(`${at}: stray or unbalanced *`);
  });
  if (/\n{3,}/.test(text)) out.push('more than one blank line in a row');
  return out;
}

/** Concepts that reach the top 3 (ties count against) on some answer path within `depth` questions. */
function reachable(m: Model, audience: Audience, depth: number): Set<string> {
  const pool: Concept[] = m.concepts.filter((c) => visibleTo(c.id, audience, m));
  const byId = new Map(m.questions.map((q) => [q.id, q]));
  const found = new Set<string>();
  const walk = (qid: string, weights: number[], asked: string[]) => {
    const q = byId.get(qid)!;
    for (const a of ['yes', 'no', 'maybe'] as const) {
      const w = weights.map((x, i) => x * answerFactor(q, a, pool[i]!));
      const fourth = [...w].sort((x, y) => y - x)[3] ?? -Infinity;
      w.forEach((x, i) => {
        if (x > fourth) found.add(pool[i]!.id);
      });
      if (asked.length + 1 < depth) for (const n of q.next) if (!asked.includes(n)) walk(n, w, [...asked, qid]);
    }
  };
  walk(m.roots[audience], pool.map((c) => TIER_PRIOR[tierOf(c.id, audience, m)]), []);
  return found;
}

function checkModel(m: Model, en: Record<string, string>): void {
  for (const e of modelErrors(m)) fail('model.json', e);
  const reach = (aud: Audience, depth: number, ids: string[]) => {
    const hit = reachable(m, aud, depth);
    for (const id of ids) if (!hit.has(id)) fail('model.json', `"${id}" is not reached within ${depth} ${aud} questions`);
  };
  reach('adult', 4, m.concepts.filter((c) => tierOf(c.id, 'adult', m) !== 'fine').map((c) => c.id));
  reach('kid', 3, basicIds('kid', m));

  const unfold = (aud: Audience): Set<string> => {
    const seen = new Set<string>();
    const visit = (ids: string[]) => {
      for (const id of ids) {
        seen.add(id);
        visit(drillChildren(id, aud, m));
      }
    };
    visit(basicIds(aud, m));
    return seen;
  };
  const adult = unfold('adult');
  for (const c of m.concepts) if (!adult.has(c.id)) fail('model.json', `"${c.id}" cannot be reached by unfolding the basic feelings`);
  const kid = unfold('kid');
  for (const c of m.concepts) if (visibleTo(c.id, 'kid', m) !== kid.has(c.id)) fail('model.json', `"${c.id}": a child unfolds exactly the basic and middle levels`);
  for (const c of m.concepts) {
    const n = childrenOf(m, c.id).length;
    if (n > CHILDREN.max || (n && n < CHILDREN.min)) fail('model.json', `"${c.id}": ${n} children`);
    if (conceptDepth(m, c) > MAX_DEPTH) fail('model.json', `"${c.id}": too deep`);
  }
  for (const k of modelTextKeys(m)) if (!en[k]?.trim()) fail('locales/en.json', `missing text "${k}"`);
}

function checkLocales(m: Model): Record<string, string> {
  const cats: Record<string, Record<string, string>> = {};
  for (const lang of LANGS) cats[lang] = json(`locales/${lang}.json`);
  for (const f of files('locales', '.json')) if (!(LANGS as readonly string[]).includes(f.slice(0, -5))) fail(`locales/${f}`, 'language is not registered in tools/vocab.ts');
  const en = cats.en!;
  const modelKeys = new Set(modelTextKeys(m));
  const introKeys = new Set([...m.scenarios.map((s) => scenarioIntroKey(s.id)), ...Object.keys(en).filter((k) => /^advice\.app\..*\.intro$/.test(k))]);
  const isContent = (key: string) => modelKeys.has(key) || (LAZY_NAMESPACES as readonly string[]).includes(key.slice(0, key.indexOf('.')));
  for (const [lang, cat] of Object.entries(cats)) {
    const where = `locales/${lang}.json`;
    if (!same(Object.keys(cat).sort(), Object.keys(en).sort())) fail(where, 'must have exactly the keys of en.json');
    for (const [key, text] of Object.entries(cat)) {
      if (!isContent(key)) fail(where, `"${key}" is not a content key`);
      if (typeof text !== 'string' || !text.trim()) fail(where, `"${key}" is empty`);
      if (text.includes(';')) fail(where, `"${key}" has a semicolon: write short sentences`);
      if (introKeys.has(key)) for (const p of introErrors(text)) fail(where, `${key}: ${p}`);
      if (key.startsWith('help.')) for (const p of markdownProblems(text)) fail(where, `${key}: ${p}`);
      if (lang !== 'en' && MODEL_KEY_PREFIXES.some((p) => key.startsWith(p)) && text === en[key]) fail(where, `"${key}" is still the English text`);
    }
  }
  return en;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const KEYS = ['id', 'goal', 'for', 'minutes', 'parts', 'answers', 'intent', 'when', 'only', 'avoid', 'steps', 'actions', 'pacer', 'article', 'variants', 'sources'];
const INTENT_KEYS = ['tension', 'relNeedMissed', 'sources', 'env', 'poorSleep', 'calmLow', 'valueLow', 'lowDays', 'driftToward', 'longStay'];
const FIXTURE_KEYS = [
  'name',
  'feelings',
  'bodyStates',
  'body',
  'areas',
  'hour',
  'district',
  'audience',
  'areasWeek',
  'tension',
  'partnerNeeds',
  'anchorDays',
  'calm',
  'sources',
  'plus',
  'env',
  'poorSleep',
  'valueLow',
  'dwellDays',
  'driftToward',
  'aboutMe',
  'age',
];
const digit = (v: unknown, min: number, max: number) => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
const within = (list: readonly unknown[] | undefined, allowed: readonly unknown[]) => (list ?? []).every((v) => allowed.includes(v));
const isSource = (s: { tag: string; sign: string }) => (SOURCE_TAGS as readonly string[]).includes(s.tag) && (s.sign === '+' || s.sign === '-');

function fixtureErrors(m: Model, fx: ScenarioFixture): string[] {
  const out: string[] = [];
  const err = (msg: string) => out.push(msg);
  const concepts = new Set(m.concepts.map((c) => c.id));
  for (const k of Object.keys(fx)) if (!FIXTURE_KEYS.includes(k)) err(`unknown key "${k}"`);
  if (!fx.name?.trim()) err('needs a name');
  if (fx.hour !== undefined && !digit(fx.hour, 0, 23)) err('bad hour');
  for (const [id, n] of Object.entries(fx.feelings ?? {})) if (!concepts.has(id) || !digit(n, 1, 5)) err(`bad feeling "${id}"`);
  if (!within(fx.bodyStates, m.bodyStates.map((b) => b.id))) err('bad body state');
  if (!(fx.body ?? []).every((b) => (BODY_REGIONS as readonly string[]).includes(b.region) && b.sensations.length > 0 && within(b.sensations, BODY_SENSATIONS))) err('bad body mark');
  if (!within(fx.areas, AREAS) || !within(Object.keys(fx.areasWeek ?? {}), AREAS)) err('bad area');
  if (!Object.values(fx.areasWeek ?? {}).every((n) => digit(n, 1, 7))) err('bad areasWeek count');
  if (fx.district !== undefined && !m.districts.some((d) => d.id === fx.district)) err('bad district');
  if (fx.audience !== undefined && !['self', 'close', 'child'].includes(fx.audience)) err('bad audience');
  if (!within(fx.tension, GROUPS)) err('bad tension group');
  if (!within(fx.partnerNeeds, RELATIONSHIP_NEEDS)) err('bad partner need');
  if (fx.anchorDays !== undefined && !digit(fx.anchorDays, 0, 14)) err('bad anchorDays');
  if (!(fx.calm ?? []).every((n) => digit(n, 0, 9)) || (fx.calm?.length ?? 0) > 7) err('bad calm digits');
  if (!(fx.sources ?? []).every(isSource)) err('bad source');
  if (!(fx.plus ?? []).every((p) => isSource({ tag: p.tag, sign: '+' }) && m.districts.some((d) => d.id === p.district))) err('bad plus');
  if (!within(fx.env, ENV_CHIPS)) err('bad env chip');
  if (fx.poorSleep !== undefined && fx.poorSleep !== true) err('poorSleep must be true when set');
  if (fx.valueLow !== undefined && !(VALUES as readonly string[]).includes(fx.valueLow)) err('bad value');
  if (fx.dwellDays !== undefined && (!digit(fx.dwellDays, 1, 365) || fx.district === undefined)) err('bad dwellDays');
  if (fx.driftToward !== undefined && !m.districts.some((d) => d.id === fx.driftToward)) err('bad driftToward');
  if (fx.aboutMe !== undefined && !['yes', 'no'].includes(fx.aboutMe)) err('bad aboutMe');
  if (fx.age !== undefined && !['young', 'older'].includes(fx.age)) err('bad age');
  return out;
}

function scenarioErrors(m: Model, s: Scenario, fixtures: ScenarioFixtures | undefined): string[] {
  const out: string[] = [];
  const err = (msg: string) => out.push(msg);
  for (const k of Object.keys(s)) if (!KEYS.includes(k)) err(`unknown key "${k}"`);
  const i = s.intent;
  if (typeof i !== 'object' || i === null) err('intent missing');
  else {
    for (const k of Object.keys(i)) if (!INTENT_KEYS.includes(k)) err(`unknown intent "${k}"`);
    if (!within(i.tension, GROUPS)) err('intent: bad tension group');
    if (!within(i.env, ENV_CHIPS)) err('intent: bad env chip');
    if (!(i.sources ?? []).every(isSource)) err('intent: bad source');
    for (const k of ['relNeedMissed', 'poorSleep', 'calmLow', 'valueLow', 'lowDays'] as const)
      if (i[k] !== undefined && i[k] !== true) err(`intent: ${k} must be true when set`);
    for (const k of ['driftToward', 'longStay'] as const) if (i[k] !== undefined && !i[k].length) err(`intent: ${k} is empty`);
  }
  if (!Object.keys(s.when ?? {}).length && !Object.keys(i ?? {}).length) err('needs a when or an intent, nothing would offer it');
  if (s.answers && !s.for.includes('close')) err('answers: only for somebody close');
  if (!Array.isArray(s.sources)) err('sources missing');
  for (const src of s.sources ?? []) {
    if (!src.title?.trim() || !/^https:\/\//.test(src.url) || !DAY.test(src.checked)) err(`bad source "${src.title}"`);
  }
  if (!fixtures?.must?.length || !fixtures.mustNot?.length) err('needs at least one must and one mustNot fixture');
  for (const k of Object.keys(fixtures ?? {})) if (!['must', 'mustNot'].includes(k)) err(`unknown fixtures key "${k}"`);
  for (const fx of [...(fixtures?.must ?? []), ...(fixtures?.mustNot ?? [])]) out.push(...fixtureErrors(m, fx).map((e) => `fixture "${fx.name}": ${e}`));
  return out;
}

function checkScenarios(m: Model): Scenario[] {
  const names = files('scenarios', '.json');
  const scenarios = names.map((f) => json<Scenario>(`scenarios/${f}`));
  names.forEach((f, i) => {
    if (scenarios[i]!.id !== f.slice(0, -5)) fail(`scenarios/${f}`, `the file is named after the scenario "${scenarios[i]!.id}"`);
  });
  const fixtureNames = files('scenarios/fixtures', '.json');
  for (const f of fixtureNames) if (!names.includes(f)) fail(`scenarios/fixtures/${f}`, 'has no scenario');
  for (const s of scenarios) {
    const fixtures = fixtureNames.includes(`${s.id}.json`) ? json<ScenarioFixtures>(`scenarios/fixtures/${s.id}.json`) : undefined;
    for (const e of scenarioErrors(m, s, fixtures)) fail(`scenarios/${s.id}.json`, e);
  }
  return scenarios;
}

/** What of an idea must be the same in every language. */
const headOf = ({ for: who, minutes, parts, when, only, avoid }: Idea): unknown => [who, minutes, parts, when, only, avoid];

/** The records the app offers as ideas, with their texts. */
function checkAppSteps(m: Model, en: Record<string, string>): void {
  const path = 'app-steps.json';
  const steps = json<AppStep[]>(path);
  if (new Set(steps.map((s) => s.id)).size !== steps.length) fail(path, 'repeats an id');
  for (const s of steps) {
    for (const k of Object.keys(s)) if (!['id', 'for', 'minutes', 'parts', 'when', 'only', 'avoid', 'href'].includes(k)) fail(path, `${s.id}: unknown key "${k}"`);
    if (!s.when) fail(path, `${s.id}: needs a when`);
    if (!/^#\/[a-z/]+$/.test(s.href)) fail(path, `${s.id}: bad href`);
    for (const e of ideaErrors(s, m)) fail(path, `${s.id}: ${e}`);
  }
  const keys = steps.flatMap((s) => appStepKeys(s.id));
  for (const k of keys) if (!en[k]) fail('locales/en.json', `missing text "${k}"`);
  for (const k of Object.keys(en)) if (k.startsWith('advice.app.') && !keys.includes(k)) fail('locales/en.json', `"${k}" has no step in ${path}`);
}

function checkArticles(m: Model): Set<string> {
  const codes = dirs('articles');
  const untold: string[] = [];
  for (const code of codes) {
    if (!ARTICLE_CODE.test(code)) fail(`articles/${code}`, 'the folder is not lowercase words joined by -');
    const parsed: Article[] = [];
    for (const lang of LANGS) {
      const path = `articles/${code}/${lang}.md`;
      let a: Article;
      try {
        if (read(path).includes(';')) fail(path, 'has a semicolon: write short sentences');
        a = parseArticle(read(path));
      } catch (e) {
        fail(path, e instanceof Error ? e.message : String(e));
        continue;
      }
      parsed.push(a);
      for (const e of introErrors(a.intro)) fail(path, e);
      for (const e of articleShapeErrors(a.body, lang)) fail(path, e);
      for (const p of markdownProblems(a.body)) fail(path, p);
      if (a.code !== code) fail(path, `code "${a.code}" differs from the folder`);
      if (!a.body.startsWith('# ')) fail(path, 'the body must start with a "# " title');
      if (/[<>`]|\n{3,}/.test(a.body)) fail(path, 'raw markup or more than one blank line in a row');
      for (const link of articleLinkCodes(a.body)) if (!codes.includes(link)) fail(path, `links to unknown article "${link}"`);
    }
    const [first, ...rest] = parsed;
    if (!first) continue;
    for (const e of ideaErrors(first, m)) fail(`articles/${code}`, e);
    for (const tag of first.tags) if (!ARTICLE_TAG_GROUPS[tag]) fail(`articles/${code}`, `tag "${tag}" has no Study group`);
    if (first.tags.includes('untold')) untold.push(code);
    const parenting = articleGroups(first.tags).includes('parenting');
    if (parenting !== (first.childAge !== undefined)) fail(`articles/${code}`, parenting ? 'a parenting article needs childAge' : 'childAge is for a parenting article alone');
    for (const a of rest) {
      if (!same([headOf(a), a.childAge], [headOf(first), first.childAge])) fail(`articles/${code}`, 'the head differs between languages');
      if (!same(sourceUrls(a.body), sourceUrls(first.body))) fail(`articles/${code}`, 'the source links differ between languages');
      if (!same(a.tags, first.tags)) fail(`articles/${code}`, 'tags differ between languages');
    }
  }
  for (const code of untold) if (!UNTOLD_ORDER.includes(code)) fail(`articles/${code}`, 'tagged untold and missing in UNTOLD_ORDER');
  for (const code of UNTOLD_ORDER) if (!untold.includes(code)) fail('tools/files.ts', `UNTOLD_ORDER names "${code}", which is no article tagged untold`);
  return new Set(codes);
}

function checkLinks(codes: Set<string>, scenarios: Scenario[], en: Record<string, string>, sk: Record<string, string>): void {
  for (const [lang, cat] of [['en', en], ['sk', sk]] as const)
    for (const [key, text] of Object.entries(cat)) for (const c of articleLinkCodes(text)) if (!codes.has(c)) fail(`locales/${lang}.json`, `${key} links to unknown article "${c}"`);
  for (const s of scenarios) if (s.article && !codes.has(s.article)) fail(`scenarios/${s.id}.json`, `article "${s.article}" does not exist`);
}

function checkQuestions(): void {
  for (const category of dirs('questions')) {
    if (!QUESTION_CATEGORY.test(category)) fail(`questions/${category}`, 'the folder is not lowercase words joined by -');
    const parsed: QuestionCategory[] = [];
    for (const lang of LANGS) {
      const path = `questions/${category}/${lang}.md`;
      try {
        const f = parseQuestions(read(path));
        parsed.push(f);
        if (f.category !== category) fail(path, `category "${f.category}" differs from the folder`);
        if (f.questions.length < 15) fail(path, 'needs at least 15 questions');
        if (new Set(f.questions).size !== f.questions.length) fail(path, 'repeats a question');
        if ((f.partner || f.intimate || f.date) && f.audience !== 'adult') fail(path, 'partner, intimate and date categories are for adults');
        if (f.date && f.questions.length !== 60) fail(path, 'a date category needs 60 questions, 20 per depth');
      } catch (e) {
        fail(path, e instanceof Error ? e.message : String(e));
      }
    }
    const [first, ...rest] = parsed;
    for (const f of rest) if (!same({ ...f, title: '', questions: [], followUps: [] }, { ...first!, title: '', questions: [], followUps: [] })) fail(`questions/${category}`, 'flags differ between languages');
    for (const f of rest) if (f.questions.length !== first!.questions.length) fail(`questions/${category}`, 'every language needs the same number of questions');
  }
}

function checkActivities(m: Model): void {
  const all: Activities[] = [];
  for (const lang of LANGS) {
    const path = `activities/${lang}.md`;
    try {
      const pool = parseActivities(read(path));
      all.push(pool);
      if (read(path).includes(';')) fail(path, 'no semicolon in a text for users');
      if (pool.openings.length < 20) fail(path, 'needs at least 20 openings');
      const games = pool.activities.filter((a) => !a.tip);
      if (games.length < 20) fail(path, 'needs at least 20 activities');
      if (games.filter((a) => a.spice === 0).length < 14) fail(path, 'needs at least 14 innocent activities');
      for (const e of tipErrors(pool.activities)) fail(path, e);
      for (const a of pool.activities) for (const e of [...ideaErrors(a, m), ...introErrors(a.intro)]) fail(path, `${a.id}: ${e}`);
      if (new Set(pool.activities.map((a) => a.id)).size !== pool.activities.length) fail(path, 'repeats an id');
    } catch (e) {
      fail(path, (e as Error).message);
    }
  }
  // Everything but the texts is the same in every language, a block missing in one included.
  const shape = (p: Activities): unknown => p.activities.map((a) => ({ ...a, title: '', intro: '', steps: a.steps.length }));
  for (const p of all.slice(1)) if (!same(shape(p), shape(all[0]!))) fail('activities', 'blocks or their meta differ between languages');
  checkCards(all[0]?.activities ?? []);
}

/** Every activity played from cards has them in every language, and no cards are left without one. */
function checkCards(activities: Activity[]): void {
  const model = json<Model>('model.json');
  const acted = (id: string): boolean => !UNACTED_FEELINGS.includes(id) && model.concepts.some((c) => c.id === id) && visibleTo(id, 'kid', model);
  const played = activities.filter((a) => a.play && !PLAYS_WITHOUT_CARDS.includes(a.play));
  for (const id of dirs('activities/cards')) if (!played.some((a) => a.id === id)) fail(`activities/cards/${id}`, 'no activity played from cards has this id');
  for (const { id, deal, play } of played) {
    const shapes: string[] = [];
    const counts = LANGS.map((lang) => {
      const path = `activities/cards/${id}/${lang}.md`;
      try {
        const cards = parseCards(read(path));
        // The weathers are picked from a list, the rest are dealt.
        const least = deal === 'weather' ? 9 : play === 'walk' ? 12 : play === 'match' ? 30 : 15;
        if (cards.length < least) fail(path, `needs at least ${least} cards`);
        if (new Set(cards).size !== cards.length) fail(path, 'repeats a card');
        if (cards.some((c) => c.includes(';'))) fail(path, 'no semicolon in a text for users');
        // The plan's words are told apart by these.
        if (play === 'kit' && cards.some((c) => /[,.]/.test(c))) fail(path, 'a card of the kit has no comma or period');
        if (play === 'roll') {
          const dice = cards.map(readDiceCard);
          for (const e of diceErrors(dice)) fail(path, e);
          // The dice differ between languages only in their words.
          shapes.push(dice.map((c) => `${c.part} ${c.tags.join()}`).join());
        }
        if (play === 'lottery') {
          const ids = cards.map((line) => readLotteryCard(line).id);
          if (ids.join() !== [...LOTTERY_THINGS, ...LOTTERY_REWARDS].join()) fail(path, 'has other ids than the built-in things and rewards, in their order');
        }
        if (play === 'match') {
          const read = cards.map(readMatchCard);
          // Five games in a row without a question asked twice.
          if (read.filter((c) => c.other).length < 20) fail(path, 'needs at least 20 questions about one of the two');
          if (read.filter((c) => !c.other).length < 5) fail(path, 'needs at least 5 questions about both');
          // The questions differ between languages only in their words.
          shapes.push(read.map((c) => `${c.other ? 'one' : c.who ? 'who' : 'both'} ${c.options.length}`).join());
        }
        if (deal) {
          const read = cards.map((c) => readSecretCard(c, deal));
          // What must be the same in every language: the drawings, the feelings, or how many are for a child.
          if (deal === 'words') shapes.push(String(read.filter((c) => c.kid).length));
          else shapes.push(read.map((c) => (deal === 'act' ? c.word : (c.shape ?? c.sky ?? ''))).join());
          if (deal === 'act') for (const { word } of read) if (!acted(word)) fail(path, `${word} is not a feeling to act`);
        }
        return cards.length;
      } catch (e) {
        fail(path, (e as Error).message);
        return 0;
      }
    });
    if (new Set(counts).size > 1) fail(`activities/cards/${id}`, 'every language needs the same number of cards');
    if (new Set(shapes).size > 1) fail(`activities/cards/${id}`, 'the cards differ between languages in more than their words');
  }
}

function checkSafety(): void {
  for (const lang of LANGS) {
    const [list, fixtures] = [`safety/${lang}.json`, `safety/fixtures/${lang}.json`];
    for (const e of safetyErrors(json<SafetyList>(list))) fail(list, e);
    for (const e of safetyFixtureErrors(json<SafetyFixtures>(fixtures))) fail(fixtures, e);
  }
}

const model: Model = { ...json<Omit<Model, 'scenarios'>>('model.json'), scenarios: [] };
const scenarios = checkScenarios(model);
const full: Model = { ...model, scenarios };
const en = checkLocales(full);
checkModel(full, en);
const codes = checkArticles(full);
checkAppSteps(full, en);
checkLinks(codes, scenarios, en, json<Record<string, string>>('locales/sk.json'));
checkQuestions();
checkActivities(full);
checkSafety();

if (problems.length) {
  console.error(`${problems.length} problem${problems.length === 1 ? '' : 's'}:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log('content ok');
