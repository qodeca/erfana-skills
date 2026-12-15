# Halden-QA chunking comparison - evaluation notes

Owner: retrieval team. Test split: Halden-QA test v3 (1,200 questions). Reader model unchanged across rows.

## Results

| Chunking | Exact match (%) | 95% CI (bootstrap) |
|---|---|---|
| Fixed-size, 512 tokens (baseline) | 61.4 | [58.6, 64.1] |
| Sentence window, 5 sentences | 62.9 | [60.2, 65.6] |
| Sentence window, 9 sentences | 60.8 | [58.0, 63.5] |

## Significance

Paired bootstrap over questions, 10,000 resamples: sentence window (5) minus baseline = +1.5 points, p = 0.27.
The difference is not statistically significant at the 0.05 level.
