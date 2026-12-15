# Kestrel-V retraining note

Test set: FieldScan defect-detection test set (4,800 images), unchanged between runs. Error rates are means over three training seeds (standard deviation 0.4 points or less).

| Model | FieldScan error rate |
|---|---|
| Kestrel-V (previous training) | 12.4% |
| Kestrel-V (new augmentation pipeline) | 5.6% |

The error rate fell by more than half on the same test set.
