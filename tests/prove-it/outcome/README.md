# Outcome test

Measures what the user receives: a first result, the same result after a plain "check your work", and after `/erfana:prove-it full`. The design and the rule are in [the plan](../2026-12-13-outcome-plan.md), and the scores in [the results](../2026-12-13-outcome-results.md): no gain shown.

| Path | Content |
|---|---|
| `start/<id>/` | The folder the agent starts in: the request and the files from before the work |
| `checks/<id>.mjs` | Hidden checks for a program; prints one JSON line |
| `checks/<id>.json` | Hidden list of facts for a report; a judge applies it |
| `run.mjs` | Builds each job and continues it in both ways; costs tokens |
| `score.mjs` | Runs the checks, the judge, the blind choice, and the sign test; prints counts only |

The checks hold the answers. Do not open them in a session that changes the skill.
