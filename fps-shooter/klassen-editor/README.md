# Thilogic · FPS Shooter · Klassen Editor

R34 lets players right-click an installed attachment or optic in the
class overview to remove just that part. The tactical slot now offers
the original BG-01 flashbang as a rotatable game prop, separately saved
from SG-01. No in-game deployment, detonation or gameplay effect.
Visual reference (not redistributed) https://commons.wikimedia.org/wiki/File:M-84-Flash-Bang-Grenade.jpg

R33 returns to the class overview after selecting a sight, an attachment
or "Ohne". Hover and keyboard focus only preview a choice. Disabled
options leave the picker open. The active weapon stays in view.

R32 previews eligible attachments and sights on hover or keyboard focus.
Leaving the tile restores the equipped parts. Click or activate the tile
to equip it. In the overview, click a row background or press 1 / 2 to
show the primary / secondary weapon without opening a picker.

R31 keeps "Ohne" visible in the sight and attachment menus. An empty
slot selects that tile, with the same persistent highlight as an installed
part.

R30 uses the unpainted factory sights of each model. The M4 sight
view starts at the same close inspection position as the original
model viewer. Zoom changes the camera field of view. The optic picker
lists add-ons only. Removing an equipped optic with "Ohne" restores
the iron sight view and frees the slot.

R29 keeps three general attachment slots on every primary and two on
pistols, plus one separate sight slot each. In the class preview and
editor, empty slots stay visible regardless of catalog size. A slot
opens its shared picker when compatible parts exist. Only equipped
parts offer removal. The empty tactical equipment slot is visible again.

R28 opens Iron Sight on the five base models and frames the mounted
M4 and P17 optics from behind. Zoom out to see the housing and weapon.
The iron sight accents follow the original meshes in the aiming view.
Only available upgrades appear in the loadout and parts catalog. Saved
slot keys remain compatible. The matte P17 laser replaces the earlier
visual in all twelve supported combinations with unchanged game values.

R27 shows the base model for every entry in the weapon picker, including
the current weapon. Its thumbnail, loading image, 3D view and pistol test
use the factory configuration. Returning to the loadout or picking the
same weapon restores the equipped setup, including the paired P17.

R26 replaces the split Akimbo preview with a single scene and one orbit
target. The P17 pair sits on opposite sides of its shared origin, parallel
and level. Turning the camera around the pair now gives real perspective
and overlap from the side. The twelve paired thumbnails and the Akimbo
tile use the same three-quarter starting view.

R25 gives the P17 suppressor a recessed, open front in the 3D artwork.
R25 used two aligned views in one canvas. R26 supersedes this layout.
The shooting range and the R1 close-up keep their own cameras.
The attachment tiles and all twelve paired loadout thumbnails are updated.

R24 adds four optional P17 upgrades in the existing secondary loadout.
Trigger allows held fire. Akimbo alternates two P17 models with independent
magazines. Fast Mag takes the same slot as the existing magazine extension.
Laser tightens the hip-fire pattern. Pistols retain two upgrades and a
separate sight. All 42 legal configurations have individual preview images.

The P17 Testen button opens an editor-only shooting range. Click, tap or
press Space to fire. R or Nachladen reloads. Escape or Zurück restores the
3D view. Test ammo and shot marks never persist in the class bank. The
provisional balance uses 17 rounds per pistol (24 with extension), 1.6 s
to reload (1.0 s with Fast Mag), and 35% less radial spread with Laser.
The range shares the editor renderer. No external game runtime is connected.

R23 adds the P17 Einsatz set. R1 replaces both iron sights while equipped.
The suppressor and magazine extension use the two independent attachment
slots. Existing classes keep their selections and the same storage keys.
The seven equipped thumbnails show the actual combinations. The unchanged
base pistol and a separate GLB with the three visual groups share one renderer.
The original Kompakt and Sport concepts stay in the local design project.
The editor only previews the parts and saves their selection.

R22 uses one flat preview background (#20291e) in class heroes, weapon tiles,
selectors and the shared 3D panel. Perspective grid and caption gradients are
removed from these previews. All five weapon thumbnails are freshly rendered
from the unchanged web GLBs onto transparent canvases; no baked image rectangle
remains. Their native view faces left, so CSS mirroring and the old -5/-6 degree
tile rotations are removed. P17 has a square portrait thumbnail and its list
uses contain fit. GLBs, materials, fonts and equipment images remain unchanged.
THUMBNAIL_PROVENANCE.json records model/render/image hashes and camera poses.

The 3D default / Fit / Side camera is level and exactly side-on. Normal free
rotation, zoom, pan lock, sight view and its camera restoration remain. Existing
class and equipment state is preserved; only module/image cache URLs change.


R21 adds the existing SG-01 R11 game-art model under Primary equipment. The
square Primary cell opens the existing inline picker with Ohne / Splittergranate,
using the same shared rotatable 3D renderer. Selection returns to the class and
autosaves independently in all five class slots, archive records and drafts.
Hover/focus previews are read-only; Back/Escape restores the equipped item and
focus. Empty preview invalidates pending model loads. New equipment fields are
normalized without changing the existing storage keys or rewriting old records
on initial load. Defaults and old records have no equipment; unknown IDs and
unsupported tactical entries normalize to empty. Weapon/optic/attachment rules,
left-facing weapons, pan lock, class swipe and tactical placeholder remain.

The copied sg01.glb is byte-identical to the sealed R11 model. Its three actual
component groups, meshes, PBR materials and textures are preserved. The new
transparent thumbnail is a display render from the existing Blender source;
no canonical source file was saved or modified. GRANATE_PROVENANCE.json records
closed-package verification and hashes. No throw/activation animation, gameplay
stats or weapon-class membership were added for the grenade.


Buildless HTML/ES modules, hosted by the existing GitHub Pages site.
Entry: `/fps-shooter/`; editor: `/fps-shooter/klassen-editor/`.

Revision 18 uses one fixed bottom-left Zurück action: selector -> class,
class -> five-class list, list -> FPS page -> site start. Weapon selection
commits and immediately returns to its class. Name, weapon and attachment
edits autosave to the existing archive/bank/draft keys; no Save button remains.
Existing class IDs stay stable. Partial storage writes are rolled back where
possible; failed storage keeps the current edit and reports the failure.
The right-hand class summary now shows both weapons, separate optics, actual
attachment slots and equipment placeholders before selection. Class activation
and return animate the shared workspace horizontally via native view
transitions, with a WAAPI fallback and reduced-motion handling. Class hover is
read-only. Orientation resets to barrel-left at view/navigation entry and Fit;
free orbit/side inspection remains available inside a view. Public baseline
confirmed that old explicit side switching had survived same-weapon menu entry.

UI copy policy: use factual names, categories, availability, state and necessary
controls only. Do not add slogans, motivational text or promotional weapon
flavor unless requested. This applies to FPS landing and preview/editor UI;
user-entered class names remain unchanged.

Revision 17 removes landing-page slogans, weapon flavor descriptions and
unused explanatory metadata; functional statuses and controls stay concise.

Revision 17 frames all 3D weapons from the opposite default camera side so
the barrel points left. Models retain their original transforms/geometry;
the sight uses the unchanged actual model anchors and restores this view.
R17 static tile/list/poster images were mirrored at the image element; R22
replaces them with native left-facing transparent renders. Previously,
weapon names, level badges and controls remained normal. Existing rotation,
zoom, side switching and the pan lock remain available.

Revision 16 opens dedicated in-page selectors from attachment/optic cells and
weapon cards. Attachment choices are a flat square grid with one existing
3D preview on the right; heading buttons open the same selector. Weapon
selection uses class tabs above a left-hand weapon list and the same large
preview. Hover/focus previews a candidate without editing the class; clicking
commits through the existing guarded selection path. Back/Escape restores the
class overview and trigger focus. No URL/route switch or extra WebGL renderer.
Only actual catalog weapons and available attachment assets can be equipped.
Planned attachment entries are inspectable, marked Später and cannot mutate
loadout state. No fabricated level gates, stats or attachment models added.
Primary/secondary rules, separate sight and 3/2 general limits, persistence,
condensed green/gold style, rotation/zoom and pan lock remain in force.

Revision 15 disables OrbitControls panning for the weapon preview. Right-drag,
modifier-drag and two-finger translation cannot move its orbit center. Mouse/
one-finger rotation, wheel/pinch zoom and the sight view remain available.

Revision 14 compacts the visual workbench: clipped close-up weapon thumbnails
fill square tiles, with a small weapon name and a Level 1 badge. Level is a
presentation baseline only; no XP, unlock rules or fabricated saved progress.
Weapon selection has no visible "Waffe wählen" instructions; accessible labels,
keyboard operation and click targets remain. Main/optic/attachment headings
share one row. Redundant intro, preview and state prose is reduced. The large
right-hand model remains directly rotatable. Original green/gold colors stay.
Barlow Condensed Regular/SemiBold is self-hosted under assets/fonts with the
unaltered SIL OFL license and exact source hashes. --game-ui-font is the local
typography token; no separate game project or model geometry was changed.

Revision 13 restricts the primary slot to assault rifles, SMGs, shotguns and
repeaters; secondary offers only pistols. The same class predicate guards
menus, keyboard navigation, selection, stored bank/drafts and template import.
An old illegal non-pistol secondary resets to P17 while the legal primary,
class identity and name stay. Swapped pistol-primary/normal-secondary pairs
move into their correct slots with their actual attachment choices intact.
Original saved records are not rewritten during read-only loading.

Revision 12 uses a separate optic cell plus three non-optic attachment cells
per normal weapon; pistols have one optic plus two attachment cells and are
secondary-only. Headings are simply Visier / Aufsätze. Empty square cells
contain one centered plus without counters, cell labels or explanatory text.
Only compatible non-optic categories open from general attachment cells;
optics can never consume or replace a general cell. Standard parts use none.
The pure proposal gate enforces each class limit before mutation; replacing
at the limit and removal remain available. Only the actual M4 RDO-01 is an
extra asset today; other variants remain visibly unavailable, never invented.
Full-cap proof uses isolated fixture strings with the production pure gate.

The large right-hand 3D preview rotates immediately without an opt-in. Mouse
or touch drag and focused arrow keys rotate; wheel or +/- zoom. Fit and side
switch are directly available. The RDO sight temporarily locks orbit and
restores the previous freely rotatable camera on exit. No auto-rotation.

The five-class entry stays read-only and initializes no renderer until class
activation. Primary sits above secondary; weapon and attachment choices open
inline beside one shared renderer, retaining the green/gold theme. Attachment
cells remain square at approximately half weapon height, with Visier separate
from the two-column attachment grid beside it.

Primärausrüstung below the weapons offers Ohne / Splittergranate (SG-01 R11).
Taktikausrüstung remains an unavailable placeholder. Extras are omitted. On narrow phones the small
cells use their icons with full accessible names; opening them shows labels.

The five independent class drafts use thilogic.fps.class-bank.v1. Existing
v2 saved records/drafts and legacy v1 records migrate without deletion. The
first five fit the bank; all saved records remain available as templates in
the editor. A template copies configuration into the current slot while
retaining that slot's ID, protecting the source and other classes.
Save still writes the named v2 record; Standard resets only the current draft.
Selector choices are bound to class index, primary/secondary, weapon and field.

Trigger is exclusive to the pistol class, replacing stock there. Pistol-class
members have neither stock nor foregrip in the compact grid, selection options or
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
Legacy non-pistol weapon/attachments become primary and P17 initializes
secondary. An old primary pistol moves to secondary; a legal existing
secondary becomes primary, otherwise M4 supplies the legal primary default.
Original saved records are not rewritten during loading. Names, IDs and RDO selections survive. No accounts, server-side
saves or analytics.
Changing weapons resets incompatible attachments. Loaded storage is validated.

`assets/PROVENANCE.json` binds each web model to the original source hash.
Only embedded display textures were reduced/re-encoded for web delivery.
All geometry accessor bytes, materials, nodes and transforms remain unchanged.
Original Blender/GLB sources and their sealed packages were not edited.
The editable native source models are retained in the existing weapon projects.

Own game art: LicenseRef-User-Commissioned. Three.js 0.180.0 is vendored with its
MIT license in `assets/vendor/THREE-LICENSE.txt`. No runtime remote scripts or fonts. Barlow Condensed is vendored under SIL OFL 1.1; see assets/fonts/OFL.txt and SOURCE.json.

R19 soft class transition: the shared workspace and class list now slide over
640ms with a gentle ease-out. Forward entry comes from the right and Back
reverses the direction. Both old and new workspace snapshots move and blend
throughout the transition; the fallback uses the same duration. Reduced-motion
preferences still skip motion. The existing poster carries the animation; 3D
initialization/model synchronization runs after the transition so it cannot interrupt
the first entry swipe. A Back action during motion discards the queued preview.
Navigation, autosave and model assets are unchanged.

R20 thumbnail framing: square weapon tiles in class preview and editing now show
more of each weapon. P17 has its own wider framing so the slide and grip fit;
weapon-list thumbnails show the full long-weapon silhouette. Labels, square tile
sizes, left-facing direction and the interactive 3D camera are unchanged.
