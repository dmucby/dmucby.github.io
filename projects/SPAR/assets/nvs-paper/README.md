# RGB panels from the paper

These two triplets come from the camera-ready figure `fig/render_Crop.pdf` (SHA-256 `ac81d47b926e81003697b0290268c9335f678e770e3d8ef961c7d425097ba311`). The three columns are the RGB image from the row labeled *WildRayZer + LSeg*, the SPAR RGB image, and the observed target. LSeg supplies semantics, not a second RGB baseline. The target is an observed image with transient content, not a clean-background annotation.

| File | D-RE10K clip | Target frame | Position in paper figure |
| --- | --- | --- | --- |
| `arched-window-room.png` | `1xir-scuXSc_clip0014` | 8 | left scene, third target |
| `bright-living-room.png` | `Ls1haizxVPM_clip0003` | 16 | right scene, sixth target |

The images are lossless extracts from the embedded RGB strips, without the figure's annotations, rescaling, or additional sharpening. Each GT panel independently matched its source frame when compared with the 456 archived target images. These are the paper's reported examples, not reruns of the separate interactive two-view protocol.
