# Thilogic · FPS Shooter · Klassen Editor

Buildless HTML/ES modules, hosted by the existing GitHub Pages site.
Entry: `/fps-shooter/`; editor: `/fps-shooter/klassen-editor/`.

Workbench revision 2: weapon classes are selected across the top. The left
sidebar only lists members of the selected class (currently one existing model
per class). Six native attachment dropdowns surround the larger 3D viewport.
SVG callout arrows use projected real model-part bounds or exported anchors,
and follow camera orbit, zoom and side changes. Unsupported pistol stock and
foregrip categories are disabled and have no misleading arrows. The aiming
inspection hides callouts until returning to the workbench.

`weaponClasses` in data.js defines the class membership independently of saved
loadouts. The previous browser storage schema/keys remain compatible. The
renderer projects cached source-part anchors only when a view changes; it has
no permanent animation loop. `workbench.css` is scoped to the editor so the
FPS Shooter landing page keeps its existing appearance.

Five existing game-art weapons: M4, MP5, P17, Kar and DoubleField. Six equipment
categories: optic, grip/frame, foregrip, stock, ammunition and barrel.
Only M4/RDO-01 is currently an additional selectable attachment. Other variants
are explicitly planned and cannot be equipped. No fabricated gameplay stats.

The RDO preview replaces both iron-sight mesh groups, preserves the existing
mount and camera anchors, and uses the centered 1.5x inspection marker.
It is a visual editor; game hit detection and hand animations are separate work.

Named classes are stored in browser localStorage under `thilogic.fps.classes.v1`;
the draft uses `thilogic.fps.draft.v1`. No accounts, server-side saves or analytics.
Changing weapons resets incompatible attachments. Loaded storage is validated.

`assets/PROVENANCE.json` binds each web model to the original source hash.
Only embedded display textures were reduced/re-encoded for web delivery.
All geometry accessor bytes, materials, nodes and transforms remain unchanged.
Original Blender/GLB sources and their sealed packages were not edited.
The editable native source models are retained in the existing weapon projects.

Own game art: LicenseRef-User-Commissioned. Three.js 0.180.0 is vendored with its
MIT license in `assets/vendor/THREE-LICENSE.txt`. No remote scripts or fonts.
