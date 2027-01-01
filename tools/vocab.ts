/**
 * The ids a content file may name besides its own (areas, body map, groups, needs, energy
 * sources, environment chips, values, record kinds, languages). The app builds its lists
 * from these, so a file that names an id the app does not know cannot pass the check.
 */

/** Areas always shown first in the adult picker. */
export const MAIN_AREAS = ['self', 'partner', 'kids', 'family', 'work', 'friends', 'health', 'money', 'home', 'leisure', 'world', 'loss'] as const;
/** Areas behind "more". */
export const MORE_AREAS = ['pets', 'nature', 'travel', 'community', 'faith', 'past', 'future'] as const;
/** The simple vocabulary adds its own words for school, play and the body. */
export const KID_ONLY_AREAS = ['school', 'play', 'body'] as const;
/** Always available: "I don't know" and a short free text. */
export const SPECIAL_AREAS = ['unknown', 'other'] as const;
export const AREAS = [...MAIN_AREAS, ...MORE_AREAS, ...KID_ONLY_AREAS, ...SPECIAL_AREAS] as const;

/** Places on the body map; `whole` is the whole body, outside the figure's parts. */
export const BODY_REGIONS = ['head', 'face', 'throat', 'chest', 'heart', 'stomach', 'belly', 'back', 'shoulders', 'arms', 'hands', 'legs', 'whole'] as const;
export const BODY_SENSATIONS = [
  'ache',
  'trembling',
  'butterflies',
  'tingling',
  'numb',
  'prickling',
  'tight',
  'cold',
  'heavy',
  'warm',
  'swollen',
  'pressure',
  'burning',
  'cramp',
  'energy',
] as const;

/** The built-in groups of people, in the order they are offered. */
export const GROUPS = ['family', 'work', 'school', 'friends', 'neighbours'] as const;

/** Relationship needs of the partner record (what I miss, what I give). */
export const RELATIONSHIP_NEEDS = ['words', 'time_together', 'touch', 'help', 'gifts_attention', 'closeness', 'romance', 'space', 'heard', 'fun'] as const;

/** The groups of needs that activities are tagged with (`.specify/guidance.md`, Games by need). */
export const NEED_GROUPS = ['heard', 'seen', 'touch', 'together', 'romance', 'fun', 'new', 'reassure', 'help', 'rest', 'ours'] as const;
export type NeedGroup = (typeof NEED_GROUPS)[number];

/** The needs a tip for the partner answers: the relationship needs first, then the other needs a person shares. */
export const TIP_NEEDS = [...RELATIONSHIP_NEEDS, 'presence', 'reassure', 'appreciation', 'fairness', 'novelty', 'belonging'] as const;
export type TipNeed = (typeof TIP_NEEDS)[number];

/** Who an activity is for. */
export const ACTIVITY_WHO = ['couple', 'alone', 'family', 'friends'] as const;
export const ACTIVITY_PLACES = ['home', 'outside', 'anywhere'] as const;
/** The mechanics an activity can be played with; without one it is plain steps. */
export const PLAYS = ['turns', 'quiet', 'hidden', 'secret-card', 'roll', 'deck', 'body', 'walk', 'hunt', 'kit', 'lottery', 'match'] as const;
export type Play = (typeof PLAYS)[number];
/** What the phone can do beside the steps of an activity that is not played: draw the way of a walk. */
export const TOOLS = ['way'] as const;
export type Tool = (typeof TOOLS)[number];
/** The mechanics with no cards: the players write everything themselves, or the moves are exercise steps. */
export const PLAYS_WITHOUT_CARDS: readonly Play[] = ['hidden', 'body'];

/**
 * What the one who sees a `secret-card` does with it: draws it on the other's skin, strokes the weather they
 * picked, acts a feeling, or explains a word without the forbidden ones.
 */
export const DEALS = ['draw', 'weather', 'act', 'words'] as const;
export type Deal = (typeof DEALS)[number];

/**
 * The three dice of a `roll`: what to do, where, and with what twist. A line says which setting it is for (none:
 * both), whether it takes long, and what it asks of the players, so no two that clash can be rolled together.
 */
export const DICE_PARTS = ['action', 'place', 'twist'] as const;
export type DicePart = (typeof DICE_PARTS)[number];
export const DICE_SETTINGS = ['home', 'outside'] as const;
export type DiceSetting = (typeof DICE_SETTINGS)[number];
export const DICE_TAGS = [...DICE_SETTINGS, 'long', 'talk', 'silent', 'walk', 'still', 'look', 'dark'] as const;
export type DiceTag = (typeof DICE_TAGS)[number];
export const DICE_CLASHES: readonly (readonly [DiceTag, DiceTag])[] = [['talk', 'silent'], ['walk', 'still'], ['look', 'dark']];
/** The minutes one can choose for a `roll`; a line tagged `long` needs more than the shortest. */
export const ROLL_MINUTES = [15, 30, 45] as const;

/**
 * The built-in things and rewards of the household `lottery`: a hidden one is kept by its id, so the card file of
 * every language has exactly these. The things of `LOTTERY_KID_THINGS` are only for a home with children.
 */
export const LOTTERY_THINGS = ['breakfast', 'lunch', 'dinner', 'snacks', 'dishes', 'dishwasher', 'kitchen', 'shopping', 'errand', 'list', 'fridge', 'tidy', 'vacuum', 'floors', 'bathroom', 'dust', 'trash', 'recycling', 'laundry', 'hanging', 'folding', 'ironing', 'bed', 'sheets', 'plants', 'pet', 'garden', 'repair', 'car', 'bills', 'paperwork', 'booking', 'presents', 'planning', 'dressing', 'driving', 'homework', 'bathing', 'bedtime', 'school'] as const;
export const LOTTERY_KID_THINGS = ['snacks', 'dressing', 'driving', 'homework', 'bathing', 'bedtime', 'school'] as const;
export const LOTTERY_REWARDS = ['kiss', 'hug', 'massage', 'feet', 'hair', 'free', 'chore', 'film', 'music', 'dish', 'drink', 'breakfast-bed', 'sleep', 'walk', 'snack', 'praise', 'dance', 'song', 'story', 'note', 'remote', 'seat', 'game', 'question'] as const;

/** A feeling nobody is asked to act. */
export const UNACTED_FEELINGS: readonly string[] = ['panic', 'shame', 'grief'];

/** The simple drawings a `secret-card` can show, each easy to draw with a finger. */
export const CARD_SHAPES = [
  'circle',
  'square',
  'triangle',
  'heart',
  'star',
  'sun',
  'moon',
  'cloud',
  'house',
  'tree',
  'flower',
  'fish',
  'boat',
  'snail',
  'snowman',
  'umbrella',
  'smile',
  'spiral',
  'zigzag',
  'ladder',
  'rain',
] as const;
export type CardShape = (typeof CARD_SHAPES)[number];

/** The weathers of a forecast, each with its icon, that a `secret-card` of the deal `weather` can pick. */
export const WEATHER_KINDS = ['sun', 'partly', 'cloud', 'rain', 'downpour', 'snow', 'storm', 'wind', 'rainbow', 'fog'] as const;
export type WeatherKind = (typeof WEATHER_KINDS)[number];

/** The built-in energy sources: what gave (+) or took (-) energy. */
export const SOURCE_TAGS = [
  'nature',
  'noise',
  'air',
  'screens',
  'movement',
  'conflict',
  'music',
  'crowd',
  'sleep',
  'people_close',
  'alone_time',
  'work_load',
  'sun',
  'food',
] as const;

/** What was part of a day, by group. A child is not offered the `ENV_ADULT` ones. */
export const ENV_GROUPS = {
  body: ['slept_long', 'slept_short', 'nap', 'movement', 'shower', 'unwell'],
  food: ['calm_meal', 'skipped_meal', 'coffee', 'alcohol'],
  people: ['family_call', 'friends', 'couple_time', 'kids_time', 'helped', 'argument', 'day_alone'],
  duties: ['work', 'long_work', 'deadline', 'chores', 'errands', 'commute'],
  rest: ['idle', 'reading', 'hobby', 'music', 'film', 'game', 'quiet', 'screens'],
  outdoors: ['daylight', 'outside', 'nature', 'new_place', 'trip', 'bad_weather'],
  unusual: ['celebration', 'good_news', 'bad_news', 'expense'],
} as const;
export const ENV_CHIPS = Object.values(ENV_GROUPS).flat();
export const ENV_ADULT: readonly (typeof ENV_CHIPS)[number][] = ['coffee', 'alcohol', 'couple_time', 'kids_time', 'long_work', 'expense'];
/** Fills the row of the often picked ones while the records say too little. */
export const ENV_START: readonly (typeof ENV_CHIPS)[number][] = ['slept_long', 'movement', 'outside', 'shower', 'family_call', 'idle', 'work', 'screens'];

/** The values a profile picks from. */
export const VALUES = [
  'family',
  'health',
  'honesty',
  'freedom',
  'growth',
  'kindness',
  'creativity',
  'calm',
  'fun',
  'courage',
  'faith',
  'nature',
  'learning',
  'security',
  'work_done_well',
  'friendship',
  'love',
  'justice',
  'independence',
  'community',
] as const;

/** The record types beside feelings; `mind` is the plain feeling entry. */
export const RECORD_KINDS = ['body', 'partner', 'people', 'needs', 'day', 'intimate'] as const;

/** The languages every content text exists in. */
export const LANGS = ['en', 'sk'] as const;

/** The first key segments whose texts the app loads on demand; everything else is core. */
export const LAZY_NAMESPACES = ['advice', 'scenario', 'help'] as const;

/** The prefixes of the model's own text keys. */
export const MODEL_KEY_PREFIXES = ['family.', 'concept.', 'body.', 'question.', 'picture.', 'blend.', 'district.', 'advice.'] as const;
