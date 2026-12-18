# Thilogic · FPS Shooter · Klassen Editor

Buildless HTML/ES modules, hosted by the existing GitHub Pages site.
Entry: `/fps-shooter/`; editor: `/fps-shooter/klassen-editor/`.

Revision 9 removes the separate weapon workbench and all surrounding-arrow
dropdowns. The original green/gold loadout page is the sole editing surface.
Clicking a weapon card expands a class-filtered weapon list beneath that row.
Clicking a small attachment tile expands its actual options in the same row;
selection applies immediately and stays in that list. No route/page change,
modal editor or canvas reparenting occurs. Escape or Schließen collapses it.

Each option is bound to the explicit primary/secondary owner, current weapon
and field; hovering/focusing the other weapon only changes the preview. Only
available actual variants can be applied (M4 RDO-01; other variants are marked
in preparation and disabled). Trigger is pistol-only, and Magazin retains the
existing ammo key. Both saved weapon selections and storage schema 2 persist.
One shared 3D renderer remains on the right, with a fixed camera until the
explicit 3D ansehen button. The separate red-dot view and iron replacement stay.
No model geometry/material/texture or game logic is modified.

Trigger is exclusive to the pistol class, replacing stock there. Pistol-class
members have neither stock nor foregrip in the compact grid, inline options or
current loadout. All other classes keep stock and foregrip and have no Trigger
upgrade field. This policy uses class membership and applies to future models.
Other classes have six categories; pistols have five. Existing saved names,
IDs, weapons and RDO selections survive normalization across R2/R3 category sets.
Base-model geometry is unchanged.

`weaponClasses` in data.js defines the class membership independently of saved
loadouts. The class-category normalization remains compatible with legacy selections. The
renderer redraws only when model, equipment or camera changes; it has
no permanent animation loop. `workbench.css` is scoped to the editor so the
FPS Shooter landing page keeps its existing appearance.

Five existing game-art weapons: M4, MP5, P17, Kar and DoubleField. Equipment
categories: optic, grip/frame, magazine and barrel; plus foregrip/stock for
non-pistols, or the exclusive Trigger category for pistols.
Only M4/RDO-01 is currently an additional selectable attachment. Other variants
are explicitly planned and cannot be equipped. No fabricated gameplay stats.

The RDO preview replaces both iron-sight mesh groups, preserves the existing
mount and camera anchors, and uses the centered 1.5x inspection marker.
It is a visual editor; game hit detection and hand animations are separate work.

Named two-weapon classes use `thilogic.fps.loadouts.v2`; drafts use
`thilogic.fps.loadout-draft.v2`. Old `thilogic.fps.classes.v1` /
`thilogic.fps.draft.v1` data is read as a migration fallback and left untouched.
Legacy weapon/attachments become the primary slot and P17 initializes the
secondary slot. Names, IDs and RDO selections survive. No accounts, server-side
saves or analytics.
Changing weapons resets incompatible attachments. Loaded storage is validated.

`assets/PROVENANCE.json` binds each web model to the original source hash.
Only embedded display textures were reduced/re-encoded for web delivery.
All geometry accessor bytes, materials, nodes and transforms remain unchanged.
Original Blender/GLB sources and their sealed packages were not edited.
The editable native source models are retained in the existing weapon projects.

Own game art: LicenseRef-User-Commissioned. Three.js 0.180.0 is vendored with its
MIT license in `assets/vendor/THREE-LICENSE.txt`. No remote scripts or fonts.
