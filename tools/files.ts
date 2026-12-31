import { ACTIVITY_PLACES, ACTIVITY_WHO, CARD_SHAPES, DEALS, NEED_GROUPS, PLAYS, TIP_NEEDS, DICE_CLASHES, DICE_PARTS, DICE_SETTINGS, DICE_TAGS, type CardShape, type Deal, type DicePart, type DiceSetting, type DiceTag, type NeedGroup, type Play, type TipNeed } from './vocab.ts';
/**
 * Readers of the content files that are not JSON: articles (`articles/<code>/<lang>.md`)
 * and question categories (`questions/<category>/<lang>.md`). Both are a small front
 * matter (a YAML subset) and a body; anything outside the subset throws.
 */

const FRONT_MATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/;

export const ACTIVATION_KEYS = ['concepts', 'families', 'districts', 'areas', 'kinds', 'scenarios', 'keywords'] as const;
export type ActivationKey = (typeof ACTIVATION_KEYS)[number];
export type Activation = Partial<Record<ActivationKey, string[]>>;

export interface ArticleMeta {
  code: string;
  title: string;
  summary: string;
  tags: string[];
  activation: Activation;
}

export interface Article extends ArticleMeta {
  body: string;
}

/** The groups of the Study, in the order they are shown. */
export const STUDY_GROUPS = ['app', 'emotions', 'communication', 'crisis', 'couple', 'parenting', 'people'] as const;
export type StudyGroup = (typeof STUDY_GROUPS)[number];

/** The group each article tag puts an article in; a tag without a group is refused by the check. */
export const ARTICLE_TAG_GROUPS: Readonly<Partial<Record<string, StudyGroup>>> = {
  communication: 'communication',
  conversation: 'communication',
  conflict: 'crisis',
  frustration: 'crisis',
  partner: 'couple',
  kids: 'parenting',
  parenting: 'parenting',
  friends: 'people',
  loneliness: 'people',
  family: 'people',
};

export const ARTICLE_CODE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const list = (v: string): string[] => {
  const m = /^\[(.*)\]$/.exec(v.trim());
  return m ? m[1]!.split(',').map((s) => s.trim()).filter(Boolean) : [];
};

/** Splits a file into its meta and body; throws on anything outside the supported subset. */
export function parseArticle(raw: string): Article {
  const m = FRONT_MATTER.exec(raw.replace(/^\uFEFF/, ''));
  if (!m) throw new Error('article: front matter missing');
  const flat: Record<string, string> = {};
  const activation: Activation = {};
  let inActivation = false;
  for (const line of m[1]!.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const nested = /^ {2}(\w+):\s*(.*)$/.exec(line);
    const top = /^(\w+):\s*(.*)$/.exec(line);
    if (nested && inActivation) {
      const key = nested[1] as ActivationKey;
      if (!ACTIVATION_KEYS.includes(key)) throw new Error(`article: unknown activation key ${key}`);
      activation[key] = list(nested[2]!);
    } else if (top) {
      inActivation = top[1] === 'activation';
      if (!inActivation) flat[top[1]!] = top[2]!;
    } else throw new Error(`article: cannot read "${line}"`);
  }
  for (const k of ['code', 'title', 'summary'] as const) if (!flat[k]) throw new Error(`article: ${k} missing`);
  return {
    code: flat.code!,
    title: flat.title!,
    summary: flat.summary!,
    tags: list(flat.tags ?? '[]'),
    activation,
    body: m[2]!.trim(),
  };
}

/** Every `[[article:<code>]]` or `[[article:<code>|text]]` in a text, the codes only. */
export const articleLinkCodes = (text: string): string[] =>
  [...text.matchAll(/\[\[article:([^\]|]+)(?:\|[^\]]*)?\]\]/g)].map((m) => m[1]!);

export const QUESTION_AUDIENCES = ['all', 'adult', 'kid'] as const;
export type QuestionAudience = (typeof QUESTION_AUDIENCES)[number];

/** Something to do, alone or together: a part of the games, of "Our evening" and of the tips. */
export interface Activity {
  id: string;
  title: string;
  /** The needs it feeds, 1-3; a tip has none. */
  groups: NeedGroup[];
  who: (typeof ACTIVITY_WHO)[number][];
  /** About how long it takes. */
  minutes: number;
  /** 1 easy, 2 planned, 3 demanding. */
  effort: number;
  place: (typeof ACTIVITY_PLACES)[number];
  /** 0 innocent - 3 bold, kept under the couple's limit; above 0 only for a couple or one alone. */
  spice: number;
  /** The mechanic it is played with. */
  play?: Play;
  /** With `secret-card`, and only with it. */
  deal?: Deal;
  /** Only with `turns`: the minutes one talks; without it the listeners ask from the cards. */
  turn?: number;
  /** A tip for the partner: what to do when they share `need`. */
  tip?: true;
  /** Only in a tip. */
  need?: TipNeed;
  steps: string[];
}

export interface Activities {
  /** The beginnings of the sentence of thanks in "Our evening". */
  openings: string[];
  activities: Activity[];
}

const ACTIVITY_KEYS = ['title', 'groups', 'who', 'minutes', 'effort', 'place', 'spice', 'play', 'turn', 'deal', 'tip', 'need'];

export const TIP_TITLE_MAX = 60;
/** How many tips a need has of each effort (1 easy, 3 demanding). `space` has fewer: all it takes is to leave room. */
const tipCounts = (need: TipNeed): Record<number, number> => (need === 'space' ? { 1: 2, 3: 1 } : { 1: 4, 3: 2 });
/** The easy tip of a need that asks what would help most; `space` has none, asking would take the space away. */
export const askingTipId = (need: TipNeed): string => `ask-${need.replaceAll('_', '-')}`;

/** What is wrong with the tips of a pool as a whole. */
export function tipErrors(activities: readonly Activity[]): string[] {
  const out: string[] = [];
  for (const need of TIP_NEEDS) {
    const tips = activities.filter((a) => a.need === need);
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

/** `## openings` with a list, then one `## <id>` block per activity: its `key: value` lines and its steps as a list. */
export function parseActivities(raw: string): Activities {
  const blocks = raw.replace(/^\uFEFF/, '').split(/^## /m).filter((b) => b.trim());
  const pool: Activities = { openings: [], activities: [] };
  for (const block of blocks) {
    const [id, ...lines] = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean) as [string, ...string[]];
    const items = lines.filter((l) => l.startsWith('- ')).map((l) => l.slice(2).trim());
    if (id === 'openings') {
      pool.openings = items;
      continue;
    }
    const fail = (what: string): never => {
      throw new Error(`activities: ${id}: ${what}`);
    };
    const flat: Record<string, string> = {};
    for (const line of lines.filter((l) => !l.startsWith('- '))) {
      const kv = /^(\w+):\s*(.*)$/.exec(line);
      if (!kv || !ACTIVITY_KEYS.includes(kv[1]!)) fail(`cannot read "${line}"`);
      flat[kv![1]!] = kv![2]!;
    }
    const tip = flat.tip !== undefined;
    if (tip && flat.tip !== 'true') fail('tip is true or left out');
    if (tip && flat.groups !== undefined) fail('a tip has a need, not groups');
    const groups = tip ? [] : idList(flat.groups, NEED_GROUPS, () => fail('bad groups'));
    const need = flat.need as TipNeed | undefined;
    if (!tip && need !== undefined) fail('only a tip has a need');
    if (tip && !(TIP_NEEDS as readonly string[]).includes(need ?? '')) fail('bad need');
    const who = idList(flat.who, ACTIVITY_WHO, () => fail('bad who'));
    const minutes = Number(flat.minutes);
    const effort = Number(flat.effort);
    const spice = Number(flat.spice);
    const place = flat.place as Activity['place'];
    if (!/^[a-z]+(-[a-z]+)*$/.test(id)) fail('bad id');
    if (!flat.title) fail('title missing');
    if (groups.length > 3) fail('more than 3 groups');
    if (!inRange(minutes, [1, 60])) fail('bad minutes');
    if (!inRange(effort, [1, 3])) fail('bad effort');
    if (!ACTIVITY_PLACES.includes(place)) fail('bad place');
    if (!inRange(spice, SPICE_RANGE)) fail('bad spice');
    if (spice > 0 && who.some((w) => w !== 'couple' && w !== 'alone')) fail('spice is for a couple or one alone');
    if (flat.play !== undefined && !(PLAYS as readonly string[]).includes(flat.play)) fail('unknown play');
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
      groups,
      who,
      minutes,
      effort,
      place,
      spice,
      ...(flat.play ? { play: flat.play as Play } : {}),
      ...(flat.turn ? { turn: Number(flat.turn) } : {}),
      ...(flat.deal ? { deal: flat.deal as Deal } : {}),
      ...(tip ? { tip: true as const, need: need! } : {}),
      steps: items,
    });
  }
  return pool;
}

/** The cards of a played activity (`activities/cards/<id>/<lang>.md`), one per line. */
export const parseCards = (raw: string): string[] => raw.replace(/^\uFEFF/, '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

/**
 * One line of the cards of a `secret-card`, by its deal: `draw` "word" or "word | shape", `weather`
 * "word | shape | how to stroke", `act` the id of a feeling, `words` "word | three, words, to avoid" with
 * "| kid" after those for a child.
 */
export interface SecretCard {
  word: string;
  shape?: CardShape;
  how?: string;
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
  if ((third !== undefined) !== (deal === 'weather') || (deal === 'weather' && !third)) bad();
  if (second === undefined) return { word: word! };
  if (!(CARD_SHAPES as readonly string[]).includes(second)) throw new Error(`cards: unknown shape ${second}`);
  return { word: word!, shape: second as CardShape, ...(third ? { how: third } : {}) };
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

/** One line of the cards of a `lottery`: "id | text", the id of a thing or a reward. */
export function readLotteryCard(line: string): { id: string; text: string } {
  const [id, text, ...more] = line.split('|').map((s) => s.trim());
  if (!id || !text || more.length) throw new Error(`cards: cannot read "${line}"`);
  return { id, text };
}
