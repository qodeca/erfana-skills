# Patterns of machine-sounding text

What to look for in the first half of the diagnosis, and what to do about each pattern; the second half, whether the named reader can take the text in, is in `reader-fit.md`. The families run from the most durable and most damaging to the least: content first, single words last. Word habits change with every model generation; the structural habits have held since 2023.

Each pattern carries a strength:

- **Strong** – one sighting justifies an edit.
- **Weak** – common in good human writing too. It counts only when three or more weak patterns sit in one paragraph, or when the same one appears three or more times in the document. Where a mark below says "in a cluster", "in a run", "repeated", "as a habit", or "as a tone", it means the same number: three or more.

Read a pattern against the genre. A list of three in a speech, a contrast in an argument with a real opponent, a summary at the end of a long report: these are choices, not faults. The question is always whether the sentence gives this reader something.

## 1. Nothing underneath

The costliest family: fluent sentences with no fact in them. Readers who know machine text name this first, and density of information predicts a "this is filler" verdict better than any stylistic feature.

- **No particulars** (strong). Category words where a name, number, date, or example belongs; nothing a reader could picture. Fix: use the particular if the text or the author supplies it. If neither does, it is a gap to ask about – never fill it yourself.
- **Inflated significance** (strong). Every fact "marks a pivotal moment" or "reflects a broader shift". Fix: state what happened and stop.
- **One point restated** (strong). The same claim in the opening, in each section, and in the close. Fix: say it once, where it does the most work.
- **Explanation that explains nothing** (strong). A sentence in the shape of a mechanism with no mechanism in it. Fix: say how it works, or say plainly that the text does not cover it.
- **Unpaid setup** (weak). A promise of something to come that never arrives. Fix: deliver or cut.

> Before: The migration significantly improved performance and marked an important step in the platform's evolution.
> After (the text gives the figures elsewhere): The migration cut median page load from 4.1 to 1.3 seconds.
> After (no figures anywhere, author skipped the question): The migration significantly improved performance.

## 2. Staging instead of stating

The sentence announces that something is coming instead of saying it.

- **Announcements** (strong in a cluster, weak alone): "Let's break this down", "In this section we will look at", "Here's the thing".
- **Importance flags** (strong when repeated): "It is worth noting that", "this matters because", "the key point here is". Fix: delete the flag; if the fact was worth noting, it still is.
- **Question, then answer** (weak): "The result? A faster build." Fix: state the result.
- **Opening that clears its throat** (strong): a first sentence about the modern world, the pace of change, or the importance of the topic. Fix: open with the claim, the problem, or the request.
- **Reveal framing** (weak): "But here is the surprising part." Fix: say the surprising part.

> Before: It is important to note that, when it comes to onboarding, there is one factor that matters most. That factor? Time to first commit.
> After: Time to first commit matters most in onboarding.

## 3. Formula sentences

Sentence shapes used because they sound finished, not because the content has that shape.

- **Manufactured contrast** (strong when nobody holds the first view): "It's not about X, it's about Y", "not just X but Y". Fix: state Y with its evidence. Keep the contrast when the reader really believes X.
- **The same contrast reversed** (strong when it stands in for a manufactured contrast or repeats): "Y rather than X", "less like X and more like Y", "not simply X". This is what a model writes when told to avoid the first form. A rewrite must not turn one into the other. One "rather than" between two real options is ordinary English and stays.
- **Reflex triplets** (weak): three adjectives, three nouns, three clauses, again and again. Fix: count the real items – often one or two, sometimes four.
- **"No X. No Y. Just Z."** (strong).
- **Fragments for drama** (weak alone, strong as a habit): "He shipped it. On a Friday. Alone." Fix: one ordinary sentence.
- **Quotable closing line** (strong when most paragraphs have one): an aphorism that restates the paragraph. Fix: end on the last fact.
- **False range** (weak): "from strategy to execution to culture". Fix: name what is covered.

> Before: This isn't just a tooling change – it's a shift in how the team thinks. Faster reviews. Fewer handoffs. Real ownership.
> After (the author described the change when asked): The change moves code review into the same tool as planning, so a reviewer no longer hands the change to a second person to merge.
> After (the author skipped the question): The tooling change brought faster reviews, fewer handoffs, and real ownership.

## 4. The dense, noun-heavy register

The most measured difference between model and human prose, and the one that survives "sound more human" instructions. Models pack meaning into nouns and trailing clauses; people use subjects that act and verbs that say what they did.

- **Trailing -ing clause** (strong when it adds commentary): ", highlighting the need for", ", making it easier to", ", underscoring the importance of". Fix: cut the clause; if it holds a real point, give it its own sentence.
- **Verbs turned into nouns** (weak alone, strong in a run): "the implementation of", "conduct an evaluation of", "provide support for". Fix: restore the verb and name who does it.
- **Avoiding "is" and "has"** (weak): "serves as", "stands as", "functions as", "boasts", "features". Fix: is, are, has.
- **Paired nouns and adjectives** (weak): "clear and concise", "growth and innovation", pair after pair. Fix: keep the one that carries meaning.
- **Abstract subject** (weak): the sentence is about "the process" or "the approach", with nobody in it. Fix: put the actor in the subject where there is one.

The passive voice is not in this family. Models use it less than people do, and it is the right choice when the actor is unknown, beside the point, or newer to the reader than the thing acted on.

> Before: The implementation of the new review process resulted in a reduction of cycle time, enabling faster delivery of features to customers.
> After: The new review process cut cycle time, so features reach customers faster.

## 5. Borrowed authority and safe balance

- **Unnamed sources** (strong): "experts say", "studies show", "industry reports". Fix: the name and the finding if the text has them; otherwise a gap, or cut the claim.
- **Stacked hedges** (weak): "may potentially", "could arguably be seen as". Fix: one hedge, at the claim that is really uncertain, saying what the doubt is. Do not delete a hedge that carries real doubt – that raises the strength of the claim, which the keep list forbids.
- **A counterpoint for every point** (strong as a habit): each benefit paired with a challenge, conclusion "it depends". Fix: if the author's position is in the text, lead with it. If it is not, that is a gap to ask about.
- **No-cost promise** (weak): "without sacrificing quality". Fix: name the real trade-off if the text holds one.
- **Unearned praise and uplift** (weak alone, strong as a tone): everything is exciting, robust, powerful; bad news is softened. Fix: the fact behind the adjective, or nothing. Let a negative finding read as negative.
- **Caution about the text's own sources** (weak): "while details are not widely documented". Fix: say once what is known and what is not.

## 6. Shape applied by rule

- **Even rhythm** (weak alone, strong across a page): sentences of near-equal length, paragraphs of near-equal size, each opening the same way. Fix: let length follow the thought – a short paragraph for a single point, a long sentence for a connected one. Do not fix it by scattering fragments.
- **Paragraph that ends by restating itself** (strong as a habit). Fix: delete the last sentence and see whether anything is lost.
- **Closing summary** (strong in a short text, acceptable in a long report that readers enter at the end). Fix: end on the last real point or the next step.
- **"Challenges and outlook" ending** (strong): "Despite these challenges, the future looks bright." Fix: remove the formula; keep any real challenge the text names.
- **Formal connector at each sentence start** (weak): Additionally, Furthermore, Moreover. Fix: drop it, or write the real relation – because, so, but.
- **Varying a term for elegance** (weak, strong in technical text): the dashboard, the interface, the portal for one thing. Fix: one name per thing – after the check in `reader-fit.md` that the names do mean one thing.

## 7. Formatting applied by rule

Only for prose the skill is rewriting; a file's own structure and headings are protected.

- **An argument cut into bullets** (strong): reasoning whose force is in the "because", broken into fragments. Fix: write the paragraph. Keep lists for items that are parallel and separate.
- **Bold scattered through prose** (weak) and **bold-label bullets** (weak): "**Speed:** it is fast." Fix: prose, or a plain list.
- **Decoration** (strong outside chat): emoji as bullets, arrows in place of words, Markdown marks left in a document that is not Markdown.

## 8. Leftovers from a chat

All strong. Each is also a reason to look at the nearby text for a fact the line was hedging.

- Openers addressed to a user: praise for the question, "Certainly!", "Of course!".
- Closing offers: "I hope this helps", "Let me know if you would like".
- Notes to the person who asked: "Here is a draft you can adapt".
- Unfilled placeholders: a bracketed note to a writer, an empty source. A gap to ask about; the note itself is left as it is if the author skips. A template variable is not a placeholder.
- Lines about being a model or about a knowledge cut-off.
- Broken reference marks and tracking parameters in links. Report them; do not repair links.

## 9. Habits of current models

Newer models dropped most of the famous 2023 habits and picked up others. Treat this family as the fastest to age. All weak, except a term coined in the text and never explained, which is strong.

- **Dense paragraphs**: long sentences, few breaks, semicolons joining what should be two sentences.
- **Terms and abbreviations coined in the text** and then used as if the reader knew them.
- **Mannered phrasing**: a metaphor or flourish where a literal phrase exists ("earns its keep" for "is useful").
- **Calm filler**: adverbs and adjectives of quiet emphasis – see the dated list.
- **A wrap-up coda after the natural ending.**

## Not signs

Do not edit for any of these alone, and never tell the user they show that a machine wrote the text:

- the passive voice;
- a dash, a semicolon, or curly quotation marks;
- one "marker" word;
- correct grammar and spelling, or formal and learned vocabulary;
- transition words used where the logic needs them;
- a mix of casual and formal register.

Careful writers, writers schooled in formal English, and people writing in a second language produce all of them. The skill reports "patterns worth editing", never a verdict on who wrote the text.

## Substitutes to check for after the rewrite

Suppressing one habit tends to produce its neighbour. Before the rewrite goes to the checker, look for:

- a manufactured contrast that became "rather than";
- dashes that all became semicolons, or all became commas and full stops;
- flagged words swapped for synonyms that say as little;
- flat rhythm "fixed" with dramatic fragments;
- every list of three cut to two;
- every sentence made short and declarative;
- an idiom or a figure of speech put in where the original was literal, other than a comparison the explanatory voice allows;
- hedges removed where the doubt was real.

## Never add

The rewrite takes things out and says things straight. It does not put these in:

- a personal experience, reaction, or opinion the author did not give;
- a specific – number, name, date, example – from anywhere but the text or the author's answers;
- a cause, a result, or a contrast that joins facts the text left apart, or a figure worked out from its figures;
- stakes, urgency, or controversy the original did not have;
- slang, jokes, or deliberate errors to seem informal;
- first-person asides in a voice that does not use them.

One exception: the explanatory voice may add the two kinds of explanation that `voices.md` allows, within the limits set there. Nothing else on this list is relaxed in any voice.
