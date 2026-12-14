# Checker classes and attempt sizing

Shared by every erfana skill that proposes several attempts at one task, picks among them, or names what decides that a result is right: `prove-it`, `raise-the-bar`, `skill`, and the agent standard. The rule exists because running more attempts only helps when something can tell the attempts apart. With a checker that cannot, more attempts mostly add chances to pick a wrong one that looks right.

## Contents

- [The three classes](#the-three-classes)
- [Measure the checker before trusting it](#measure-the-checker-before-trusting-it)
- [Choosing among attempts](#choosing-among-attempts)
- [Making attempts differ](#making-attempts-differ)

## The three classes

Sort the checker first, then size the attempts to it.

| Class | What it is | Attempts | How to pick |
|---|---|---|---|
| **Exact** | An oracle that decides correctness by itself: a recomputation, a proof checker, a reference implementation, a full specification test, a compiler plus a complete test of the property | 8 to 64 | The first attempt that passes wins |
| **Strong but incomplete** | A check that catches most wrong results but not all: a project's test suite, a type checker, a linter, a schema validator | 3 to 5 | Only attempts that pass, then a second, different check on the survivors (another test set, a review against the request) |
| **Soft** | A judgement: a model acting as judge, a rubric score, a reviewer's opinion | 1 to 3 | The user picks, or a blinded judge with the selection rule below; never "the highest self-score" |

Give the class in plain words wherever attempts are proposed ("the test suite is strong but incomplete, so three attempts and a second check"). When the class is unclear, use the weaker one.

## Measure the checker before trusting it

A checker earns its class. Before relying on one for many attempts, give it planted wrong versions – a result with one defect each, made by changing a known-good result – and count how many it passes. That false-pass rate is the checker's reliability; state it next to any result the checker approved. A checker that passes planted wrong versions is soft, whatever it looks like. With zero false passes in n planted versions, the true rate is still up to about 3/n (the rule of three).

## Choosing among attempts

Select pessimistically, because the attempt that looks best to a fallible checker is often the one that fooled it:

1. Drop every attempt that fails a hard gate – a test, a build, a required check.
2. Among the rest, score each attempt by its **lowest** score across judges or checks, not the average or the best.
3. Break ties by the smallest change.

**Differential testing** turns two attempts into a checker: run both on many inputs, and every input where they disagree shows that at least one is wrong. Use it when no exact checker exists but two independent attempts do.

## Making attempts differ

Attempts from one model with one prompt tend to make the same mistake. Seed each attempt with a different direction – a different approach, a different starting file, a different reading of an ambiguous requirement – and say which direction each attempt took. Agreement among attempts from the same model is weak evidence; report it as agreement, never as confidence.
