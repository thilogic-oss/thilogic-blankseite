# Thilogic · FPS Shooter · Klassen Editor

Buildless HTML/ES modules, hosted by the existing GitHub Pages site.
Entry: `/fps-shooter/`; editor: `/fps-shooter/klassen-editor/`.

Revision 8 follows the user's supplied BO3 layout reference while retaining
the original green/gold palette, fonts and rounded panels. A compact left
column stacks primary and secondary weapon cards with class-aware attachment
buttons beside each. Reserved equipment fields follow below. One shared 3D
renderer occupies the large right panel and moves into the existing weapon
editor when a card/tile is opened. Preview/focus switches do not alter either
saved weapon. The explicit preview button also works on touch devices.
Overview framing is larger and has no callout arrows; editing still keeps
its fixed camera and arrows, with explicit free inspection only.
Magazin retains its existing ammo storage key; persistent class schema stays 2.

Workbench revision 8 starts with a two-slot loadout overview: Hauptwaffe and
Sekundärwaffe. Each whole card opens the existing class/weapon/attachment menu
for that slot; Zur Ausrüstung returns to the overview. No weapon-class
restrictions were requested, so both slots may use any of the existing models.
Defaults are M4 / P17. Each slot stores its own attachments independently.
The overview uses existing weapon thumbnails and shows the selected weapon in
one shared 3D preview. New/reloaded/saved-class selections start at the overview.

Workbench revision 8: weapon classes are selected across the top. The left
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
loadouts. The class-category normalization remains compatible with legacy selections. The
renderer projects cached source-part anchors only when a view changes; it has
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
