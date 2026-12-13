# Rollout of the new ticket validators

Brennvik Trams, January to October 2027

## In short

We put new validators on all 96 trams: 40 long ones with 6 each and 56 short ones with 4 each, 464 in total. With 24 spares we order 488. One long tram from Harbour is the pilot in March. The series begins on Monday 5 April in Harbour and Hill at the same time, moves to North on Monday 10 May, and ends in the night of Thursday 3 June. The week from 7 June is the reserve. The new card goes on sale on Monday 21 June, and the old system goes off on Thursday 30 September.

The total is 500,962 EUR with the contingency.

## The files

| File | What for |
|---|---|
| `schedule.csv` | Crews, depots and trams, week by week |
| `stock.csv` | Deliveries and fitted validators |
| `training.csv` | The 18 training sessions |
| `budget.csv` | All costs |
| `roles.md` | Who does what, and who is on duty in which depot |
| `risks.md` | What can go wrong |
| `tickets.md` | Passengers, ticket machines and kiosks |

`facts.md` is the basis for all of them.

## Milestones

| Date | What | Who |
|---|---|---|
| Mon 15 Feb | Batch 1 arrives, 10 validators for the pilot | Tuva |
| Tue 2 Mar | The pilot tram is fitted in the night | Ingrid |
| Wed 3 Mar | First day of the pilot, driven by our trainers | Elif |
| Thu 4 Mar | Inspection by the accessibility office | Astrid |
| 16 to 25 Mar | Training for Harbour and Hill | Elif, Rasmus |
| Thu 25 Mar | Approval by the city, after 15 working days | Astrid |
| Mon 5 Apr | First night of the series in Harbour and Hill | Ingrid, Joram |
| Tue 20 Apr | Letter to the kiosks | Mirja |
| 27 Apr to 4 May | Training for North | Elif, Rasmus |
| Wed 5 May | Last night in Harbour | Ingrid |
| Mon 10 May | Last night in Hill, first night in North | Joram, Sigrid |
| Tue 18 May | Passengers are told about the end of the ten-ride ticket | Mirja |
| Thu 3 Jun | Last night in North, all 96 trams are done | Sigrid |
| 7 to 11 Jun | Reserve week, nothing is planned | Astrid |
| 14 to 20 Jun | Festival, no work on trams | |
| Sun 20 Jun | Last day of the ten-ride ticket in the machines | Mirja |
| Mon 21 Jun | The new card goes on sale | Mirja |
| Thu 30 Sep | The old system goes off at the end of the day | Anton |
| Fri 1 Oct | The dealer can collect the old validators | Anton |

If the approval is not there on 25 March, no crew starts. Astrid gives the start signal in writing.

## Order of the depots

Harbour and Hill have one bay each, so each gets one crew: crew 1 works in Harbour, crew 2 in Hill. Harbour is done on 5 May, and crew 1 goes to North on Monday 10 May. Crew 2 fits the last long tram in Hill in that night and follows on Tuesday. North has two bays, so both crews can work there side by side.

In Harbour the long trams come first, so line 7 is complete after the third week. In Hill the short ones come first.

There are four fitting nights a week, Monday to Thursday. Thursday 6 May and Monday 17 May are public holidays and stay free. This makes 67 crew nights for the series and one for the pilot.

## A fitting night

1. The depot puts the trams for the night into the bays by 22:00. It is one long tram or two short ones for each crew, so never more than four trams in one night.
2. The electrician of the depot switches off the power of the tram and stays until the crew has finished.
3. The crew takes the old validators off, fits the new ones and puts their numbers on the list of the tram.
4. From 4:00 the crew tries each validator with a test ticket, one from the old system and one new card.
5. If all work, the tram goes out as usual. If one fails, the lead on duty decides whether the tram goes. `roles.md` has the duty for every week.
6. The old validators go to our store and stay there until the old system is off.

A tram that stays in is replaced by one from the depot's reserve. It comes back into the bay in the next free night, at the latest in the reserve week.

## Validators

The workshop tests each batch before the first piece of it goes onto a tram. This takes the five working days after the delivery. Four batches arrive between 15 February and 7 May. `stock.csv` shows for each week that we have more than the crews need; during the series, the lowest point until the middle of May is 98 pieces at the end of April. After the last tram there are 24 left, which are the spares that we need.

## Training

Each session has 12 places. Harbour needs 5 sessions, Hill 6 and North 7. They take place on Tuesdays, Wednesdays and Thursdays at 10:00 and 14:00. All sessions are in the four weeks before the first night of the series in the depot. Who misses a session gets a place in a later one, and does not drive a converted tram until then.

## Costs

| | EUR |
|---|---:|
| All items in `budget.csv` | 455,420 |
| Contingency, 10% | 45,542 |
| **Total** | **500,962** |
| Limit | 505,000 |
| Left | 4,038 |

The crews and the electrician are paid per night, as in the schedule. The money for the old validators is not in the budget, because it goes to the city. Only Astrid can release money from the contingency.

## Weekly report

Every Friday from 9 April to 4 June, Anton sends Astrid three numbers: trams converted, validators that failed, and tested validators in stock. The depots give him the first two from the lists of the trams, the workshop the third.
