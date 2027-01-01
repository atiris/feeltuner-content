/**
 * The head every kind of idea has in its own content file: a scenario, an article, a game or a tip, and a record
 * the app offers (`app-steps.json`). It says for whom the idea is, when it fits and when it is allowed.
 */
import { ROUTES, type BodyTrigger, type FamilyId, type Model, type Route } from './model.ts';
import {
  AREAS,
  BODY_REGIONS,
  BODY_SENSATIONS,
  ENV_CHIPS,
  RECORD_KINDS,
  SOURCE_TAGS,
  TIP_NEEDS,
  type TipNeed,
} from './vocab.ts';

/** Whom it helps: me, somebody close (advice about them), a child (advice for the parent). */
export const IDEA_FOR = ['self', 'close', 'child'] as const;
export type IdeaFor = (typeof IDEA_FOR)[number];

/** What somebody close wants now: to be heard, help with something, or a moment alone. */
export const CLOSE_WANTS = ['heard', 'help', 'alone'] as const;
export type CloseWant = (typeof CLOSE_WANTS)[number];
/** What an idea for somebody close can answer; only the tips of space leave a person alone. */
export const IDEA_ANSWERS = ['heard', 'help'] as const satisfies readonly CloseWant[];

/** The age of a child: up to 6, or from 7. */
export const CHILD_AGES = ['young', 'older'] as const;
export type ChildAge = (typeof CHILD_AGES)[number];

/** A part of a day the idea stands for: a chip of the day record or an energy source. */
export type IdeaPart = (typeof ENV_CHIPS)[number] | (typeof SOURCE_TAGS)[number];

/** When it fits the moment; each list holds when any of it does. */
export interface IdeaWhen {
  concepts?: string[];
  /** The route of the strongest feeling, a pleasant one, about me. */
  routes?: Route[];
  families?: FamilyId[];
  bodyStates?: string[];
  /** Body map marks; holds when any mark fits any of these. */
  body?: BodyTrigger[];
  districts?: string[];
  /** Life areas of the current entry. */
  areas?: string[];
  /** Holds when these areas together were named on at least `min` entries in the last 7 days. */
  areasOften?: { areas: string[]; min: number };
  /** Inclusive [min, max] of the strongest current feeling, 1..5. */
  intensity?: [number, number];
  /** The needs it answers. */
  needs?: TipNeed[];
  /** Record types. */
  kinds?: string[];
  /** Scenarios suggested at the moment. */
  scenarios?: string[];
  /** Words of the note, any language, lowercase. */
  keywords?: string[];
}

/** When it is allowed at all, whatever `when` says. Every given field must hold, and what is not known counts as not met. */
export interface IdeaOnly {
  /** One of these areas is named. */
  areas?: string[];
  /** What the strongest feeling is like; an ambiguous or neutral one is neither. */
  valence?: 'unpleasant' | 'pleasant';
  /** The moment is about a child: the area `kids` is named. */
  child?: true;
  /** One of these feelings is named: an area alone never says what the feeling about it is. */
  concepts?: string[];
  /** It takes the person out, calls somebody or starts something for the day, so not from 21:00 to 5:00. */
  notAtNight?: true;
  /** It closes the working day, so only from 15:00 to 5:00. */
  evening?: true;
  /** Whether the feeling of somebody close is about the one who reads. */
  aboutMe?: 'yes' | 'no';
  /** It is about going to sleep, so only from 18:00 to 5:00. */
  bedtime?: true;
  /** The child is of this age. */
  age?: ChildAge;
}

export interface IdeaAvoid {
  concepts?: string[];
  families?: FamilyId[];
  bodyStates?: string[];
  /** Life areas of the current entry. */
  areas?: string[];
}

export interface Idea {
  for: IdeaFor[];
  /** About how long it takes. */
  minutes: number;
  parts?: IdeaPart[];
  /** What it gives to somebody close. */
  answers?: (typeof IDEA_ANSWERS)[number][];
  /** Without it the idea is never offered, only found by hand. */
  when?: IdeaWhen;
  only?: IdeaOnly;
  avoid?: IdeaAvoid;
}

/** The one sentence under the title on the button; the JSON kinds keep theirs in the locale files. */
export interface IdeaText {
  title: string;
  intro: string;
}

/** A record the app offers as an idea; its texts are `advice.app.<id>.title|intro`. */
export interface AppStep extends Idea {
  id: string;
  /** The address it opens. */
  href: string;
}
export const appStepKeys = (id: string): string[] => [`advice.app.${id}.title`, `advice.app.${id}.intro`];

export const INTRO_MAX = 90;

const WHEN_KEYS = ['concepts', 'routes', 'families', 'bodyStates', 'body', 'districts', 'areas', 'areasOften', 'intensity', 'needs', 'kinds', 'scenarios', 'keywords'];
const ONLY_KEYS = ['areas', 'valence', 'child', 'concepts', 'notAtNight', 'evening', 'aboutMe', 'bedtime', 'age'];
const AVOID_KEYS = ['concepts', 'families', 'bodyStates', 'areas'];
const BLOCKS: Readonly<Record<string, readonly string[]>> = { when: WHEN_KEYS, only: ONLY_KEYS, avoid: AVOID_KEYS };

/** The meta lines of a markdown file: `key: value`, and the keys of a block two spaces deeper. */
export interface Meta {
  flat: Record<string, string>;
  blocks: Record<string, Record<string, string>>;
}

/** Reads the meta lines; throws on anything else, a key of a block that is not known included. */
export function readMeta(lines: readonly string[]): Meta {
  const meta: Meta = { flat: {}, blocks: {} };
  let open: string | null = null;
  for (const line of lines) {
    const nested = /^ {2}(\w+):\s*(.*)$/.exec(line);
    const top = /^(\w+):\s*(.*)$/.exec(line);
    if (nested && open) {
      if (!BLOCKS[open]!.includes(nested[1]!)) throw new Error(`unknown ${open} key ${nested[1]}`);
      meta.blocks[open]![nested[1]!] = nested[2]!.trim();
    } else if (top) {
      open = BLOCKS[top[1]!] ? top[1]! : null;
      if (!open) meta.flat[top[1]!] = top[2]!.trim();
      else if (top[2]) throw new Error(`${open} is a block, its keys go under it`);
      else meta.blocks[open] = {};
    } else throw new Error(`cannot read "${line}"`);
  }
  return meta;
}

/** `[a, b]` as its items. */
export function metaList(value: string): string[] {
  const m = /^\[(.*)\]$/.exec(value);
  if (!m) throw new Error(`not a list in brackets: "${value}"`);
  return m[1]!.split(',').map((s) => s.trim()).filter(Boolean);
}

function readValue(key: string, value: string): unknown {
  if (['valence', 'aboutMe', 'age'].includes(key)) return value;
  if (['child', 'notAtNight', 'evening', 'bedtime'].includes(key)) return value === 'true' ? true : value;
  const items = metaList(value);
  if (key === 'intensity') return items.map(Number);
  if (key === 'areasOften') return { areas: items.slice(0, -1), min: Number(items.at(-1)) };
  if (key === 'body')
    return items.map((item) => {
      const [region, ...sensations] = item.split(/\s+/);
      return { regions: [region], ...(sensations.length ? { sensations } : {}) };
    });
  return items;
}

/** The head of a markdown idea; whether its ids exist is for `ideaErrors`. */
export function readIdea({ flat, blocks }: Meta): Idea & { intro: string } {
  for (const key of ['for', 'minutes', 'intro']) if (!flat[key]) throw new Error(`${key} missing`);
  const block = (name: string): object =>
    blocks[name] ? { [name]: Object.fromEntries(Object.entries(blocks[name]).map(([k, v]) => [k, readValue(k, v)])) } : {};
  return {
    for: metaList(flat.for!) as IdeaFor[],
    minutes: Number(flat.minutes),
    intro: flat.intro!,
    ...(flat.parts ? { parts: metaList(flat.parts) as IdeaPart[] } : {}),
    ...block('when'),
    ...block('only'),
    ...block('avoid'),
  };
}

/** What is wrong with an intro: one short sentence. */
export function introErrors(intro: string | undefined): string[] {
  const text = intro?.trim() ?? '';
  if (!text) return ['intro missing'];
  const out: string[] = [];
  if (text.length > INTRO_MAX) out.push(`intro has ${text.length} characters, at most ${INTRO_MAX}`);
  if (text.includes(';')) out.push('intro has a semicolon');
  if (!/[.!?]$/.test(text) || /[.!?]\s/.test(text)) out.push('intro is one sentence');
  return out;
}

/** What is wrong with a head: every id must be known, no list empty. */
export function ideaErrors(idea: Idea, m: Model): string[] {
  const out: string[] = [];
  const ids = (list: readonly { id: string }[]): string[] => list.map((x) => x.id);
  const areas = AREAS.filter((a) => a !== 'other');
  const lists: Readonly<Record<string, readonly string[]>> = {
    concepts: ids(m.concepts),
    routes: ROUTES,
    families: ids(m.families),
    bodyStates: ids(m.bodyStates),
    districts: ids(m.districts),
    areas,
    needs: TIP_NEEDS,
    kinds: ['mind', ...RECORD_KINDS],
    scenarios: ids(m.scenarios),
  };
  const known = (where: string, list: readonly string[] | undefined, allowed: readonly string[]): void => {
    if (!Array.isArray(list) || !list.length) out.push(`${where}: is not a list or is empty`);
    else if (new Set(list).size !== list.length) out.push(`${where}: repeats an id`);
    else for (const id of list) if (!allowed.includes(id)) out.push(`${where}: unknown "${id}"`);
  };
  const whole = (v: unknown, lo: number, hi: number): boolean => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;

  known('for', idea.for, IDEA_FOR);
  if (!whole(idea.minutes, 1, 60)) out.push('minutes: a whole number from 1 to 60');
  if (idea.parts) known('parts', idea.parts, [...ENV_CHIPS, ...SOURCE_TAGS]);
  if (idea.answers) known('answers', idea.answers, IDEA_ANSWERS);
  for (const name of ['when', 'only', 'avoid'] as const) {
    const block = idea[name];
    if (!block) continue;
    if (!Object.keys(block).length && name !== 'when') out.push(`${name}: is empty`);
    for (const [key, value] of Object.entries(block)) {
      if (!BLOCKS[name]!.includes(key)) out.push(`${name}: unknown key "${key}"`);
      else if (lists[key]) known(`${name} ${key}`, value as string[], lists[key]);
    }
  }
  const { when, only } = idea;
  if (when?.keywords && (!when.keywords.length || when.keywords.some((k) => k !== k.toLowerCase()))) out.push('when keywords: lowercase words');
  for (const b of when?.body ?? []) {
    known('when body regions', b.regions, BODY_REGIONS);
    if (b.sensations) known('when body sensations', b.sensations, BODY_SENSATIONS);
  }
  if (when?.areasOften) {
    known('when areasOften', when.areasOften.areas, areas);
    if (!whole(when.areasOften.min, 2, 7)) out.push('when areasOften: bad count');
  }
  if (when?.intensity) {
    const [lo, hi] = when.intensity;
    if (when.intensity.length !== 2 || !whole(lo, 1, 5) || !whole(hi, lo, 5)) out.push('when intensity: bad range');
  }
  if (only?.valence !== undefined && !['unpleasant', 'pleasant'].includes(only.valence)) out.push('only: bad valence');
  if (only?.aboutMe !== undefined && (!['yes', 'no'].includes(only.aboutMe) || idea.for.some((f) => f !== 'close'))) out.push('only: aboutMe is yes or no, for somebody close alone');
  if (only?.age !== undefined && (!CHILD_AGES.includes(only.age) || idea.for.some((f) => f !== 'child'))) out.push('only: age is young or older, for a child alone');
  for (const k of ['child', 'notAtNight', 'evening', 'bedtime'] as const) if (only?.[k] !== undefined && only[k] !== true) out.push(`only: ${k} must be true when set`);
  return out;
}
