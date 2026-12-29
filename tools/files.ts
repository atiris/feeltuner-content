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

export const EVENING_PLACES = ['home', 'outside'] as const;

/** Something the two can do together in "Our evening". */
export interface Activity {
  id: string;
  title: string;
  /** About how long it takes. */
  minutes: number;
  place: (typeof EVENING_PLACES)[number];
  /** 0 innocent - 3 bold, kept under the couple's limit. */
  spice: number;
  steps: string[];
}

export interface Evening {
  /** The beginnings of the sentence of thanks. */
  openings: string[];
  activities: Activity[];
}

/** `## openings` with a list, then one `## <id>` block per activity: `title`, `minutes`, `place`, `spice` and its steps as a list. */
export function parseEvening(raw: string): Evening {
  const blocks = raw.replace(/^\uFEFF/, '').split(/^## /m).filter((b) => b.trim());
  const evening: Evening = { openings: [], activities: [] };
  for (const block of blocks) {
    const [id, ...lines] = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean) as [string, ...string[]];
    const items = lines.filter((l) => l.startsWith('- ')).map((l) => l.slice(2).trim());
    if (id === 'openings') {
      evening.openings = items;
      continue;
    }
    const flat: Record<string, string> = {};
    for (const line of lines.filter((l) => !l.startsWith('- '))) {
      const kv = /^(\w+):\s*(.*)$/.exec(line);
      if (!kv) throw new Error(`evening: cannot read "${line}"`);
      flat[kv[1]!] = kv[2]!;
    }
    const minutes = Number(flat.minutes);
    const spice = Number(flat.spice);
    const place = flat.place as Activity['place'];
    if (!/^[a-z]+(-[a-z]+)*$/.test(id)) throw new Error(`evening: bad id "${id}"`);
    if (!flat.title) throw new Error(`evening: ${id}: title missing`);
    if (!Number.isInteger(minutes) || minutes < 10 || minutes > 120) throw new Error(`evening: ${id}: bad minutes`);
    if (!EVENING_PLACES.includes(place)) throw new Error(`evening: ${id}: bad place`);
    if (!inRange(spice, SPICE_RANGE)) throw new Error(`evening: ${id}: bad spice`);
    if (items.length < 2 || items.length > 4) throw new Error(`evening: ${id}: needs 2 to 4 steps`);
    evening.activities.push({ id, title: flat.title, minutes, place, spice, steps: items });
  }
  return evening;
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
