# Polish text

Read this before working on a text written in Polish. Polish prose is judged by Polish norms – the plain-language standard „Prosty język – ustandaryzowane zasady” (2024; Jasnopis, Fundacja Języka Polskiego, and the universities of Szczecin, Poznań, and Warsaw), and the rules of the Polish civil service – not by English rules translated. Research on machine-written Polish is thin, so the patterns below rest partly on those standards and on editorial judgment; where a native-speaking author disagrees with a change, the author is right.

The pattern families in `tells.md` apply in Polish as they do in English: missing particulars, announcements, manufactured contrast, reflex triplets, even rhythm, closing summaries, unnamed authorities. What differs is listed here.

## What marks machine-sounding and office-sounding Polish

- **Nominal style.** Chains of verbal nouns and genitives where a verb belongs. This is the main marker.
  - „W celu dokonania weryfikacji poprawności danych prosimy o przesłanie dokumentów.” → „Prosimy o przesłanie dokumentów, abyśmy mogli sprawdzić, czy dane są poprawne.”
  - „dokonać oceny” → „ocenić”; „w celu złożenia” → „aby złożyć”.
- **Participle openers** in -ąc, -wszy, -łszy: „Nawiązując do…”, „Mając na uwadze…”. They sound official, and model output carries the English trailing -ing clause into Polish this way („…, podkreślając znaczenie…”). Recast as a full clause. A participle clause must share its subject with the main clause; a rewrite never creates the dangling form („Idąc na spacer, spadła mi czapka”).
- **Impersonal forms** that hide the actor: „podjęto”, „wykonano”, „zaleca się”. Say who: „zdecydowaliśmy”, „zalecamy”. Keep the impersonal form where the actor is unknown or beside the point.
- **Calques from English.** „na koniec dnia” (koniec końców, ostatecznie), „adresować problem” (zająć się problemem), „dedykowany dla” (przeznaczony dla), „zaparkować temat” (odłożyć temat). Use judgment: some loans have settled in the author's trade and stay.
- **Emphasis verbs and importance nouns** used as filler: „warto podkreślić”, „należy pamiętać”, „odgrywa kluczową rolę”, „kluczowe znaczenie”. A 34-language study (Juzek, 2026, arXiv:2605.25358) found this family overused by models in Polish as in English. Cut the frame and state the fact.
- **Bookish and office words**: „iż”, „bowiem”, „niniejszym informuję”, „w przedmiotowej sprawie”, „w dniu dzisiejszym”. Replace with the everyday word.
- **Capital letters on each word of a heading.** An error in Polish, not a style. Headings are protected in files, so report it instead of changing it.

## What is different from English

- **The dash is native.** Polish prose uses the spaced dash (–) often and correctly. Do not treat it as a pattern; look only at overuse within one passage.
- **Form of address belongs to the author.** Ty, Pan/Pani, and Państwo set the relationship with the reader. Keep the form the text uses, and keep it consistent. Never switch it to fit a voice. In a letter or an email the courtesy forms keep their capital letter (Pan, Pani, Państwo, Ty, Twój). A past-tense form shows gender („zrobiłeś”, „zrobiłam”): never recast a sentence into a form that makes you guess the reader's or the author's gender – keep the text's form, or use one without gender.
- **Typography.** Polish quotation marks („ ”), the decimal comma, and Polish date and number formats stay as the text has them.
- **Inflection.** Replacing one word can force changes in case, gender, and number around it. Re-read each edited sentence for agreement, and for its commas: a Polish comma follows grammar, so a recast clause with „że”, „który”, „aby”, or „ponieważ” needs its comma checked.
- **Sentence length.** The Polish standard suggests sentences of up to 20 words and one thought per sentence, and adds that a 19-word sentence is not always better than a 21-word one. Treat the number as a prompt to look, not a limit.
- **Contractions do not exist**, so informality in the personal voice comes from word choice, direct address, and shorter clauses.
- **Verbs over nouns** is the single most useful rule: a Polish text reads as human when it has more verbs than verbal nouns.

## The voices in Polish

- **Business formal:** the form of address and the sender's person as the text has them („przesyłam” stays singular, „prześlemy” stays plural), no office formulas.
- **Consulting:** conclusion first, „zalecamy” or „rekomendujemy”, whichever the author uses, with its reason, figures with units; no „należy zauważyć, że”.
- **Technical:** the form the documentation already uses – imperative („Kliknij”, „Uruchom”) or infinitive – kept consistent; product and interface names exactly as on screen, including English names that the product does not translate.
- **Personal:** first person, everyday vocabulary, the author's own turns of phrase kept.
- **Explanatory:** the form of address the text already uses, a term explained at its first use, a comparison opened with „to tak, jakby” or „podobnie jak”; no „po prostu” and no „jak wiadomo”.

## Common sense

The Polish standard closes with a rule worth keeping in full: the passive is sometimes needed, not every participle should go, and a rule applied without judgment makes text worse. The same holds for everything in this file.
