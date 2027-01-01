import { ideaErrors, type Idea } from './idea.ts';
import {
  BODY_REGIONS,
  BODY_SENSATIONS,
  ENV_CHIPS,
  GROUPS,
  RELATIONSHIP_NEEDS,
  TIP_NEEDS,
  VALUES,
  type TipNeed,
} from './vocab.ts';

export type BodyRegion = (typeof BODY_REGIONS)[number];
export type BodySensation = (typeof BODY_SENSATIONS)[number];
export type BuiltinGroup = (typeof GROUPS)[number];
export type RelationshipNeed = (typeof RELATIONSHIP_NEEDS)[number];
export type EnvChip = (typeof ENV_CHIPS)[number];
export type ValueId = (typeof VALUES)[number];

/** A body trigger of a support scenario: the region, and the sensations it fits (any when absent). */
export interface BodyTrigger {
  regions: BodyRegion[];
  sensations?: BodySensation[];
}

/** An energy source of a record or a scenario: a built-in tag id, or `own:<name>`, with its sign. */
export interface Source {
  tag: string;
  sign: '+' | '-';
}

const isIn = (list: readonly unknown[], v: unknown): boolean => list.includes(v);

/**
 * The language-neutral emotion model (.specify/emotion-model.md). Every text lives in
 * the locale files under keys built from these ids (see `textKeys`).
 */

export const FAMILY_IDS = [
  'threat',
  'obstacle',
  'rejection',
  'loss',
  'social',
  'approach',
  'calm',
  'connection',
  'mixed',
] as const;
export type FamilyId = (typeof FAMILY_IDS)[number];

/** A concept's depth in the tree (emotion-model.md, Levels): the roots, their children, everything deeper. */
export type Tier = 'basic' | 'middle' | 'fine';

export const TAG_VALUES = {
  control: ['high', 'low'],
  certainty: ['certain', 'uncertain'],
  focus: ['self', 'act', 'other', 'situation'],
  time: ['past', 'now', 'future'],
  social: ['alone', 'public', 'close'],
} as const;
export type TagName = keyof typeof TAG_VALUES;
export type Tags = { [K in TagName]: (typeof TAG_VALUES)[K][number] };

export const ANSWERS = ['yes', 'no', 'maybe', 'dont_know'] as const;
export type Answer = (typeof ANSWERS)[number];

export const GOALS = ['body', 'understand', 'express', 'redirect', 'anchor'] as const;
export type Goal = (typeof GOALS)[number];

export interface Oklch {
  l: number;
  c: number;
  h: number;
}

export interface Family {
  id: FamilyId;
  color: Oklch;
}

/** Lively ones are told and played, close ones shown by a small gesture, quiet ones stayed with. */
export const ROUTES = ['lively', 'close', 'quiet'] as const;
export type Route = (typeof ROUTES)[number];

export interface Concept {
  id: string;
  family: FamilyId;
  /** -2..2 */
  valence: number;
  /** A feeling people commonly feel as pleasant and unpleasant at once (the tone filter's middle chip). */
  ambiguous?: true;
  /** Pleasant concepts only: what is offered to do with it (`.specify/what-now.md`, Pleasant feelings); `none` keeps the written steps. */
  route?: Route | 'none';
  /** 0..4 */
  arousal: number;
  tags: Tags;
  /** The broader feeling this one refines; absent for the eight basic feelings (the roots). */
  parent?: string;
  /** A root only: its child that stands in for it as a child's basic feeling (in between -> surprise). */
  kidBasic?: string;
  /** 1-4 feelings of any family a person might confuse this one with. */
  similar: string[];
  /** The nearest neighbor the `contrast` text compares against. */
  contrast: string;
  /** Negative concepts only: the positive concept that is a realistic next step out of it. */
  toward?: string;
  /** Optional per-concept nudge on top of the derived color. */
  shift?: Partial<Oklch>;
}

/** A section of the family ring: a family, or the body and need states. */
export type RingSection = FamilyId | 'body';

/** Levels of the tree: basic, middle, fine, finest. */
export const MAX_DEPTH = 4;
/** Children one parent may have: never a lone child, at most one screen at 390 px. */
export const CHILDREN = { min: 2, max: 12 } as const;

export interface BodyState {
  id: string;
}

/**
 * Selects concepts. Every given field must hold (AND); list fields match any listed
 * value; `any` holds when at least one nested matcher holds.
 */
export interface Matcher {
  concepts?: string[];
  families?: FamilyId[];
  /** Inclusive [min, max]. */
  valence?: [number, number];
  arousal?: [number, number];
  tags?: { [K in TagName]?: Tags[K][] };
  any?: Matcher[];
}

export type Audience = 'adult' | 'kid';

/** Weight factors for concepts inside and outside the answer's matcher. */
export interface AnswerEffect {
  in: number;
  out: number;
  /** Overrides the question's matcher for this answer. */
  match?: Matcher;
}

export interface Question {
  id: string;
  audience: Audience;
  /** Root order 1..4 (emotion-model.md: valence, energy, family, tie-breakers). */
  stage: 1 | 2 | 3 | 4;
  /** Priority among questions of the same stage. */
  weight: number;
  match: Matcher;
  /** Per-answer effects; missing answers use `DEFAULT_EFFECTS`. */
  effects?: Partial<Record<Exclude<Answer, 'dont_know'>, AnswerEffect>>;
  /** Kid picture questions: the picture for "yes" and for "no". */
  pictures?: [string, string];
  /** Questions that may follow this one; the engine picks among them. */
  next: string[];
}

export interface Blend {
  id: string;
  /** Concept ids, order-free. */
  pair: [string, string];
}

export interface District {
  id: string;
  /** Concepts of this district; a concept belongs to the first district that matches. */
  match: Matcher;
  /** Map position, 0..1 in both axes. */
  position: { x: number; y: number };
  neighbors: string[];
  /** Neighbors that are a worse step from here; a drift toward one offers prevention scenarios. */
  towardWorse: string[];
}

export interface Advice {
  kind: 'concept' | 'district';
  id: string;
  /** Goals of the 2-3 steps, in display order; the first one goes first among equals. */
  steps: Goal[];
  /** The steps that lead outside or to calling somebody, not offered from 21:00 to 5:00; at least one stays for the night. */
  notAtNight?: Goal[];
  /** Of a feeling: what somebody close often needs with it, at most three, the likeliest first; empty when nothing is clear. */
  needs?: TipNeed[];
}

export const SUPPORT_GOALS = [...GOALS, 'reconnect'] as const;
export type SupportGoal = (typeof SUPPORT_GOALS)[number];
export type SupportFor = 'self' | 'close' | 'child';

/** Shades of one scenario's advice; each has its own texts, the rules pick the first listed. */
export const VARIANTS = ['short', 'gentle', 'practical'] as const;
export type Variant = (typeof VARIANTS)[number];

/**
 * The patterns beyond `when` a scenario is meant for, read from the signals plans
 * 54-63 added to `SupportInput`; the weight of each lives in one table in `support.ts`.
 */
export interface ScenarioIntent {
  /** Groups whose rising tension it answers. */
  tension?: BuiltinGroup[];
  /** A relationship need missed again and again lately. */
  relNeedMissed?: boolean;
  /** Energy source tags with the sign they were recorded with. */
  sources?: Source[];
  /** Environment chips whose absence over the recorded days it answers. */
  env?: EnvChip[];
  /** Short or poor sleep has gone with the person's harder days. */
  poorSleep?: boolean;
  /** Calm of 3 or less on 2 of the last 3 days. */
  calmLow?: boolean;
  /** A value of the latest compass at 3 or below. */
  valueLow?: boolean;
  /** Low days lately without an anchor or a win. */
  lowDays?: boolean;
  /** Worse districts the week is drifting toward that it helps not to end up in (`trajectory`). */
  driftToward?: string[];
  /** Hard districts whose long stay (`LONG_STAY_DAYS` and more) it answers. */
  longStay?: string[];
}

/**
 * A fictional compact history for the fixture test: the state of
 * the moment plus the signals, which `fixtureInput` in `support.ts` turns into a `SupportInput`.
 */
export interface ScenarioFixture {
  name: string;
  /** Concept id -> intensity 1..5. */
  feelings?: Record<string, number>;
  bodyStates?: string[];
  body?: { region: BodyRegion; sensations: BodySensation[] }[];
  areas?: string[];
  /** The hour of the moment, 0-23; noon when not given. */
  hour?: number;
  district?: string;
  /** Defaults to the scenario's own audience. */
  audience?: SupportFor;
  /** Past entries of the last 7 days per area: `{ "work": 4 }`. */
  areasWeek?: Record<string, number>;
  tension?: BuiltinGroup[];
  partnerNeeds?: RelationshipNeed[];
  anchorDays?: number;
  /** Calm digits of the day records, today first. */
  calm?: number[];
  /** Source tags of the last 3 days. */
  sources?: Source[];
  /** The profile's top `+` tags with the district they went with. */
  plus?: { tag: string; district: string }[];
  env?: EnvChip[];
  poorSleep?: boolean;
  valueLow?: ValueId;
  /** Consecutive days in the current district (`trajectory`); `district` names it. */
  dwellDays?: number;
  /** The worse district the week is drifting toward. */
  driftToward?: string;
  /** Whether the feeling of somebody close is about the reader; not known when left out. */
  aboutMe?: 'yes' | 'no';
  /** The age of the child. */
  age?: 'young' | 'older';
}

/** Feelings of being alone or pushed away: room is never the first thing they need. */
const LEFT_ALONE: readonly string[] = ['loneliness', 'isolated', 'abandoned', 'distant', 'homesick', 'missing_someone', 'felt_rejected', 'felt_excluded', 'felt_overlooked'];
/** Anger, fear and disgust: nobody is advised to touch a person who feels them. */
const NO_TOUCH: readonly FamilyId[] = ['threat', 'obstacle', 'rejection'];

/** What is wrong with the needs the feelings bring. */
export function needErrors(m: Pick<Model, 'advice' | 'concepts'>): string[] {
  return m.advice.flatMap(({ kind, id, needs }) => {
    const out: string[] = [];
    if (kind === 'district') return needs ? [`advice district "${id}": only a feeling has needs`] : [];
    if (!needs) return [`advice concept "${id}": needs missing`];
    if (needs.length > 3 || new Set(needs).size !== needs.length) out.push('at most three different needs');
    for (const n of needs) if (!TIP_NEEDS.includes(n)) out.push(`unknown need "${n}"`);
    if (needs[0] === 'space' && LEFT_ALONE.includes(id)) out.push('space first for a person who is alone');
    const family = m.concepts.find((c) => c.id === id)?.family;
    if (needs.includes('touch') && family && NO_TOUCH.includes(family)) out.push('touch for anger, fear or disgust');
    return out.map((e) => `advice concept "${id}": ${e}`);
  });
}

const STEP_ID = /^[a-z0-9_]+$/;
/** What a step can do in the app besides its text; a timer counts 1-60 minutes. */
export type StepAction = 'diary' | `timer:${number}`;
const STEP_ACTION = /^(diary|timer:([1-9]|[1-5]\d|60))$/;

export const scenarioIntroKey = (id: string): string => `scenario.${id}.intro`;
export const scenarioTitleKey = (id: string, variant: Variant): string => `scenario.${id}.${variant}.title`;
export const scenarioStepKey = (id: string, variant: Variant, step: string): string => `scenario.${id}.${variant}.step.${step}`;

/**
 * A support playbook (.specify/ai-support.md), one file per scenario in `content/scenarios/`;
 * its texts live under `scenario.<id>.intro` and `scenario.<id>.<variant>.title|step.<stepId>`.
 */
export interface Scenario extends Idea {
  id: string;
  goal: SupportGoal;
  intent: ScenarioIntent;
  /** Ordered ids of the guided steps; every variant has a text for each. */
  steps: string[];
  /** Step id -> its action, one for all variants or per variant where their texts differ. */
  actions?: Record<string, StepAction | Partial<Record<Variant, StepAction>>>;
  /** Draw the breathing pacer beside the steps. */
  pacer?: boolean;
  /** The code of an article to read about it; the card links to it. */
  article?: string;
  /** At least one; the first is the rules' pick. */
  variants: Variant[];
  /** The research basis, each source with the day it was last checked (YYYY-MM-DD). */
  sources: { title: string; url: string; checked: string }[];
}

/** Histories that must and must not put a scenario in the rule engine's top 3 (`content/scenarios/fixtures/<id>.json`, tests only). */
export interface ScenarioFixtures {
  must: ScenarioFixture[];
  mustNot: ScenarioFixture[];
}

export interface Model {
  version: number;
  families: Family[];
  concepts: Concept[];
  /** Every family and `body` once, around a circle by valence and arousal. */
  ring: RingSection[];
  bodyStates: BodyState[];
  roots: { adult: string; kid: string };
  /** The eight basic feelings, the tree's roots, in display order (4 + 4). */
  basic: string[];
  questions: Question[];
  blends: Blend[];
  districts: District[];
  advice: Advice[];
  scenarios: Scenario[];
}

export const DEFAULT_EFFECTS: Record<Exclude<Answer, 'dont_know'>, AnswerEffect> = {
  yes: { in: 1, out: 0.2 },
  no: { in: 0.2, out: 1 },
  maybe: { in: 1, out: 0.6 },
};

/** Starting weight of a concept: broad feelings come up more often than fine ones. */
export const TIER_PRIOR: Record<Tier, number> = { basic: 1, middle: 0.9, fine: 0.75 };

export function matches(m: Matcher, c: Concept): boolean {
  if (m.concepts && !m.concepts.includes(c.id)) return false;
  if (m.families && !m.families.includes(c.family)) return false;
  if (m.valence && (c.valence < m.valence[0] || c.valence > m.valence[1])) return false;
  if (m.arousal && (c.arousal < m.arousal[0] || c.arousal > m.arousal[1])) return false;
  if (m.tags) {
    for (const [name, values] of Object.entries(m.tags) as [TagName, string[]][]) {
      if (!values.includes(c.tags[name])) return false;
    }
  }
  if (m.any && !m.any.some((sub) => matches(sub, c))) return false;
  return true;
}

/** The weight factor an answer applies to one concept (`dont_know` changes nothing). */
export function answerFactor(q: Question, a: Answer, c: Concept): number {
  if (a === 'dont_know') return 1;
  const effect = q.effects?.[a] ?? DEFAULT_EFFECTS[a];
  return matches(effect.match ?? q.match, c) ? effect.in : effect.out;
}

/** Concept color: the family color shifted by valence and arousal, then the nudge. */
export function conceptColor(model: Model, c: Concept): Oklch {
  const base = model.families.find((f) => f.id === c.family)!.color;
  return {
    l: base.l + 0.025 * c.valence + (c.shift?.l ?? 0),
    c: Math.max(0, base.c + 0.015 * (c.arousal - 2) + (c.shift?.c ?? 0)),
    h: (base.h + (c.shift?.h ?? 0) + 360) % 360,
  };
}

export function districtOf(model: Model, c: Concept): District | undefined {
  return model.districts.find((d) => matches(d.match, c));
}

/** The finer feelings directly below a concept, in model order. */
export function childrenOf(m: Model, id: string): Concept[] {
  return m.concepts.filter((c) => c.parent === id);
}

/** A concept's parent chain, nearest first, up to its root; empty for a root or an unknown id. */
export function ancestorsOf(id: string, m: Model): string[] {
  const byId = new Map(m.concepts.map((c) => [c.id, c]));
  const out: string[] = [];
  for (let at = byId.get(id)?.parent; at !== undefined && !out.includes(at); at = byId.get(at)?.parent) out.push(at);
  return out;
}

/** The eight basic feelings in display order; a child gets a root's `kidBasic` in its place. */
export function basicIds(aud: Audience, m: Model): string[] {
  if (aud === 'adult') return [...m.basic];
  return m.basic.map((id) => m.concepts.find((c) => c.id === id)?.kidBasic ?? id);
}

/**
 * A concept's level for one audience. A child's tree swaps a root for its `kidBasic`,
 * so the rest of that root's subtree is out of a child's reach (`fine`, never shown).
 */
export function tierOf(id: string, aud: Audience, m: Model): Tier {
  const chain = [id, ...ancestorsOf(id, m)];
  const kidRoot = aud === 'kid' ? m.concepts.find((c) => c.id === chain.at(-1))?.kidBasic : undefined;
  const depth = kidRoot === undefined ? chain.length : chain.indexOf(kidRoot) + 1;
  return depth === 1 ? 'basic' : depth === 2 ? 'middle' : 'fine';
}

/** Adults reach every feeling; a child the basic and middle levels only. */
export const visibleTo = (id: string, aud: Audience, m: Model): boolean => aud === 'adult' || tierOf(id, aud, m) !== 'fine';

/** What a tap on a feeling unfolds: its children; a child sees no further than the middle level. */
export function drillChildren(id: string, aud: Audience, m: Model): string[] {
  if (aud === 'kid' && tierOf(id, aud, m) !== 'basic') return [];
  return childrenOf(m, id).map((c) => c.id);
}

/** Feelings a person might confuse this one with, in model order of `similar`. */
export function similarOf(model: Model, id: string): Concept[] {
  const c = model.concepts.find((x) => x.id === id);
  return (c?.similar ?? []).map((s) => model.concepts.find((x) => x.id === s)!);
}

/** The two sections beside one in the family ring: [previous, next]. */
export function ringNeighbours(model: Model, section: RingSection): [RingSection, RingSection] {
  const i = model.ring.indexOf(section);
  if (i < 0) throw new Error(`unknown ring section "${section}"`);
  const n = model.ring.length;
  return [model.ring[(i - 1 + n) % n]!, model.ring[(i + 1) % n]!];
}

/** Levels from the root: 1 for a basic feeling; Infinity on a cycle or a broken parent. */
export function conceptDepth(m: Model, c: Concept): number {
  let depth = 1;
  for (let at = c; at.parent !== undefined; depth++) {
    const up = m.concepts.find((x) => x.id === at.parent);
    if (!up || depth > m.concepts.length) return Infinity;
    at = up;
  }
  return depth;
}

/** Locale keys for every model text; one place so content and code agree. */
export const textKeys = {
  family: (id: string) => [`family.${id}.name`, `family.${id}.gloss`],
  /** A child sees `kid`; `kidLabel` is optional, only where the adult word is too hard. */
  concept: (c: Concept, kidVisible: boolean) => [
    `concept.${c.id}.label`,
    `concept.${c.id}.gloss`,
    `concept.${c.id}.example`,
    `concept.${c.id}.contrast`,
    `concept.${c.id}.aliases`,
    ...(kidVisible ? [`concept.${c.id}.kid`] : []),
  ],
  ringBody: ['ring.body.name'],
  body: (id: string) => [`body.${id}.label`, `body.${id}.gloss`],
  question: (q: Question) => [
    `question.${q.id}.text`,
    `question.${q.id}.dont_know`,
    ...(q.pictures ?? []).map((p) => `picture.${p}`),
  ],
  blend: (id: string) => [`blend.${id}.name`, `blend.${id}.meaning`],
  district: (id: string) => [`district.${id}.name`, `district.${id}.description`],
  /** A feeling a child can name has a sentence for the parent. */
  advice: (a: Advice, kidVisible: boolean) => [
    `advice.${a.kind}.${a.id}.tells`,
    `advice.${a.kind}.${a.id}.why`,
    ...a.steps.map((g) => `advice.${a.kind}.${a.id}.step.${g}`),
    `advice.${a.kind}.${a.id}.for_close`,
    ...(kidVisible ? [`advice.${a.kind}.${a.id}.for_parent`] : []),
  ],
  scenario: (s: Scenario): string[] =>
    [scenarioIntroKey(s.id), ...s.variants.flatMap((v) => [scenarioTitleKey(s.id, v), ...s.steps.map((step) => scenarioStepKey(s.id, v, step))])],
};

export function stepAction(s: Scenario, variant: Variant, step: string): StepAction | undefined {
  const action = s.actions?.[step];
  return typeof action === 'object' ? action[variant] : action;
}

/** Every locale key the model needs. */
export function modelTextKeys(model: Model): string[] {
  return [
    ...model.families.flatMap((f) => textKeys.family(f.id)),
    ...model.concepts.flatMap((c) => textKeys.concept(c, visibleTo(c.id, 'kid', model))),
    ...textKeys.ringBody,
    ...model.bodyStates.flatMap((b) => textKeys.body(b.id)),
    ...model.questions.flatMap(textKeys.question),
    ...model.blends.flatMap((b) => textKeys.blend(b.id)),
    ...model.districts.flatMap((d) => textKeys.district(d.id)),
    ...model.advice.flatMap((a) => textKeys.advice(a, a.kind === 'concept' && visibleTo(a.id, 'kid', model))),
    ...model.scenarios.flatMap(textKeys.scenario),
  ];
}

const inRange = (v: unknown, min: number, max: number) =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

/** Checks shape and references; returns the list of problems (empty when valid). */
export function modelErrors(m: Model): string[] {
  const errors: string[] = [];
  const err = (msg: string) => errors.push(msg);
  const concepts = new Set(m.concepts.map((c) => c.id));
  const questions = new Set(m.questions.map((q) => q.id));
  const districts = new Set(m.districts.map((d) => d.id));

  const unique = (what: string, ids: string[]) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (!/^[a-z][a-z0-9_]*$/.test(id)) err(`${what} id "${id}" is not snake_case`);
      if (seen.has(id)) err(`duplicate ${what} id "${id}"`);
      seen.add(id);
    }
  };
  unique('family', m.families.map((f) => f.id));
  unique('concept', m.concepts.map((c) => c.id));
  unique('body state', m.bodyStates.map((b) => b.id));
  unique('question', m.questions.map((q) => q.id));
  unique('blend', m.blends.map((b) => b.id));
  unique('district', m.districts.map((d) => d.id));

  for (const id of FAMILY_IDS) {
    if (!m.families.some((f) => f.id === id)) err(`family "${id}" missing`);
  }
  for (const f of m.families) {
    if (!FAMILY_IDS.includes(f.id)) err(`unknown family "${f.id}"`);
    if (!inRange(f.color.l, 0, 1) || !inRange(f.color.c, 0, 0.4) || !inRange(f.color.h, 0, 360))
      err(`family "${f.id}" has an invalid OKLCH color`);
  }

  const checkMatcher = (where: string, mt: Matcher) => {
    for (const id of mt.concepts ?? []) if (!concepts.has(id)) err(`${where}: unknown concept "${id}"`);
    for (const id of mt.families ?? []) if (!FAMILY_IDS.includes(id)) err(`${where}: unknown family "${id}"`);
    for (const [name, values] of Object.entries(mt.tags ?? {})) {
      const allowed: readonly string[] | undefined = TAG_VALUES[name as TagName];
      if (!allowed) err(`${where}: unknown tag "${name}"`);
      else for (const v of values as string[]) if (!allowed.includes(v)) err(`${where}: bad ${name} "${v}"`);
    }
    for (const sub of mt.any ?? []) checkMatcher(where, sub);
  };

  for (const c of m.concepts) {
    const at = `concept "${c.id}"`;
    if (!FAMILY_IDS.includes(c.family)) err(`${at}: unknown family "${c.family}"`);
    if (!Number.isInteger(c.valence) || !inRange(c.valence, -2, 2)) err(`${at}: valence out of -2..2`);
    if (c.ambiguous !== undefined && c.ambiguous !== true) err(`${at}: ambiguous is true or absent`);
    if (c.valence === 0 && !c.ambiguous) err(`${at}: a neutral valence is an ambiguous feeling`);
    if (!Number.isInteger(c.arousal) || !inRange(c.arousal, 0, 4)) err(`${at}: arousal out of 0..4`);
    if (c.valence > 0 ? ![...ROUTES, 'none'].includes(c.route as string) : c.route !== undefined)
      err(`${at}: a pleasant concept has a route (${ROUTES.join(', ')} or none), no other one`);
    for (const name of Object.keys(TAG_VALUES) as TagName[]) {
      const allowed: readonly string[] = TAG_VALUES[name];
      if (!allowed.includes(c.tags?.[name])) err(`${at}: tag ${name} "${c.tags?.[name]}" invalid`);
    }
    if (c.contrast === c.id || !concepts.has(c.contrast)) err(`${at}: contrast "${c.contrast}" invalid`);
    const way = m.concepts.find((o) => o.id === c.toward);
    if (c.valence < 0 && (!way || way.valence <= 0)) err(`${at}: toward "${c.toward}" is not a positive concept`);
    if (c.valence >= 0 && c.toward !== undefined) err(`${at}: toward only belongs to negative concepts`);
    if (c.parent !== undefined) {
      const up = m.concepts.find((o) => o.id === c.parent);
      if (!up || up.id === c.id) err(`${at}: unknown parent "${c.parent}"`);
      // Only a middle feeling may sit under a basic feeling of another family.
      else if (up.family !== c.family && up.parent !== undefined) err(`${at}: parent "${c.parent}" is of another family and not a basic feeling`);
    } else if (!m.basic.includes(c.id)) err(`${at}: a root that is not a basic feeling`);
    if (c.kidBasic !== undefined && (c.parent !== undefined || !m.concepts.some((k) => k.id === c.kidBasic && k.parent === c.id)))
      err(`${at}: kidBasic "${c.kidBasic}" is not a child of this root`);
    const kids = childrenOf(m, c.id).length;
    if (kids && (kids < CHILDREN.min || kids > CHILDREN.max)) err(`${at}: has ${kids} children, not ${CHILDREN.min}-${CHILDREN.max}`);
    if (conceptDepth(m, c) > MAX_DEPTH) err(`${at}: deeper than ${MAX_DEPTH} levels, or in a parent cycle`);
    const sim = c.similar ?? [];
    if (sim.length < 1 || sim.length > 4 || new Set(sim).size !== sim.length) err(`${at}: needs 1-4 distinct similar`);
    for (const id of sim) if (id === c.id || !concepts.has(id)) err(`${at}: similar "${id}" invalid`);
  }
  if (m.basic.length !== 8 || new Set(m.basic).size !== 8 || !m.basic.every((id) => m.concepts.some((c) => c.id === id && c.parent === undefined)))
    err('basic must list the eight roots once');

  const sections: readonly string[] = [...FAMILY_IDS, 'body'];
  if (m.ring.length !== sections.length || !sections.every((s) => m.ring.includes(s as RingSection)))
    err('ring must hold every family and "body" once');

  for (const [aud, id] of Object.entries(m.roots)) {
    const q = m.questions.find((x) => x.id === id);
    if (!q || q.audience !== aud) err(`root for ${aud} "${id}" is not a ${aud} question`);
  }
  for (const q of m.questions) {
    const at = `question "${q.id}"`;
    if (q.audience !== 'adult' && q.audience !== 'kid') err(`${at}: unknown audience`);
    if (![1, 2, 3, 4].includes(q.stage)) err(`${at}: stage out of 1..4`);
    if (!inRange(q.weight, 0, 1)) err(`${at}: weight out of 0..1`);
    checkMatcher(at, q.match);
    for (const e of Object.values(q.effects ?? {})) {
      if (!inRange(e.in, 0, 1) || !inRange(e.out, 0, 1)) err(`${at}: effect factor out of 0..1`);
      if (e.match) checkMatcher(at, e.match);
    }
    if (!m.concepts.some((c) => matches(q.match, c))) err(`${at}: matcher selects no concept`);
    if (q.audience === 'kid' && q.pictures?.length !== 2) err(`${at}: kid question needs two pictures`);
    for (const n of q.next) {
      const target = m.questions.find((x) => x.id === n);
      if (!target) err(`${at}: unknown next "${n}"`);
      else if (target.audience !== q.audience) err(`${at}: next "${n}" crosses audiences`);
    }
  }

  for (const b of m.blends) {
    for (const id of b.pair) if (!concepts.has(id)) err(`blend "${b.id}": unknown concept "${id}"`);
    if (b.pair[0] === b.pair[1]) err(`blend "${b.id}": pair repeats one concept`);
  }
  const pairs = m.blends.map((b) => [...b.pair].sort().join('+'));
  if (new Set(pairs).size !== pairs.length) err('two blends share one pair');

  for (const d of m.districts) {
    const at = `district "${d.id}"`;
    checkMatcher(at, d.match);
    if (!inRange(d.position.x, 0, 1) || !inRange(d.position.y, 0, 1)) err(`${at}: position out of 0..1`);
    for (const n of d.neighbors) {
      if (!districts.has(n) || n === d.id) err(`${at}: bad neighbor "${n}"`);
      else if (!m.districts.find((x) => x.id === n)!.neighbors.includes(d.id))
        err(`${at}: neighbor "${n}" does not link back`);
    }
    for (const w of d.towardWorse) if (!d.neighbors.includes(w)) err(`${at}: worse step "${w}" is no neighbor`);
  }
  for (const c of m.concepts) {
    if (!districtOf(m, c)) err(`concept "${c.id}" belongs to no district`);
  }

  for (const a of m.advice) {
    const at = `advice ${a.kind} "${a.id}"`;
    if (!(a.kind === 'concept' ? concepts : districts).has(a.id)) err(`${at}: unknown target`);
    if (a.steps.length < 2 || a.steps.length > 3) err(`${at}: needs 2-3 steps`);
    if (new Set(a.steps).size !== a.steps.length) err(`${at}: repeats a goal`);
    for (const g of a.steps) if (!GOALS.includes(g)) err(`${at}: unknown goal "${g}"`);
    for (const g of a.notAtNight ?? []) if (!a.steps.includes(g)) err(`${at}: notAtNight names "${g}", which is not its step`);
    if (a.notAtNight && a.steps.every((g) => a.notAtNight!.includes(g))) err(`${at}: no step is left for the night`);
  }
  for (const e of needErrors(m)) err(e);
  for (const id of [...concepts, ...districts]) {
    const kind = concepts.has(id) ? 'concept' : 'district';
    if (!m.advice.some((a) => a.kind === kind && a.id === id)) err(`${kind} "${id}" has no advice`);
  }
  unique('scenario', m.scenarios.map((s) => s.id));
  for (const s of m.scenarios) {
    const at = `scenario "${s.id}"`;
    if (!SUPPORT_GOALS.includes(s.goal)) err(`${at}: unknown goal "${s.goal}"`);
    for (const e of ideaErrors(s, m)) err(`${at}: ${e}`);
    if (s.steps.length < 2 || s.steps.length > 5) err(`${at}: needs 2-5 steps`);
    if (new Set(s.steps).size !== s.steps.length || !s.steps.every((id) => STEP_ID.test(id))) err(`${at}: bad step ids`);
    for (const [step, action] of Object.entries(s.actions ?? {})) {
      if (!s.steps.includes(step)) err(`${at}: action for unknown step "${step}"`);
      if (typeof action === 'object' && !Object.keys(action).every((v) => (s.variants as string[]).includes(v))) err(`${at}: action for unknown variant`);
      for (const a of typeof action === 'object' ? Object.values(action) : [action])
        if (!STEP_ACTION.test(a)) err(`${at}: unknown action "${a}"`);
    }
    if (!s.variants.length || new Set(s.variants).size !== s.variants.length || !s.variants.every((v) => VARIANTS.includes(v)))
      err(`${at}: bad variants`);
    for (const id of [...(s.intent.driftToward ?? []), ...(s.intent.longStay ?? [])]) if (!districts.has(id)) err(`${at}: unknown district "${id}"`);
  }
  if (!questions.size) err('no questions');
  return errors;
}

export function validateModel(data: unknown): Model {
  const m = data as Model;
  const errors = modelErrors(m);
  if (errors.length) throw new Error(`model.json is invalid:\n- ${errors.join('\n- ')}`);
  return m;
}
