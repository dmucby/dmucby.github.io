# Zero-shot outdoor scenes (SpatialVID)

These are extracts from Figure 5 of the [SPAR paper](https://arxiv.org/abs/2608.29177), not new model runs. The camera-ready caption is "Qualitative Results of novel view synthesis and dynamic region prediction on unbounded scenes." In `sec/experiment.tex`, lines 277-283 include `fig/new_data.pdf` and lines 308-313 identify the videos as SpatialVID and specify evaluation "without any training or fine-tuning on this dataset."

| File | Suggested display title | Figure 5 position | Original Ours / GT tile widths |
| --- | --- | --- | --- |
| `foggy-street-cyclist.webp` | Cyclist on a foggy street | Upper left | 256 / 256 px |
| `town-square.webp` | Pedestrians in a town square | Upper right | 178 / 192 px |
| `cobblestone-lane.webp` | Pedestrian on a cobblestone lane | Lower right | 334 / 332 px |

The titles describe visible content; they are not dataset IDs. Read each strip left to right: **Input** (two source RGB views), **Our Mask** (predicted dynamic regions for those inputs), **Ours** (SPAR's synthesized novel RGB view), **GT** (the observed target RGB view). No column shows semantic segmentation or a ground-truth motion mask.

**Suggested page caption:** We evaluated SPAR on outdoor videos from SpatialVID without training or fine-tuning on that dataset. Each example shows the two input views and their predicted motion masks alongside the synthesized and observed target views.

**Extraction:** The single-page source is 718.57 x 234.92 PDF points and matches `fig/new_data.pdf` in `ECCV_2026_Camera_Ready.zip` (SHA-256: `eae35b28a10f6f4105fde27d0a2e3653bf31af9373e7176c49caf2d47da9e2f1`). Rendered at 216 dpi with Poppler; all outputs are 1038 x 366 lossless WebPs. In top-left pixel coordinates, the upper crops start at (21, 0) and (1113, 0). The lower-right crop uses the same right-hand columns, combining the original header (rows [0, 45)) with scene rows [366, 687). No retouching; the original lettering in the lane image is retained.
