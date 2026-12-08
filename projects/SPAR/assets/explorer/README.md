# Featured comparisons

The first interactive scene is the window-side living room from the paper teaser. The teaser's two inputs are dataset frames 0 and 19; its four SPAR RGB panels correspond to targets 3, 5, 8 and 11. The upper row of the paper teaser is LSM, not WildRayZer. No panels from that row are used as WildRayZer results. The other three interactive scenes illustrate motion masks selected from the 76-clip two-input evaluation, not average performance. The separate [paper rendering examples](../nvs-paper/README.md) show both methods next to the observed target.

| Scene | Source clip | SPAR mask IoU (input 1 / 2) | WildRayZer mask IoU (input 1 / 2) |
| --- | --- | --- | --- |
| Indoor pool | `NopMmeiQt04_clip0059` | 0.846 / 0.860 | 0.742 / 0.774 |
| Sunlit living room | `BICbJxqjuyc_clip0023` | 0.838 / 0.895 | 0.300 / 0.445 |
| Brick hallway | `6B0ieZl8p-8_clip0018` | 0.761 / 0.829 | 0.695 / 0.807 |
| Teaser living room | `ATLP4G25f_E_clip0050` | 0.510 / 0.538 | 0.527 / 0.477 |

The short RGB/semantic video in Results pairs the paper supplement's media 21 (left) and 22 (right) in their original frame order and native panel resolution: 150 frames at 24 fps. These are SPAR outputs, not a WildRayZer comparison. The interactive trajectory below is a separate two-input export.

For this comparison only, both archived foreground predictions are thresholded at 0.5 (SPAR: 8-bit value >= 128; WildRayZer: floating-point value > 0.5) against the same binary annotation. The orange overlays instead show continuous probabilities at the same opacity for both models. Ground truth uses that same color and opacity on binary positives. Neither method's prediction is replaced with ground truth or refined with SAM2.

**WildRayZer mask provenance.** The two-input explorer uses the 2-context/6-target evaluation export. The learned head returns input-view motion logits; the exporter applies one sigmoid to `predicted_input_masks` and saves `mask/pred_context_view_00.npy` and `01.npy` as foreground probabilities. We use them in source-frame order (0, 19), not the target-view files, colorized PNGs, or the pooled binary patch mask used internally for rendering. Both image halves were matched to the original center crops before overlaying. See the [model](https://github.com/UVA-Computer-Vision-Lab/wild-rayzer/blob/22a835a/model/rayzer_official_v3.py) and [exporter](https://github.com/UVA-Computer-Vision-Lab/wild-rayzer/blob/22a835a/utils/metric_utils.py). Always verify the actual input images and counts: an index filename alone is not evidence of a particular view count or checkpoint.

The [overlay manifest](wildrayzer-overlays.json) records the source and displayed asset hashes for all four scenes. The two teaser overlays match the reconstructed pixels exactly; re-encoding the three trajectory strips with the same WebP encoder reproduces the displayed bytes.

The teaser tab shows the six actual target frames (3, 5, 8, 11, 14, 16), with lossless SPAR, WildRayZer and observed RGB, and input overlays for frames 0 and 19. It does not assign an observed reference to any interpolated camera.

For the other three interactive scenes, both methods use the same two input images, six reference views and interpolation fractions, but estimate their own cameras. The six targets are views 1, 30, 59, 88, 117 and 146 in each trajectory. Intermediate views have no corresponding ground-truth scores.

For RGB and comparison playback, a single 24 fps stream packs WildRayZer on the left and SPAR on the right, each at its original 256 x 256 resolution. The viewer falls back to the image sheets when this playback mode is unsupported. Stepping, scrubbing, and semantic queries use the original frame sheets. Semantic overlays show predicted labels, not annotations. Query maps contain three channels from a softmax over all 24 prompts; the camera sketch uses SPAR's estimated poses and intrinsics.
