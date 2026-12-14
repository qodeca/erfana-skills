# How much log context does root-cause analysis need?

Publisher: Reliability Notes, relnotes.example.org
Date: 2026-01-28

On 90 past incidents, giving a model only the last 200 log lines before the alert lost the line that showed the root cause in 31% of incidents. Adding the 20 lines around the first error of each fingerprint brought that down to 9%.
