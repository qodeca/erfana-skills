# Faults that make a text hard for its reader

The second half of the diagnosis. `tells.md` asks whether a sentence gives the reader something; this file asks whether the reader the user named can take it in. A text can be free of every pattern in `tells.md` and still fail here: a careful report written by an expert for experts, then handed to a director who reads English as a second language, is the usual case.

Judge every fault against the named reader, never against readers in general. A term that needs explaining for a non-technical director is the right word for an engineer. When the user's answer does not say what the reader knows, take the reader the text itself seems to assume and say so in the diagnosis.

A sentence that is a finding in both files counts once. Each fault carries a strength, on the same scale as `tells.md`:

- **Strong** – one sighting justifies an edit.
- **Weak** – it counts only when three or more weak faults sit in one paragraph, or when the same one appears three or more times in the text.

## 1. The fact is where the reader will not look

- **A key fact or a doubt inside brackets** (strong): the number that carries the finding, or the "inferred" that limits it, sits in a parenthesis. Readers skip brackets, and second-language readers skip them first. Brackets inside brackets are strong for any reader. Fix: give the fact its own clause or sentence. A doubt stays attached to the claim it limits.
- **A pointer in place of the content** (weak): "see section 1.3", "as above", or a run of reference numbers where the sentence should say the thing. Fix: say the thing in a few words and keep the pointer after it.

## 2. Shorthand

Notes the writer understands and the reader has to decode.

- **A missing verb or subject** (strong): "Status: open, owner unknown, fix pending."
- **A bare number** (strong): a figure with no noun saying what it counts – "had 406, plus 3 since".
- **A count the reader must work out** (strong): "all but 387 of 825". Fix: state it the direct way with the same figures – "387 of the 825 accounts do not" – and never compute a figure the text does not give. A sum, a difference, or a percentage that the text lacks is a new figure: ask the author for it or leave it out.
- **Private codes and labels** (strong when never explained in the text): "Pre", "Post", "Annex only". Fix: the words they stand for, if the text gives them; otherwise a gap to ask about.

> Before: MFA now compulsory for all but 387 of 825 active accounts (inferred from sign-in records).
> After: MFA is now compulsory, but 387 of the 825 active accounts do not have it. This is inferred from the sign-in records.

The repair says nothing the original did not: no "most", no worked-out figure, and no explanation of MFA, which only the explanatory voice may add.

## 3. Words the reader does not have

- **A term this reader may not know, with no explanation** (strong for a reader new to the subject; not a fault for an expert). Fix: the explanation the text gives elsewhere, moved to the first use.
- **A term explained after it is used** (strong for a reader new to the subject): the reader meets "firewall" in one sentence and learns what it is two sentences later, or in a later section. Fix: explain it at its first use – in the same sentence if a few words do it, otherwise in a short sentence just before. Do not move every explanation to the top of the section: a block of definitions ahead of the findings is worse than one explanation that comes a sentence late. A term that first appears in a table or a heading is explained in the first sentence of prose that follows. If the text gives none: for a general term, the explanatory voice may add a short one (see `voices.md`); in every other voice, and for any term that belongs to the author's own organisation or product, it is a gap to ask about.
- **Several names for one thing** (strong for a reader new to the subject or reading in a second language): "the payment server", "the back-office server", and "the checkout server" for one machine. Fix: one name, the one the text defines or uses most. When you cannot tell from the text that two names mean one thing, ask; merging two things that are in fact different changes a fact.
- **Idioms and figures of speech** (strong for a second-language reader or a text that will be translated; weak otherwise): "sits behind", "ramp up", "fill in the picture". Fix: the literal phrase.
- **Noun strings** (weak): three or more nouns in a row – "server access review process owner". Fix: unpack with a verb and small words.

## 4. Facts without the thread

- **Facts with no joins** (strong across a section): each sentence states one fact and nothing says how it relates to the one before – no "because", "so", "but", or "this means". The reader gets evidence and has to build the argument alone. Fix: join the facts with the relation the text states, there or elsewhere. Where the text states none, a plain "and" or "also" is safe; a cause, a result, or a contrast that the original does not state is a new claim – ask the author for it or leave the sentences apart.
- **A finding with no consequence for the reader** (weak): what was found, with nothing on why it matters to this reader. Fix: bring the consequence next to the finding if the text states it anywhere. If it does not, that is a gap to ask about; a consequence is a fact about the subject and is never supplied by the editor.
- **Too much packed into one sentence** (weak): a semicolon chain, or a sentence that makes the reader hold several figures and conditions before its verb arrives. Fix: split where the thought turns, and keep the joining word at the split.
- **The same opening, sentence after sentence** (strong when three or more sentences in a paragraph open with the same subject or the same word – "SCC IT has also … SCC IT has also … SCC IT also"). Fix: join the sentences that share the subject into one, with "and" or a list of what that subject did, or open some with what was done rather than who did it. Never add "also" to make the joins.
- **A run of short sentences** (strong when four or more sentences in a row each carry one fact and none is joined to the next). Fix: join two or three of them where the facts belong together, with the relation the text states, so that the paragraph has long and short sentences again. This is the commonest fault of a rewrite for a second-language reader: such a reader is helped by clear sentences, not by short ones.
- **Hedges stacked on one claim, or one caution repeated** (weak): "in our assessment … appears to … counsel should confirm" on a single point. Fix: one hedge for each real doubt, stated once, at the claim it limits. Never remove the last one.

No sentence-length target belongs in this file. A short sentence is not an easy sentence: a text cut into short sentences with the joins removed is harder to read than the long sentences it replaced, because the reader has lost the logic that held the facts together.

## 5. Report, do not fix

Some faults are real and are not an editor's to repair. Name them in the account and leave the text alone:

- **More detail than this reader needs** – counts, system names, command names, log dates in a text for decision-makers. Cutting or moving it removes facts, which only the author may do.
- **The wrong order for this reader** – the decision at the end, the background first. The order of sections stays; say what you would move.
- **A text that needs a different document** – a register of findings handed to a reader who needs the story. Say so plainly.

## Not faults

Do not edit for any of these alone:

- a long sentence that reads easily because its parts are joined by their logic;
- a technical term in a text for readers who use that term;
- formal vocabulary, the passive voice, or a careful hedge that states a real doubt;
- a bracket that holds a reference, a unit, or an abbreviation at first use;
- a list, where the items are parallel and separate.

## Substitutes to check for after the rewrite

Repairing one fault tends to produce its neighbour. Before the rewrite goes to the checker, look for:

- every sentence made short, with the linking words gone – a rewrite whose sentence lengths are more alike than the original's has this fault, even if no single sentence is wrong;
- three or more sentences in a paragraph that now open the same way;
- a definition placed after the term it explains, a sentence that carries both a finding and a definition, or a block of definitions gathered ahead of the findings;
- a word that claims more than the original – "still", "only", "shows", "must", "proves" – put in to make a sentence read more firmly;
- a "because", "so", or "therefore" that the original does not support;
- a figure you worked out that the text never gave;
- an idiom or a figure of speech that you put in yourself – a comparison the explanatory voice allows, marked as one and in literal everyday words, is not this;
- a term explained at every use instead of at the first one;
- two names merged that the text never said were one thing;
- a doubt that left the sentence together with its brackets.
