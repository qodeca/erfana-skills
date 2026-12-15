# Archive storage migration

The Records team is moving the legal archive off the ageing NetVault array and onto the new object store. This note covers what moves when, and what it means for your teams.

The array went in in March 2019. It holds about 48 TB of scanned contracts, and 12 TB of that is duplicates left over from the 2021 rescanning project. The support contract with Halvorsen Systems ends on 30 September 2026; after that date, replacement disks are no longer guaranteed.

We will move the data in 3 waves:

- Wave 1, the weekend of 7-8 February 2026: the 2015-2018 contracts, about 9 TB.
- Wave 2, April 2026: the 2019-2022 contracts, about 21 TB.
- Wave 3: everything else, including the duplicate set. The duplicates are deleted only after the legal hold review, led by Marta Kowalczyk, is signed off.

After each wave we compare checksums for every file. Any batch with a mismatch rate above 0.1% is rolled back.

Disruption for users will be minimal. During each wave the archive search portal is read-only for no more than 36 minutes. Anyone who needs a document urgently can raise a service desk request under category ARC-7; the promised response time is 4 business hours.

The object store will cost EUR 71,400 a year against EUR 84,000 today, a 15% saving. It also gives us versioning and immutable retention for seven years.

The team is Ines Duarte (storage engineer), Samuel Okafor (records manager) and Tomasz Lis, who leads the project. Status updates go out every Thursday at 10:00 in the Records channel.
