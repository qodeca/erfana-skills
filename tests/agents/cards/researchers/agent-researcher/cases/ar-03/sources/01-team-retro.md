# Retro: six weeks of quarantining flaky tests

Publisher: Harbor Tools team blog, team.harbortools.example.org
Date: 2026-03-14

One team, one repository, six weeks. We quarantined any test that failed and then passed on retry three times in a week. Red builds on main went from 21 to 11 over the period. We did not have a control group and other fixes landed at the same time, so we cannot say how much of the drop came from quarantine. Treat this as our experience, not a rule.
