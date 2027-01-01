import { metaList, readIdea, readMeta, type Idea, type IdeaText } from './idea.ts';
import { ACTIVITY_PLACES, ACTIVITY_WHO, CARD_SHAPES, DEALS, NEED_GROUPS, PLAYS, TIP_NEEDS, TOOLS, WEATHER_KINDS, DICE_CLASHES, DICE_PARTS, DICE_SETTINGS, DICE_TAGS, type CardShape, type Deal, type DicePart, type DiceSetting, type DiceTag, type NeedGroup, type Play, type TipNeed, type Tool, type WeatherKind } from './vocab.ts';
/**
 * Readers of the content files that are not JSON: articles (`articles/<code>/<lang>.md`)
 * and question categories (`questions/<category>/<lang>.md`). Both are a small front
 * matter (a YAML subset) and a body; anything outside the subset throws.
 */

const FRONT_MATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/;

export interface ArticleMeta extends Idea, IdeaText {
  code: string;
  tags: string[];
  /** The ages of the children a parenting article is for, `<from>-<to>`. */
  childAge?: string;
}

export interface Article extends ArticleMeta {
  body: string;
}

/** The groups of the Study, in the order they are shown. */
export const STUDY_GROUPS = ['app', 'untold', 'emotions', 'communication', 'crisis', 'couple', 'parenting', 'people'] as const;
export type StudyGroup = (typeof STUDY_GROUPS)[number];

/** The groups each article tag puts an article in; a tag without a group is refused by the check. */
export const ARTICLE_TAG_GROUPS: Readonly<Partial<Record<string, readonly StudyGroup[]>>> = {
  self: ['emotions'],
  untold: ['untold'],
  stress: ['emotions', 'crisis'],
  communication: ['communication'],
  conversation: ['communication'],
  conflict: ['crisis'],
  frustration: ['crisis'],
  partner: ['couple'],
  kids: ['parenting'],
  parenting: ['parenting'],
  friends: ['people'],
  loneliness: ['people'],
  family: ['people'],
};

/** The articles of the group `untold` in the order they are read; each has the tag and no other article has it. */
export const UNTOLD_ORDER: readonly string[] = ['too-sensitive', 'something-wrong-with-me', 'stress-two-lists', 'starting-small', 'another-opinion', 'reaching-out-when-lonely'];

/** Every group the tags name, each once, in the order of the Study. */
export const articleGroups = (tags: readonly string[]): StudyGroup[] => STUDY_GROUPS.filter((g) => tags.some((tag) => ARTICLE_TAG_GROUPS[tag]?.includes(g)));

export const ARTICLE_CODE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Runs a reader and names the file kind in what it throws. */
function named<T>(where: string, read: () => T): T {
  try {
    return read();
  } catch (e) {
    throw new Error(`${where}: ${(e as Error).message}`);
  }
}

const ARTICLE_KEYS = ['code', 'title', 'intro', 'tags', 'childAge', 'for', 'minutes', 'parts'];

/** The two ages of `childAge`. */
export const childAges = (childAge: string): [number, number] => {
  const m = /^(\d{1,2})-(\d{1,2})$/.exec(childAge);
  if (!m || Number(m[1]) >= Number(m[2])) throw new Error(`childAge is <from>-<to>, not "${childAge}"`);
  return [Number(m[1]), Number(m[2])];
};

/** Splits a file into its meta and body; throws on anything outside the supported subset. */
export function parseArticle(raw: string): Article {
  return named('article', () => {
    const m = FRONT_MATTER.exec(raw.replace(/^\uFEFF/, ''));
    if (!m) throw new Error('front matter missing');
    const meta = readMeta(m[1]!.split(/\r?\n/).filter((l) => l.trim()));
    for (const k of Object.keys(meta.flat)) if (!ARTICLE_KEYS.includes(k)) throw new Error(`unknown key ${k}`);
    for (const k of ['code', 'title'] as const) if (!meta.flat[k]) throw new Error(`${k} missing`);
    const childAge = meta.flat.childAge;
    if (childAge !== undefined) childAges(childAge);
    return { code: meta.flat.code!, title: meta.flat.title!, tags: metaList(meta.flat.tags ?? '[]'), ...(childAge !== undefined && { childAge }), ...readIdea(meta), body: m[2]!.trim() };
  });
}

/** The headings every article has in each language, and the word before the day a source was checked. */
const ARTICLE_SHAPE = {
  en: { now: 'Try this now', sources: 'Sources', checked: 'checked' },
  sk: { now: 'Skús hneď', sources: 'Zdroje', checked: 'overené' },
} as const;

/** The text of an article and its last section, the sources, which the app shows folded. */
export function splitSources(body: string): { text: string; heading: string; sources: string } {
  const at = body.lastIndexOf('\n## ');
  if (at < 0) return { text: body, heading: '', sources: '' };
  const [heading = '', ...rest] = body.slice(at + 4).split('\n');
  return { text: body.slice(0, at).trimEnd(), heading, sources: rest.join('\n').trim() };
}

const SOURCE_LINE = /^- \[[^\]]+\]\((https:\/\/[^\s)]+)\), (\S+) (\d{4}-\d{2}-\d{2})$/;

/** The links of the sources, in their order. */
export const sourceUrls = (body: string): string[] => splitSources(body).sources.split('\n').flatMap((l) => SOURCE_LINE.exec(l)?.[1] ?? []);

/** What is wrong with the sections of an article: a title, one short paragraph, the step to try now, ..., the sources. */
export function articleShapeErrors(body: string, lang: keyof typeof ARTICLE_SHAPE): string[] {
  const { now, sources, checked } = ARTICLE_SHAPE[lang];
  const out: string[] = [];
  const [, lead = '', first] = body.split('\n\n');
  if (/^(#|- |\d+\. )/.test(lead) || first !== `## ${now}`) out.push(`"## ${now}" must follow the title and one paragraph`);
  const end = splitSources(body);
  if (end.heading !== sources) out.push(`the last section must be "## ${sources}"`);
  else {
    const lines = end.sources.split('\n').filter(Boolean);
    if (!lines.length) out.push('no source');
    for (const line of lines) if (SOURCE_LINE.exec(line)?.[2] !== checked) out.push(`a source is "- [title](https://...), ${checked} YYYY-MM-DD": ${line}`);
  }
  return out;
}

/** Every `[[article:<code>]]` or `[[article:<code>|text]]` in a text, the codes only. */
export const articleLinkCodes = (text: string): string[] =>
  [...text.matchAll(/\[\[article:([^\]|]+)(?:\|[^\]]*)?\]\]/g)].map((m) => m[1]!);

export const QUESTION_AUDIENCES = ['all', 'adult', 'kid'] as const;
export type QuestionAudience = (typeof QUESTION_AUDIENCES)[number];

/** Something to do, alone or together: a part of the games, of "Our evening" and of the tips. */
export interface Activity extends Idea, IdeaText {
  id: string;
  /** The needs it feeds, 1-3; a tip has none. */
  groups: NeedGroup[];
  who: (typeof ACTIVITY_WHO)[number][];
  /** 1 easy, 2 planned, 3 demanding. */
  effort: number;
  place: (typeof ACTIVITY_PLACES)[number];
  /** 0 innocent - 3 bold, kept under the couple's limit; above 0 only for a couple or one alone. */
  spice: number;
  /** The mechanic it is played with. */
  play?: Play;
  /** What the phone does beside the steps; never with `play`. */
  tool?: Tool;
  /** The minutes of each of two who swap; `minutes` is the whole, twice this. */
  each?: number;
  /** With `secret-card`, and only with it. */
  deal?: Deal;
  /** Only with `turns`: the minutes one talks; without it the listeners ask from the cards. */
  turn?: number;
  /** A tip for the partner: what to do when they share the need in its `when`. */
  tip?: true;
  steps: string[];
}

export interface Activities {
  /** The beginnings of the sentence of thanks in "Our evening". */
  openings: string[];
  activities: Activity[];
}

const ACTIVITY_KEYS = ['title', 'groups', 'who', 'minutes', 'each', 'effort', 'place', 'spice', 'play', 'tool', 'turn', 'deal', 'tip', 'intro', 'for', 'parts'];

/** The one need a tip answers; undefined for a game. */
export const tipNeed = (a: Pick<Activity, 'tip' | 'when'>): TipNeed | undefined => (a.tip ? a.when?.needs?.[0] : undefined);

export const TIP_TITLE_MAX = 60;
/** How many tips a need has of each effort (1 easy, 3 demanding). `space` has fewer: all it takes is to leave room. */
const tipCounts = (need: TipNeed): Record<number, number> => (need === 'space' ? { 1: 2, 3: 1 } : { 1: 4, 3: 2 });
/** The easy tip of a need that asks what would help most; `space` has none, asking would take the space away. */
export const askingTipId = (need: TipNeed): string => `ask-${need.replaceAll('_', '-')}`;

/** What is wrong with the tips of a pool as a whole. */
export function tipErrors(activities: readonly Activity[]): string[] {
  const out: string[] = [];
  for (const need of TIP_NEEDS) {
    const tips = activities.filter((a) => tipNeed(a) === need);
    for (const [effort, count] of Object.entries(tipCounts(need))) {
      const has = tips.filter((a) => a.effort === Number(effort)).length;
      if (has !== count) out.push(`${need} needs ${count} tips of effort ${effort}, has ${has}`);
    }
    if (need !== 'space' && !tips.some((a) => a.id === askingTipId(need) && a.effort === 1)) out.push(`${need} needs the easy tip "${askingTipId(need)}"`);
  }
  return out;
}

/** The comma-separated ids of one meta line: known ones only, each once. */
function idList<T extends string>(value: string | undefined, known: readonly T[], fail: () => never): T[] {
  const ids = (value ?? '').split(',').map((s) => s.trim()).filter(Boolean) as T[];
  if (!ids.length || new Set(ids).size !== ids.length || ids.some((id) => !known.includes(id))) fail();
  return ids;
}

/** `## openings` with a list, then one `## <id>` block per activity: its meta lines and its steps as a list. */
export function parseActivities(raw: string): Activities {
  const blocks = raw.replace(/^\uFEFF/, '').split(/^## /m).filter((b) => b.trim());
  const pool: Activities = { openings: [], activities: [] };
  for (const block of blocks) {
    const [id, ...lines] = block.split(/\r?\n/).map((l) => l.trimEnd()).filter(Boolean) as [string, ...string[]];
    const items = lines.filter((l) => l.startsWith('- ')).map((l) => l.slice(2).trim());
    if (id === 'openings') {
      pool.openings = items;
      continue;
    }
    const fail = (what: string): never => {
      throw new Error(`activities: ${id}: ${what}`);
    };
    const meta = named(`activities: ${id}`, () => readMeta(lines.filter((l) => !l.startsWith('- '))));
    const { flat } = meta;
    for (const k of Object.keys(flat)) if (!ACTIVITY_KEYS.includes(k)) fail(`unknown key ${k}`);
    const idea = named(`activities: ${id}`, () => readIdea(meta));
    const tip = flat.tip !== undefined;
    if (tip && flat.tip !== 'true') fail('tip is true or left out');
    if (tip && flat.groups !== undefined) fail('a tip has a need, not groups');
    const groups = tip ? [] : idList(flat.groups, NEED_GROUPS, () => fail('bad groups'));
    if (tip && (Object.keys(idea.when ?? {}).join() !== 'needs' || idea.when!.needs!.length !== 1 || !TIP_NEEDS.includes(idea.when!.needs![0]!))) fail('a tip answers one need, nothing else brings it');
    if (tip && idea.for.join() !== 'close') fail('a tip is for somebody close');
    const who = idList(flat.who, ACTIVITY_WHO, () => fail('bad who'));
    const { minutes } = idea;
    const effort = Number(flat.effort);
    const spice = Number(flat.spice);
    const place = flat.place as Activity['place'];
    if (!/^[a-z]+(-[a-z]+)*$/.test(id)) fail('bad id');
    if (!flat.title) fail('title missing');
    if (groups.length > 3) fail('more than 3 groups');
    if (!inRange(minutes, [1, 60])) fail('bad minutes');
    if (flat.each !== undefined && Number(flat.each) * 2 !== minutes) fail('each is half of minutes');
    if (!inRange(effort, [1, 3])) fail('bad effort');
    if (!ACTIVITY_PLACES.includes(place)) fail('bad place');
    if (!inRange(spice, SPICE_RANGE)) fail('bad spice');
    if (spice > 0 && who.some((w) => w !== 'couple' && w !== 'alone')) fail('spice is for a couple or one alone');
    if (flat.play !== undefined && !(PLAYS as readonly string[]).includes(flat.play)) fail('unknown play');
    if (flat.tool !== undefined && (!(TOOLS as readonly string[]).includes(flat.tool) || flat.play !== undefined || tip)) fail('a tool is a known one of a game that is not played');
    if (flat.turn !== undefined && (flat.play !== 'turns' || !inRange(Number(flat.turn), [1, 10]))) fail('turn is 1 to 10 minutes of the play turns');
    if ((flat.play === 'secret-card') !== (flat.deal !== undefined)) fail('a secret-card names its deal, nothing else does');
    if (flat.deal !== undefined && !(DEALS as readonly string[]).includes(flat.deal)) fail('unknown deal');
    if (items.length < 1 || items.length > 4) fail('needs 1 to 4 steps');
    if (tip) {
      if (who.join() !== 'couple' || spice !== 0 || items.length !== 1 || flat.play !== undefined) fail('a tip is for a couple, spice 0, one step, not played');
      if (effort === 2 || (effort === 1 && minutes > 5)) fail('a tip is easy (effort 1, up to 5 minutes) or demanding (effort 3)');
      if (flat.title!.length > TIP_TITLE_MAX) fail(`a tip title has at most ${TIP_TITLE_MAX} characters`);
    }
    pool.activities.push({
      id,
      title: flat.title!,
      ...idea,
      groups,
      who,
      effort,
      place,
      spice,
      ...(flat.play ? { play: flat.play as Play } : {}),
      ...(flat.tool ? { tool: flat.tool as Tool } : {}),
      ...(flat.turn ? { turn: Number(flat.turn) } : {}),
      ...(flat.each ? { each: Number(flat.each) } : {}),
      ...(flat.deal ? { deal: flat.deal as Deal } : {}),
      ...(tip ? { tip: true as const } : {}),
      steps: items,
    });
  }
  return pool;
}

/** The cards of a played activity (`activities/cards/<id>/<lang>.md`), one per line. */
export const parseCards = (raw: string): string[] => raw.replace(/^\uFEFF/, '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

/**
 * One line of the cards of a `secret-card`, by its deal: `draw` "word | shape", `weather` "word | kind of weather",
 * `act` the id of a feeling, `words` "word | three, words, to avoid" with "| kid" after those for a child.
 */
export interface SecretCard {
  word: string;
  shape?: CardShape;
  sky?: WeatherKind;
  avoid?: string[];
  kid?: boolean;
}

export function readSecretCard(line: string, deal: Deal): SecretCard {
  const [word, second, third, ...more] = line.split('|').map((s) => s.trim());
  const bad = (): never => {
    throw new Error(`cards: cannot read "${line}"`);
  };
  if (!word || more.length) bad();
  if (deal === 'act') return second === undefined ? { word: word! } : bad();
  if (deal === 'words') {
    const avoid = second?.split(',').map((s) => s.trim()).filter(Boolean) ?? [];
    if (avoid.length !== 3 || (third !== undefined && third !== 'kid')) bad();
    return { word: word!, avoid, ...(third ? { kid: true } : {}) };
  }
  if (second === undefined || third !== undefined) bad();
  const kinds: readonly string[] = deal === 'weather' ? WEATHER_KINDS : CARD_SHAPES;
  if (!kinds.includes(second!)) throw new Error(`cards: unknown picture ${second}`);
  return deal === 'weather' ? { word: word!, sky: second as WeatherKind } : { word: word!, shape: second as CardShape };
}

/** One line of the cards of a `roll`: "part | text" or "part | text | tag, tag". */
export interface DiceCard {
  part: DicePart;
  text: string;
  tags: DiceTag[];
}

export function readDiceCard(line: string): DiceCard {
  const [part, text, tagged, ...more] = line.split('|').map((s) => s.trim());
  const tags = (tagged?.split(',').map((s) => s.trim()) ?? []) as DiceTag[];
  if (!(DICE_PARTS as readonly string[]).includes(part!) || !text || more.length || tags.some((t) => !DICE_TAGS.includes(t))) throw new Error(`cards: cannot read "${line}"`);
  return { part: part as DicePart, text, tags };
}

/** The lines that can be rolled in a setting, and with the shortest time without the long ones. */
export function diceFor(cards: readonly DiceCard[], setting: DiceSetting, long: boolean): Record<DicePart, DiceCard[]> {
  const fits = (c: DiceCard): boolean => (long || !c.tags.includes('long')) && (c.tags.includes(setting) || !DICE_SETTINGS.some((s) => c.tags.includes(s)));
  const of = (part: DicePart): DiceCard[] => cards.filter((c) => c.part === part && fits(c));
  return { action: of('action'), place: of('place'), twist: of('twist') };
}

/** What is wrong with the dice as a whole: too few to roll again, or two that can be rolled together and clash. */
export function diceErrors(cards: readonly DiceCard[]): string[] {
  const out = new Set<string>();
  for (const setting of DICE_SETTINGS) {
    const short = diceFor(cards, setting, false);
    for (const part of DICE_PARTS) if (short[part].length < 2) out.add(`${setting} needs 2 short lines of ${part}`);
    const all = diceFor(cards, setting, true);
    for (const action of all.action)
      for (const place of all.place)
        for (const twist of all.twist) {
          const rolled = [action, place, twist];
          const has = (tag: DiceTag): boolean => rolled.some((c) => c.tags.includes(tag));
          if (DICE_CLASHES.some(([a, b]) => has(a) && has(b))) out.add(`these clash: ${rolled.map((c) => c.text).join(' + ')}`);
        }
  }
  return [...out];
}

export interface QuestionCategory {
  category: string;
  title: string;
  audience: QuestionAudience;
  /** Only in the partner mode, not listed under "What I use". */
  partner: boolean;
  /** Only with "record sex" on. */
  intimate: boolean;
  /** Only in the Friends game. */
  friends: boolean;
  /** Only in the Date game; the lines are in the order of depth, a third of them for each. */
  date: boolean;
  /** How personal the questions are, 1 light to 3 deep; the family and friends games draw up to the chosen depth. */
  depth: number;
  /** On or off under "What I use" until the person chooses. */
  default: boolean;
  questions: string[];
  /** Date categories: the idea how to ask further, in the order of `questions`. */
  followUps?: string[];
  /** Partner categories: the level of each question, in the order of `questions`. */
  levels?: readonly QuestionLevel[];
}

/** How spicy (0 innocent - 3 bold) and how much mutual trust (1 easy - 4 vulnerable) a partner question takes. */
export interface QuestionLevel {
  spice: number;
  trust: number;
}

export const SPICE_RANGE = [0, 3] as const;
export const TRUST_RANGE = [1, 4] as const;
export const DEPTH_RANGE = [1, 3] as const;

export const inRange = (v: unknown, [lo, hi]: readonly [number, number]): v is number => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;

export const validLevel = (l: unknown): l is QuestionLevel =>
  typeof l === 'object' && l !== null && inRange((l as QuestionLevel).spice, SPICE_RANGE) && inRange((l as QuestionLevel).trust, TRUST_RANGE);

export const QUESTION_CATEGORY = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const flag = (v: string | undefined, key: string): boolean => {
  if (v === undefined || v === 'false') return false;
  if (v === 'true') return true;
  throw new Error(`questions: ${key} must be true or false`);
};

/** Splits a file into its meta and questions; throws on anything outside the supported subset. */
export function parseQuestions(raw: string): QuestionCategory {
  const m = FRONT_MATTER.exec(raw.replace(/^\uFEFF/, ''));
  if (!m) throw new Error('questions: front matter missing');
  const flat: Record<string, string> = {};
  for (const line of m[1]!.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const kv = /^(\w+):\s*(.*)$/.exec(line);
    if (!kv) throw new Error(`questions: cannot read "${line}"`);
    flat[kv[1]!] = kv[2]!;
  }
  for (const k of ['category', 'title'] as const) if (!flat[k]) throw new Error(`questions: ${k} missing`);
  const audience = (flat.audience ?? 'all') as QuestionAudience;
  if (!QUESTION_AUDIENCES.includes(audience)) throw new Error(`questions: bad audience ${audience}`);
  const depth = Number(flat.depth ?? 1);
  if (!inRange(depth, DEPTH_RANGE)) throw new Error(`questions: bad depth ${flat.depth}`);
  const date = flag(flat.date, 'date');
  const lines = m[2]!.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const parts = lines.map((l) => l.split('|').map((p) => p.trim()));
  for (const [i, p] of parts.entries())
    if (date ? p.length !== 2 || !p[0] || !p[1] : p.length !== 1)
      throw new Error(`questions: ${date ? 'a date line is "question | follow-up"' : 'only a date line has "|"'}: "${lines[i]}"`);
  return {
    category: flat.category!,
    title: flat.title!,
    audience,
    partner: flag(flat.partner, 'partner'),
    intimate: flag(flat.intimate, 'intimate'),
    friends: flag(flat.friends, 'friends'),
    date,
    depth,
    default: flag(flat.default ?? 'true', 'default'),
    questions: parts.map((p) => p[0]!),
    ...(date ? { followUps: parts.map((p) => p[1]!) } : {}),
  };
}

export const SAFETY_KEYS = ['clear', 'unclear', 'not', 'filler'] as const;
/** The phrases of serious sentences in one language (`safety/<lang>.json`); the README describes the notation. */
export type SafetyList = Record<(typeof SAFETY_KEYS)[number], string[]>;

export const SAFETY_LEVELS = ['clear', 'unclear', 'none'] as const;
/** Test sentences of one language by the level they should get; `missed` are the serious ones the list does not catch. */
export type SafetyFixtures = Record<(typeof SAFETY_LEVELS)[number] | 'missed', string[]>;

const SLOT = /^(\*?[\p{L}\p{N}]*)(\/\*?[\p{L}\p{N}]+)*$/u;

/** What is wrong with a safety list. */
export function safetyErrors(list: SafetyList): string[] {
  const out: string[] = [];
  for (const k of Object.keys(list)) if (!(SAFETY_KEYS as readonly string[]).includes(k)) out.push(`unknown key "${k}"`);
  for (const key of SAFETY_KEYS) {
    const phrases = list[key] ?? [];
    if (!phrases.length) out.push(`${key} is empty`);
    if (new Set(phrases).size !== phrases.length) out.push(`${key} repeats a phrase`);
    for (const p of phrases) {
      const plain = key === 'not' ? p.replace(/^… /, '').replace(/ …$/, '') : p;
      if (!plain.split(' ').every((slot) => slot && SLOT.test(slot))) out.push(`${key}: "${p}" is not words, "a/b" choices or "*"`);
      if (key === 'filler' && /[ /*]/.test(p)) out.push(`filler: "${p}" must be one word`);
    }
  }
  return out;
}

/** What is wrong with the test sentences of a safety list. */
export function safetyFixtureErrors(f: SafetyFixtures): string[] {
  const out: string[] = [];
  if ((f.clear?.length ?? 0) + (f.unclear?.length ?? 0) < 40) out.push('needs at least 40 sentences that must count');
  if ((f.none?.length ?? 0) < 60) out.push('needs at least 60 sentences that must not count');
  if (!Array.isArray(f.missed)) out.push('missed is missing');
  const all = Object.values(f).flat();
  if (new Set(all).size !== all.length) out.push('repeats a sentence');
  return out;
}

/**
 * One line of the cards of a `match`: "for the one asked about | for the one who guesses | option / option", 2 or 3 options.
 * A question about both has one text after its mark: `both`, or `who` when the first two options are "me / you".
 */
export interface MatchCard {
  /** By the one it is about, or by both. */
  own: string;
  /** By the one who guesses; none when it is about both. */
  other?: string;
  options: string[];
  /** The first two options are me and you, so the two agree when they tap opposite ones. */
  who: boolean;
}

export function readMatchCard(line: string): MatchCard {
  const [first, second, list, ...more] = line.split('|').map((s) => s.trim());
  const options = list?.split('/').map((s) => s.trim()) ?? [];
  if (!first || !second || more.length || !inRange(options.length, [2, 3]) || new Set(options).size !== options.length || options.some((o) => !o)) throw new Error(`cards: cannot read "${line}"`);
  return first === 'both' || first === 'who' ? { own: second, options, who: first === 'who' } : { own: first, other: second, options, who: false };
}

/** One line of the cards of a `lottery`: "id | text", the id of a thing or a reward. */
export function readLotteryCard(line: string): { id: string; text: string } {
  const [id, text, ...more] = line.split('|').map((s) => s.trim());
  if (!id || !text || more.length) throw new Error(`cards: cannot read "${line}"`);
  return { id, text };
}
