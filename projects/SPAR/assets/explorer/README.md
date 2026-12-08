# Featured comparisons

These are selected examples, not benchmark averages. We ranked 76 D-RE10K clips by the difference in mean static-region PSNR across six target views, using identical reference images and static pixels for both methods, then inspected the renders. The explorer opens at a view where the difference is visible; the video includes both complete trajectories, including views where WildRayZer does better.

| Scene | Source clip | Opening view (dataset frame) | Query channels in order |
| --- | --- | --- | --- |
| Stair-rail loft | `CO0v3c4rcCA_clip0047` | 30 of 146 (5) | floor, wall, window |
| Billiards room | `9_upQytK50c_clip0025` | 88 of 146 (11) | table, counter, floor |

Both methods use the same two input images, six reference views and interpolation fractions, but estimate their own cameras. The six targets are views 1, 30, 59, 88, 117 and 146 in each trajectory. Intermediate views have no corresponding ground-truth scores.

The orange input overlays show raw CV-DRP motion probabilities without SAM2. Semantic overlays show predicted labels, not annotations. Query maps contain three channels from a softmax over all 24 prompts; the camera sketch uses SPAR's estimated poses and intrinsics.
