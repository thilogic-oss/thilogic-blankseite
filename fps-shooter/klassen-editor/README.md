# Thilogic · FPS Shooter · Klassen Editor

Buildless HTML/ES modules, hosted by the existing GitHub Pages site.
Entry: `/fps-shooter/`; editor: `/fps-shooter/klassen-editor/`.

Revision 11 gives each weapon exactly three shared upgrade places. A free
place opens all class-compatible categories inline; an occupied place can be
replaced (including changing category) or removed. Visier uses the same budget
as grip/foregrip/stock/magazine/barrel and pistol Trigger. Standard parts cost
zero places. The limit is per weapon, not shared between primary/secondary.
The central pure proposal gate rejects a fourth upgrade before mutation and
preserves the original state; swapping at the cap or removing is allowed.
Actual variant availability remains separate: only existing M4 RDO-01 is an
additional usable asset; planned variants remain disabled. Fixture-only logic
checks cover three/four-upgrade cases, not fabricated runtime attachments.
No persistence schema or model asset changes; existing class IDs/optics stay.

Revision 10 starts with five compact numbered classes. Hover/focus changes
a read-only equipment summary; only activation opens the enlarged editor.
Hover/navigation never writes storage and initializes no 3D renderer.
The editor retains direct inline weapon/attachment choices, one large preview,
the original green/gold theme, and explicit free inspection only.

Weapon fields are square; the adjacent attachment grid uses three columns and
one row of three shared square cells, approximately half the weapon height (gap excluded).
Primärausrüstung / Taktikausrüstung follow below as unavailable placeholders
for grenade / shock grenade. Extras are omitted. On narrow phones the small
cells use their icons with full accessible names; opening them shows labels.

The five independent class drafts use thilogic.fps.class-bank.v1. Existing
v2 saved records/drafts and legacy v1 records migrate without deletion. The
first five fit the bank; all saved records remain available as templates in
the editor. A template copies configuration into the current slot while
retaining that slot's ID, protecting the source and other classes.
Save still writes the named v2 record; Standard resets only the current draft.
Inline choices are bound to class index, primary/secondary, weapon and field.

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
