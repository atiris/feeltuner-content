# FeelTuner content

The advice, support scenarios, articles, conversation questions, help pages and the
emotion model of [FeelTuner](https://github.com/atiris/feeltuner), a diary that helps
people notice and name what they feel. Writing is the way there: they pause, name it, and over time see
what goes with it. Everything here is plain files; no code is needed
to change it. Every text exists in English and Slovak. Fictional data only.

This repository is a mirror of the `content/` folder of the app's repository: every change
is made there and pushed here with its history. Comment on a text in an issue; propose a
change in a pull request ([CONTRIBUTING.md](CONTRIBUTING.md)). The maintainer applies it in
the app's repository, it comes back here through the mirror, and the pull request is closed.
`npm test` (Node 24+, nothing to install) checks every file; a change reaches the app with
its next release.

Texts are licensed [CC BY 4.0](LICENSE).

## Files

- `model.json` - the language-neutral emotion model (concepts, body and need states,
  question graph, blends, districts, what-now step goals). Its types and validator
  live in `tools/model.ts`.
- `locales/<lang>.json` - every content text, flat keys: the model texts under the keys
  the app builds from the model ids (`concept.<id>.label`, `advice.concept.<id>.step.<goal>`, ...),
  and every `advice.*`, `scenario.*` and `help.*` key. `concept.<id>.aliases` is a
  comma-separated list used for search and quick log. The interface texts stay in the app.
- `app-steps.json` - the records the app offers as ideas (a journal entry, a letter, the body map ...): the head of an idea and the address (`href`) it opens, the texts under `advice.app.<id>.title` and `.intro`.
- `scenarios/<id>.json` - one support scenario per file; `scenarios/fixtures/<id>.json`
  its test histories.
- `articles/<code>/<lang>.md` - one article per language.
- `questions/<category>/<lang>.md` - one conversation question category per language.
- `activities/<lang>.md` - the pool of things to do: the openings of the thank-you in "Our evening" (`## openings`),
  then one `## <id>` block per activity, the same ids and meta in every language. The head of an idea (below), `title`, `groups` (1-3 of `NEED_GROUPS`),
  `who` (couple, alone, family, friends), `effort` (1 easy, 2 planned, 3 demanding), `place` (home,
  outside, anywhere), `spice` 0-3 (above 0 only for couple and alone), then 1-4 steps. Optional: `tool: way` lets the phone draw the way beside the steps of a game without `play`, `play` names a mechanic
  (`PLAYS`), `turn` the minutes one talks in `turns`,
  `each` the minutes of each of two who swap (`minutes` is twice it),
  shown as "15 + 15 min". At least 20 openings.
  Our evening draws those for a couple of 15 minutes or more, without `tip` and `play`.
  A block with `tip: true` is a tip for the partner: `when` has the one need it answers (`needs`, of `TIP_NEEDS`) and stands in place of `groups`, `for` is `[close]`, `who` is couple,
  `spice` 0, one step, a title of at most 60 characters, no `play`. Every need has 4 easy and 2 demanding (`effort: 3`) tips,
  one easy one with the id `ask-<need>` asks what would help most. `space` has 2 easy and 1 demanding, only about giving it,
  and none that asks. A tip is an idea, never a duty: no blame, no sex, no danger, no apology, no checking on the partner,
  nothing to buy in an easy one, in Slovak without gendered forms of either person.
- `activities/cards/<id>/<lang>.md` - the cards of an activity with `play`, one per line, as many in every language (none for `hidden`).
  A `secret-card` names its `deal` (`DEALS`), which sets its cards: `draw` is `word` or `word | <shape>` (`CARD_SHAPES`, the family and a child get only these),
  `weather` is `name | <shape> | how to stroke` (at least 5), `act` is the id of a feeling of the child vocabulary (not in `UNACTED_FEELINGS`), `words` is
  `word | three, words, to avoid` with ` | kid` after the easy ones (the family and a child get only these).
  A `roll` has the lines of three dice, `action | text`, `place | text` and `twist | text`, with tags after a third ` | `
  (`DICE_TAGS`): `home` or `outside` (none: both), `long` (needs 30 minutes), and `talk`, `silent`, `walk`, `still`,
  `look`, `dark`. Every combination that can be rolled must be safe and free, and no two of `DICE_CLASHES` may meet.
  A `deck` is plain questions.
  A `match` is `for the one it is about | for the one who guesses | option / option`, with 2 or 3 options. A question about both has one text after a mark,
  `both | text | options`, or `who | text | me / you / the same` where the first two options are the players. Always about today, no blame, no test of love,
  nothing about money, sex or health, in Slovak without gendered forms. At least 20 about one and 5 about both.
  A `lottery` is `id | text`: the things and then the rewards of `vocab.ts` (`LOTTERY_THINGS`, `LOTTERY_REWARDS`), in their order.
- `safety/<lang>.json` - phrases that show a person may be in danger, see "Serious sentences";
  `safety/fixtures/<lang>.json` their test sentences.
- `tools/` - the checks (`check.ts`), the model types and validator (`model.ts`), the file
  readers (`files.ts`), the head of an idea (`idea.ts`) and the ids a file may name (`vocab.ts`). The app imports them, so
  the app and the check cannot disagree.

## The head of an idea

A scenario, an article, a game, a tip and a record of `app-steps.json` are all an idea, and every one has the same head. It alone decides when the app may offer the idea, no code names it. The type is `Idea` in `tools/idea.ts`. JSON files have it as fields, markdown files as lines, where every list is in brackets and the keys of a block stand two spaces deeper:

```
intro: Ten minutes outside can change how the day looks.
for: [self]
minutes: 10
parts: [movement, outside]
when:
  concepts: [sadness, boredom]
  intensity: [1, 4]
only:
  notAtNight: true
avoid:
  concepts: [panic]
```

- `intro`: one sentence of at most 90 characters, shown under the title. It says what the idea is good for and promises nothing. The JSON kinds have it in the locale files (`scenario.<id>.intro`).
- `for`: one or more of `self`, `close` (advice about somebody close) and `child` (advice for a parent about a child).
- `minutes`: about how long it takes, 1-60.
- `parts`: optional, the parts of a day it stands for, ids of `ENV_CHIPS` and `SOURCE_TAGS`. What holds as a lighter day for the person can then raise it.
- `answers`: what an idea for somebody close gives, `heard` or `help`. When the reader says what the person wants, only the ideas that answer it stay.
- `when`: what it fits, each list holds when any of it does: `concepts`, `routes` (`lively`, `close` or `quiet`, the `route` of my strongest feeling when it is a pleasant one. Every pleasant concept in `model.json` has a `route`, `none` keeps its written steps. The ideas of the route stand before all others), `families`, `bodyStates`, `body`, `districts`, `areas`, `areasOften`, `intensity`, `needs`, `kinds` (record types), `scenarios` (suggested at the moment) and `keywords` (words of the note, any language, lowercase). In markdown a `body` mark is the region and its sensations (`[chest tight heavy, stomach]`) and `areasOften` ends with the count (`[work, 4]`). An idea without `when` is valid and is never offered, only found by hand.
- `only`: optional, when it is allowed at all. Every given field must hold and what is not known counts as not met: `areas` (one is named), `valence` (`unpleasant` or `pleasant`, by the strongest feeling), `child: true` (the area `kids` is named), `concepts` (one of these feelings is named; every scenario with `areas` in its `when` needs it or a `valence`, since an area does not say what is felt about it), `notAtNight: true` (it takes the person out, calls somebody or starts something for the day, so not from 21:00 to 5:00), `evening: true` (it closes the working day, so only from 15:00 to 5:00), `aboutMe` (`yes` or `no`, only for `close`: whether the feeling is about the reader, never met while nobody said it), `bedtime: true` (it is about going to sleep, so only from 18:00 to 5:00), `age` (`young` up to 6 or `older` from 7, only for `child`, never met while the age is not known).
- `avoid`: optional, `concepts`, `families`, `bodyStates` and `areas` that rule it out.
- The head must be equal in every language, only `title`, `intro` and the body are translated.

## How to add a support scenario

A scenario is one JSON file, `scenarios/<id>.json`, with a lowercase `id` equal to the file name. The type is `Scenario` in `tools/model.ts`. Minimal example:

```json
{
  "id": "tea_break",
  "goal": "redirect",
  "for": ["self"],
  "minutes": 5,
  "intent": {},
  "when": { "concepts": ["frustration"], "areas": ["work"], "intensity": [2, 5] },
  "steps": ["1", "2"],
  "variants": ["short"],
  "sources": [{ "title": "Where the idea comes from", "url": "https://example.org/paper", "checked": "2026-12-17" }]
}
```

Its fixtures, `scenarios/fixtures/tea_break.json`:

```json
{
  "must": [{ "name": "frustrated", "feelings": { "frustration": 3 }, "areas": ["work"] }],
  "mustNot": [{ "name": "joyful", "feelings": { "joy": 3 } }]
}
```

- `goal`: `body`, `understand`, `express`, `redirect`, `anchor` or `reconnect`. `for`, `minutes`, `parts`, `when`, `only` and `avoid` are the head of an idea.
- `intent` names patterns over the week (tension, missed needs, long stay in a district ...). A district, energy sources, the surroundings, a low value, the past week or the log only raise a scenario that something in the moment already offers.
- `variants`: `short`, `gentle`, `practical`; the first is the rules' pick. `pacer: true` draws the breathing pacer.
- `actions`: optional, step id -> what the card offers under that step's text: `diary` (a new journal entry) or `timer:<minutes>` (1-60, a countdown inside the card). Where the variants' texts differ, give one per variant: `{ "short": "timer:10", "practical": "timer:25" }`. An action whose feature is off, or in a child's or guest's session, is not shown, so the text must work alone.
- `article`: the code of an article (see below) that the card links to.
- Fixtures: fictional histories that must and must not put the scenario in the rule engine's top 3. Add enough detail (an area, an intensity) that it beats the existing scenarios.
- Texts go to `locales/en.json` and `sk.json`, one intro, and one title and one text per step for every variant:

```json
"scenario.tea_break.intro": "A warm cup gives you five minutes of distance.",
"scenario.tea_break.short.title": "A tea break",
"scenario.tea_break.short.step.1": "Step away from the screen.",
"scenario.tea_break.short.step.2": "Hold something warm for five minutes."
```

`npm test` here checks the schema, the texts and the shape of the fixtures; the app's own tests run the fixtures through the rule engine.

### How to read the advice

After a change of a scenario or of the rules, see what every feeling gets. In the app's repository run `npm run advice:table` in `apps/web`. It writes to `apps/web/test-results/advice/`, in English and Slovak: what each feeling gets first, what stands under "Or" and what "Something else" brings, by who it is for, intensity, life area and day or night (`<lang>-unpleasant.md`, `<lang>-pleasant.md`), the same without "Something else" for a quicker read (`<lang>-unpleasant-firsts.md`, `<lang>-pleasant-firsts.md`), and the texts of every idea (`<lang>-ideas.md`). Keep a copy from before the change elsewhere (an e2e run empties that folder) and read the rows that differ. Ask of each: would a sensible friend say this to an adult who just said they feel this? An answer that is wrong is fixed in the head of the idea, first its `when`, then `only`, `avoid` and the intensity, and gets a `mustNot` fixture. A feeling may stay with its own written steps only, which is better than advice for something else. Of a feeling's written steps the first listed in `model.json` goes first; a step that leads outside or to calling somebody is named in its `notAtNight`, and at least one step stays for the night. Its `needs` are what somebody close often needs with that feeling, 0-3 of `TIP_NEEDS`, the likeliest first, and empty where nothing is clear: never `space` first for a person who is alone or rejected, never `touch` for anger, fear or disgust. They bring tips, never as a fact.

## How to add an article

An article is a short markdown page, `articles/<code>/<lang>.md` - one file per language, same `code` (lowercase words joined by `-`) as the folder:

```markdown
---
code: tea-break
title: The tea break
intro: A short pause with a warm drink can take the edge off a hard hour.
tags: [communication]
for: [self]
minutes: 2
when:
  concepts: [frustration]
  scenarios: [tea_break]
  keywords: [tea, break]
---
# The tea break

A hard hour often eases after a short break.

## Try this now

Step away for five minutes. Hold something warm and notice it.

## When it does not help

See also [[article:when-talk-gets-tense|when a talk gets tense]].

## Sources

- [Where the idea comes from](https://example.org/paper), checked 2026-12-17
```

- Every article has the same shape, `npm test` refuses another one. The title, then one short paragraph, then `## Try this now` (Slovak `## Skús hneď`): one step usable while upset, with a sentence to say where it fits. Then the explanation and when to look for help. Last `## Sources` (`## Zdroje`), which the app shows folded: one line each, `- [title](https://...), checked YYYY-MM-DD` (`overené` in Slovak), with the same links in every language. Open each source and keep only what it says.
- A parenting article (tag `kids` or `parenting`) has `childAge: <from>-<to>` in its head, such as `2-6`, shown under the title. No other article has it. It never blames the parent and says that some children need another way.
- The body uses the help subset: a `# ` title first, `##`/`###` headings, paragraphs, `- ` and `1. ` lists, `**bold**`, `*italic*`, links to `#/...` or `https://...`. No HTML, code or tables.
- The head (`intro`, `for`, `minutes`, `when` ...) is that of every idea, see above. Concepts and areas weigh most; an article is offered when the matches reach a threshold, at most once in two weeks and never after two dismissals. No article at all is offered within 3 days of the last offer.
- `tags` must be equal in every language too.
- The tags put the article into the groups of the Study (`ARTICLE_TAG_GROUPS` in `tools/files.ts`); a new tag needs a group there. In the parenting group the articles go by `childAge`, then by title. A child's profile shows no article.
- The tag `untold` puts an article into "What nobody told me about feelings", which is read in a fixed order: `UNTOLD_ORDER` in `tools/files.ts` names every tagged article and no other. An article of the group opened from it links to the next one.
- `[[article:<code>]]` or `[[article:<code>|text]]` links to another article; a scenario links to one with its `article` field.

`npm test` checks the files, ids and links.

## How to add conversation questions

A category is `questions/<category>/<lang>.md`: a front matter and one question per line.

```markdown
---
category: tea-time
title: Tea time
audience: all
partner: false
intimate: false
default: true
---
What is your favourite warm drink?
Where would you drink it, if you could choose anywhere?
... (at least 15 in all)
```

- `audience`: `all`, `adult` or `kid`. `partner: true` keeps it to the partner mode (not listed under "What I use"); `intimate: true` shows it only with "record sex" on; `default` is the "What I use" switch until the person chooses.
- `date: true` keeps it to the Date game, adults only: exactly 60 lines of `question | how to ask further`, the first 20 light, the next 20 closer, the last 20 deep. No other category may use `|`.
- A category needs at least 15 distinct questions per language (the example shows two). Flags must be equal in every language. `npm test` checks them; the spice and trust level of each partner question are set in the app (`src/content/questions/levels.ts`).

## Serious sentences

`safety/<lang>.json` lists phrases a person may write about themselves in the present. The app compares
its user's own words with the lists of all languages, on the device, and then offers help lines. Case,
accents and apostrophes do not matter ("dont").

- `clear` counts at once ("want to die"), `unclear` only the second time within 7 days ("cant go on").
  When in doubt: `unclear`. A `clear` phrase inside a longer `unclear` one is unclear.
- `not` lists what does not count: figures of speech, quotes, the past, other people.
  - `live in/with` rules out a phrase it overlaps ("want to live in Spain"), unless the phrase holds all of it.
  - `he said I …` rules out a phrase right after it, `… of laughter` one right before it.
  - `… in the film …` rules out its part of the sentence, up to the next comma.
  - Nothing reaches across a comma, except before a joining word ("that", "že", "aby", "či", "ako", "keby", "čo", ...). Text in quotation marks never counts.
- `filler` lists words that may stand between the words of a phrase ("I really just want to die").
- `a/b` is a choice of words, `*` any one word, `*ing` any word with that ending.
- Fixtures: `clear`, `unclear` and `none` sentences with the level they must get, and `missed`, serious
  ones the list does not catch. Write them as people write, do not copy the list.

## Slovak wording (2026-12-15)

`locales/sk.json` is written natively. It speaks to adults and kids with "ty", in the generic
masculine where Slovak grammar needs a gender ("vyskúšal si"); advice for someone close
fits a woman and a man on both sides: no "on", "ho", "mu" or "ich" for the person and no
gendered form of the reader ("Povedz, čo zaznelo", not "čo si počul"). Labels that would need a gendered adjective or
participle ("milovaný/á") are short gender-free phrases instead. Where no 1:1 word
exists, the label is the nearest native word and the gloss carries the nuance:

| Concept | EN | SK | Note |
|---|---|---|---|
| `worry` | Worry | Obavy | plural is the natural form; "starosti" is an alias |
| `resentment` | Resentment | Zatrpknutosť | "krivda" is the wrong done, "zášť" too hostile; both are aliases |
| `grief` | Grief | Žiaľ | "smútok" also covers mourning; žiaľ marks the deep, long one |
| `embarrassment` | Embarrassment | Rozpaky | "trápnosť" describes the situation, not the emotion |
| `inadequacy` | Not good enough | Nestačím | "nie som dosť dobrý" is gendered; "menejcennosť" is too heavy |
| `anticipation` | Anticipation | Tešenie sa | "očakávanie" is neutral and can be anxious |
| `awe` | Awe | Úžas | úžas also means amazement; the gloss adds the feeling of being small |
| `acceptance` | Acceptance | Zmierenie | "prijatie" would clash with `felt_accepted` |
| `nostalgia` | Nostalgia | Clivota | native word for the sweet ache; "nostalgia" is an alias |
| `ambivalence` | Ambivalence | Rozpoltenosť | native word, no loan |
| `felt_loved` | Loved | Ľúbia ma | gender-free; "ľúbiť" is warmer than "milovať" |
| `felt_accepted` | Accepted | Patrím sem | belonging, gender-free |
| `felt_heard` | Heard | Vypočuli ma | gender-free |
| `felt_safe` | Safe | V bezpečí | gender-free |
| `felt_rejected` | Rejected | Odmietli ma | gender-free |
| `felt_overlooked` | Overlooked | Prehliadli ma | gender-free |
| `felt_misunderstood` | Misunderstood | Nerozumejú mi | gender-free |
| `betrayed` | Betrayed | Zradili ma | gender-free |
| body states | Content, Rested, Tired, Hungry, Overloaded, Restless | Spokojnosť, Oddýchnuté, Únava, Hlad, Zahltenie, Nepokoj v tele | nouns instead of gendered adjectives |
| blend `sublime` | Sublime | Posvätná hrôza | the Slovak idiom for wonder mixed with fear |
| blend `spur` | Spur | Hnací motor | "ostroha" is not used figuratively |

## Help

`help.<topic>` holds one markdown page per topic (`how`, `system`, `mixed`, `city`,
`what_now`, `questions`, `kids`, `sharing`, `data`, `language`). Allowed subset, checked
by `npm test`: a `# ` title on the first line, `##`/`###` headings, paragraphs,
`- ` and `1. ` lists, `**bold**`, `*italic*` and links to `#/...` or `https://...`. No HTML, code, tables or quotes.
The five universal questions (`help.questions`) follow the question graph's root order:
pleasant, energy, direction (toward, against, away, missing), control, focus and time.
