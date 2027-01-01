# Contributing

Thank you for reading the texts. You can comment on them or change them; no code is needed.

This repository mirrors the `content/` folder of the app's repository, where every change is
made. Issues are welcome. A pull request is not merged here: the maintainer applies it in the
app's repository, keeping you as its author, it comes back through the mirror, and the pull
request is then closed.

## Suggest a change

Open an [issue](https://github.com/atiris/feeltuner-content/issues/new/choose): "Bug" or "Feature idea" for the app, "Comment on a
text" for advice, scenarios and articles, "Translation" for a wording or a new language. Say
which text, what is wrong and what you would write instead.

## Edit a file

1. Fork the repository and change the file; the README says how to add a scenario, an
   article, a question category or an activity, and describes the head every idea has (for whom, when, an intro).
2. Run `npm test` (Node 24 or newer, nothing to install). It checks every reference, every
   key in English and Slovak, the markdown subset and the scenario test histories, and prints
   what to fix. The same check runs on every pull request.
3. Open a pull request. Say why the change helps; for a new scenario add the sources. It is
   applied in the app's repository and arrives here through the mirror.

## Rules for the texts

- **English is required.** Every text exists in English and Slovak; if you write only one,
  say so in the pull request and the other is added before it is merged.
- **Slovak is written natively**, not translated word by word. It speaks to the reader with
  "ty", in the generic masculine where grammar needs a gender; labels that would need a
  gendered word are short gender-free phrases (see "Slovak wording" in the README).
- **Kind and plain.** Short sentences, no diagnosis, no blame, nothing that tells a person
  what they must feel. Advice is a small next step, not a cure.
- **Sources for scenarios and articles.** A support scenario names its research basis in
  `sources`, an article in its last section: a title, an `https://` link and the day you last
  checked it (`YYYY-MM-DD`). Prefer guidelines and reviews over single studies.
- **Fictional data only.** Test histories (`scenarios/fixtures/`) describe invented people.

## License

The texts are [CC BY 4.0](LICENSE). By opening a pull request you agree that your
contribution is published under the same license, and that you wrote it yourself or may
share it.
