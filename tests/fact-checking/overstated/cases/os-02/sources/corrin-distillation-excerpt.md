# Distilling Corrin-L into a 1.3B student (excerpt, Section 4)

## 4.1 Setup

Teacher: Corrin-L (13B). Student: Corrin-S (1.3B), trained on 40B tokens of teacher-labelled code. All scores are means over five seeds; standard deviations are in Appendix B and do not exceed 0.6 points.

## 4.2 Results

| Model | Params | CodeTrail pass@1 | Median latency per sample (ms) |
|---|---|---|---|
| Corrin-L (teacher) | 13B | 48.2 | 412 |
| Corrin-S (student) | 1.3B | 45.3 | 133 |

Corrin-S retains 94% of the teacher's CodeTrail pass@1 (45.3 vs 48.2). Measured on the same accelerator and batch size, the student is 3.1 times faster at inference (median latency 133 ms vs 412 ms per sample).
