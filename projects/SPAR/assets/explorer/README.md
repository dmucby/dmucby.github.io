# Featured comparisons

These examples illustrate input motion masks, not average benchmark performance. We checked both annotated inputs of all 76 local clips, excluded empty foreground annotations from selection, and required a raw SPAR mask IoU of at least 0.75 on each input and a positive mean static-region RGB PSNR difference across six targets. Good input masks do not guarantee ghost-free novel views: the garden path is one such example.

| Scene | Source clip | SPAR mask IoU (input 1 / 2) | WildRayZer mask IoU (input 1 / 2) |
| --- | --- | --- | --- |
| Indoor pool | `NopMmeiQt04_clip0059` | 0.846 / 0.860 | 0.742 / 0.774 |
| Sunlit living room | `BICbJxqjuyc_clip0023` | 0.838 / 0.895 | 0.300 / 0.445 |
| Brick hallway | `6B0ieZl8p-8_clip0018` | 0.761 / 0.829 | 0.695 / 0.807 |
| Garden path | `LlDpLUYqqXk_clip0035` | 0.784 / 0.791 | 0.765 / 0.722 |

For this comparison only, both archived foreground predictions are thresholded at 0.5 (SPAR: 8-bit value >= 128; WildRayZer: floating-point value > 0.5) against the same binary annotation. The orange overlays instead show continuous probabilities at the same opacity for both models. Ground truth uses that same color and opacity on binary positives. Neither method's prediction is replaced with ground truth or refined with SAM2.

Both methods use the same two input images, six reference views and interpolation fractions, but estimate their own cameras. The six targets are views 1, 30, 59, 88, 117 and 146 in each trajectory. Intermediate views have no corresponding ground-truth scores.

For RGB and comparison playback, a single 24 fps stream packs WildRayZer on the left and SPAR on the right, each at its original 256 x 256 resolution. The viewer falls back to the image sheets when this playback mode is unsupported. Stepping, scrubbing, and semantic queries use the original frame sheets. Semantic overlays show predicted labels, not annotations. Query maps contain three channels from a softmax over all 24 prompts; the camera sketch uses SPAR's estimated poses and intrinsics.
