# Thilogic · FPS Shooter · Klassen Editor

Buildless HTML/ES modules, hosted by the existing GitHub Pages site.
Entry: `/fps-shooter/`; editor: `/fps-shooter/klassen-editor/`.

Workbench revision 4: weapon classes are selected across the top. The left
sidebar only lists members of the selected class (currently one existing model
per class). Editing uses a fixed camera: mouse orbit, pan, wheel zoom, keyboard
camera controls and side switching are locked. The explicit `3D ansehen` button
opens free inspection and hides callouts/dropdowns. Returning restores the
fixed edit pose; Escape also returns to editing. Resizing re-frames safely.

Trigger is exclusive to the pistol class, replacing stock there. Pistol-class
members have neither stock nor foregrip in the HUD, dropdown DOM, overview or
current loadout. All other classes keep stock and foregrip and have no Trigger
upgrade field. This policy uses class membership and applies to future models.
Other classes have six categories; pistols have five. Existing saved names,
IDs, weapons and RDO selections survive normalization across R2/R3 category sets.
Base-model geometry is unchanged.

`weaponClasses` in data.js defines the class membership independently of saved
loadouts. The previous browser storage schema/keys remain compatible. The
renderer projects cached source-part anchors only when a view changes; it has
no permanent animation loop. `workbench.css` is scoped to the editor so the
FPS Shooter landing page keeps its existing appearance.

Five existing game-art weapons: M4, MP5, P17, Kar and DoubleField. Equipment
categories: optic, grip/frame, ammunition and barrel; plus foregrip/stock for
non-pistols, or the exclusive Trigger category for pistols.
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
