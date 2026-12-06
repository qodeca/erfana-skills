We turned off the nightly rebuild last Tuesday, and nobody noticed for three days.

That was the point. The job had run every night since 2021, took 47 minutes, and rebuilt an index that only two reports still read. Marta found it while chasing a disk alert – she was not looking for it. We asked the two report owners, moved their queries to the live tables, and deleted the job.

I am not sure this generalises. The rebuild was cheap, old, and unloved, which made it easy to kill. The billing export is none of those things, and it is next on the list. I expect that one to hurt.

Moreover, a caution for anyone copying us: check who reads the output before you check who owns the job. The owner had left in 2023.
