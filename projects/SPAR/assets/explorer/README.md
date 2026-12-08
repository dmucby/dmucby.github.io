# SPAR explorer: what the images show

Each scene uses two observations (dataset frames 0 and 19). The 146 slider positions are synthesized views along a camera path, not 146 observations of motion. The six target images (3, 5, 8, 11, 14, 16) are held out of the scene content encoder, but the pose estimator sees them.

| Scene | Source clip | Query channels, in RGB order | Input area with motion score > 0.5 (first / second) |
|---|---|---|---|
| 01 Kitchen | `IyAzhQOP_ik_clip0032` | cabinet / window / floor | 4.87% / 3.22% |
| 17 Dining room | `Cjpc9DpKgek_clip0049` | window / wall / floor | 4.07% / 4.74% |
| 20 Poolside | `G2XZBMqka54_clip0032` | swimming pool / sky / glass | 0.08% / 2.06% |

**Frame alignment.** WildRayZer (left) and SPAR (right) follow the same target order and interpolation fractions, not identical cameras: each method estimates its own poses. The archived baseline has five 30-frame segments with repeated endpoints. Dropping zero-based frames 30, 60, 90 and 120 gives 146 views; the six targets land at slider positions 1, 30, 59, 88, 117 and 146. All 6 input and 18 target reference images match across archives pixel-for-pixel. At the 18 target positions, the worst mean absolute RGB difference from each method's own archived render is 0.54 for SPAR and 2.24 for WildRayZer (upper bounds on a 0-255 scale). These are provenance checks, not reconstruction-quality scores.

**Labels and scores.** All 438 frame pairs and their colorized label maps were checked: all 90 WebP sheets reproduce byte-for-byte from source. The 256 x 256 labels are predicted full-resolution argmax IDs; the lossy display colors are not IDs. For each 64 x 64 query map, the exporter averages logits over 4 x 4 pixels; the packager applies float32 softmax across **all 24 prompts**, selects the three channels above, and rounds to 8 bits. All 5,382,144 stored channel values match exactly. The viewer upsamples them and uses square-root brightness for contrast. These are relative matches, not calibrated confidence or live text inference: poolside *glass* has a score but wins no hard-label pixels.

**Motion and cameras.** All six input overlays reproduce from raw CV-DRP predictions blended in orange at 0.78 times the motion probability, without thresholding or refinement. They are not annotations: the dining-room masks spill onto background (annotated motion covers only 0.38% / 0.49%). The camera sketch projects SPAR's estimated camera centers and four image-plane corners using its exported intrinsics and poses. All 444 frusta (2 inputs + 146 views per scene) match `track.json` within 0.05 display units per coordinate. The drawing is fitted separately per scene; it is neither metric geometry nor a record of WildRayZer's cameras.

**Kitchen film.** The silent 640 x 512 walkthrough decodes to 432 frames at 24 fps (18.00 s). It shows the two inputs (0-2.6 s; orange starts fading in at 2.2 s), their motion masks (2.6-5.5 s), the WildRayZer-left/SPAR-right wipe (5.5-11 s), predicted labels over RGB (11-14 s), then the continuous cabinet score (14-18 s). All decoded picture regions were compared to source composites: mean absolute RGB difference 1.81/255. The poster matches the opening composition. The film ends on slider view 145; view 146 is available in the explorer.

**Source artifacts** (paths relative to the corresponding export or evaluation repository):

- SPAR trajectory: `videos/<clip>/{rgb.npy,labels.npy,0000_logits.npy,0000_cameras.npz}`.
- SPAR evaluation: `experiments/test_results/wild_rayzer_e2e_v3_semantic_multiview_raw_mask/<clip>/` contains `input.png`, `pred_mask_input_*.png`, `gt_mask_input_*.png` and `gt_vs_pred_view_*.png` (reference above, prediction below).
- WildRayZer evaluation: `experiments/evaluation/test_our/rayzer_official_re10k_motion_mask_stage3_two_frame_our/<clip>/` contains `metadata.json`, `input/`, `gt/`, `rendered/` and `input_traj.mp4`.
