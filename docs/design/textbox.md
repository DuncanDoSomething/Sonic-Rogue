# Tekstvak opruimen: overzicht

Alles wat nu in het tekstvak onderin komt: 140 `say()`-regels plus 28 directe teksten (reward-scherm, foutmeldingen).
Per groep: wat er staat, hoe vaak je het ziet, en een voorstel.

**Legenda voorstel**
- **WEG**: niet meer tonen (iets anders laat het al zien).
- **POP**: kort woord boven de sprite, zoals de schade-getallen nu al (`popNumber`), bv. `CRIT!`, `ATK ▲`, `STUN`.
- **KAART**: Heroes-kaartje rechts, zoals LEVEL UP en Chao Care.
- **TOAST**: klein relic-balkje (icoon + naam + effect) dat even inschuift, de relic in je rij knippert al (`relicFlash`).
- **HOUDEN**: blijft in het tekstvak (verhaal, waarschuwing, of iets waar je op moet reageren).

---

## 1. Per aanval (de meeste spam, elke beurt)

| Tekst | Hoe vaak | Voorstel |
|---|---|---|
| A critical hit! | vaak | POP `CRIT!` (het getal is al goud) |
| It's super effective! / It's not very effective... | heel vaak | POP `SUPER!` / `RESIST` naast het getal |
| X avoided the attack! (ook Air Shoes, Sonic Speed) | vaak | POP `DODGE` (+ relic-toast bij Air Shoes) |
| X blocked the attack! | soms | POP `BLOCK` |
| Hit 3 times! | soms | POP `x3` |
| X hit back (hard)! / Lucky Swing! | soms | POP `COUNTER` / `LUCKY!` |
| X's shell took half the damage! | soms | POP `HALF` |
| The charged attack hit (twice as) hard! / X wasted its charge! | soms | POP `x2!` / `WASTED` |
| X's shield broke! / 2 shields broke at once! | elke boss-hit | WEG: de schild-balk breekt al zichtbaar (evt. POP `BREAK`) |
| Spikes / mirror / Flame Ring: -12 | soms | WEG: het rode/blauwe getal staat er al (POP-woord erbij) |
| X lost 20 HP from the effort! / gave it everything and went down! | soms | POP getal (werkt al) + WEG tekst; "went down" HOUDEN |
| X hung on with 1 HP! | zelden | POP `HUNG ON!` |
| X recovered 30 HP! / Warrior Feather | soms | POP groen `+30` |
| X drained 2 Boost from Y! | soms | POP `-2 BOOST` |
| Move was free! / Thunder Shoot hit twice as hard! | soms | POP `FREE!` / `x2!` |
| X is moving too fast to be hit! | soms | POP `TOO FAST` |

## 2. Status-effecten

| Tekst | Voorstel |
|---|---|
| X is stunned! / frozen solid! / poisoned! / shocked (+25% dmg, 2 turns) / pierced (...) | POP `STUN` / `FROZEN` / `POISON` / `SHOCK` / `PIERCE` in de status-kleur + icoontje bij de HP-box (uitleg via hover / C) |
| X is stunned/frozen and can't move! / flinched! | POP `STUNNED` boven wie zijn beurt mist (kort, beurt slaat over) |
| X is no longer pierced / shocked / Super power wore off / is free again | WEG: het icoontje verdwijnt |
| X is hurt by poison! / by the heat! | WEG: het paarse/oranje getal staat er al (POP `POISON` erbij) |
| Super power: 2 turns left | WEG: teller bij het icoontje |
| X is Steady and can't be stunned! / Air Necklace: can't be poisoned | POP `IMMUNE` (+ toast bij Air Necklace) |
| X has Super power! 100% crit, double damage for 3 turns | KAART (Shadow-moment) of HOUDEN, het is een keuze met risico |

## 3. Stats omhoog/omlaag (`changeStage`)

| Tekst | Voorstel |
|---|---|
| X's ATK rose! / sharply / fell! / won't go any higher | POP `ATK ▲` groen, `▲▲` voor sharply, `DEF ▼` rood (de stat-kleuren uit het C-scherm) |
| Power Set! / Hardening! / Chao Revival! / Null Field! (prefix) | POP + set/relic-toast |
| The team's stat changes wore off. (na elke wave) | WEG |

## 4. Relics die afgaan

Speed Shoes, Bounce Bracelet, Warrior Feather, Air Necklace, Time Stone (2x), Bubble Shield, Egg Engine, Shovel Claw, Ultimate Lifeform, Spring, Flame Ring, Null Field, Time Attack, set-bonus (Speed/Fly/Power Set), Chao Egg / Mystery Chao Egg komt uit.

Voorstel: **TOAST**, één vorm voor alle relics: klein balkje met het relic-icoon, de naam in de tier-kleur en het effect in RICH-kleuren (`+1 BOOST`, `HALF DMG`). Het tekstvak blijft leeg. De Chao Egg die uitkomt wordt een KAART (is een groot moment).

## 5. Begin van een wave

| Tekst | Voorstel |
|---|---|
| A wild X appeared! / Watch out! X appeared! / duo: two wild ... appeared! | HOUDEN (klassiek, 1 regel) |
| Go, X! / Go, X and Y! / ... fight on together! | HOUDEN of WEG (de sprite springt er al in), jouw keuze |
| Zone-effect: "Scorching Heat! All stats ..." | WEG: het zone-label staat al op de HP-box, V toont alles (eerste keer: Tails-tip) |
| Counter traits van een rival (naam: uitleg) | WEG: de rode trait-tags staan al bij de vijand, hover/C geeft de uitleg |
| Rival trait (Copycat, Head Start ...) | KAART in de rival-kleur |
| Rival is too fast / ambushed you! | KAART of HOUDEN (het is een verrassing, voelt goed als kaart) |
| Emerl / Gemerl / Tails-regels | HOUDEN (verhaal) |
| Bubble Shield / Egg Engine | TOAST (zie 4) |

## 6. Einde van een wave

| Tekst | Voorstel |
|---|---|
| X was defeated! / Enemy X was destroyed! / Rival X was defeated! | HOUDEN (1 regel) of WEG bij gewone badniks |
| X got 45 EXP and 120 rings! | KAART "RESULTS": `+45 EXP` `+120 RINGS` (ringen tellen al op in de HUD) |
| Got your 30 rings back, plus a bonus! | in diezelfde results-kaart |
| Time Attack! Won in 3 turns ... | TOAST |
| The team's stat changes wore off. | WEG |
| Exp. Share / Emerald / "All 7 collected!" | KAART (groot moment) |
| Boss-beloning: fully healed + Boost, revived, patched up | KAART "ZONE CLEAR" met de regels erop |
| Emerl wandered off / dropped something | HOUDEN (verhaal) |

## 7. Wissels, duo en team moves

| Tekst | Voorstel |
|---|---|
| Come back, X! / Go, X! / X swaps out! | HOUDEN (kort, Pokémon-gevoel) |
| X jumps in front of Y! (duo) | POP `GUARD` boven wie inspringt |
| X is down! / The whole team is down! / Run over at wave N | HOUDEN |
| Team move: "X and Y: Tornado Toss!" | WEG: de team-move-cutscene toont de naam al |
| Team move-effecten (recovered HP, gained Boost, shielded, +50% dmg, Time stopped) | POP per hero, of 1 KAART na de combo |

## 8. Wat de vijand van plan is (waarschuwingen)

Charging up (next attack 2x) · powering up (dive) · on guard · bomb about to blow · shining (hits bounce back) · hid in its shell (Tank Slam) · stole rings · flew off with your rings · Chao revived the rival · its ATK rose (eindbaas-fase).

Voorstel: **HOUDEN**, dit is info waar je op moet reageren. Eventueel extra: een rood waarschuwings-tagje boven de vijand zolang het geldt (`CHARGING`, `BOMB`), zodat je het ook na het tekstvak nog ziet.

## 9. Items en het reward-scherm

Reward-/shop-uitleg bij hover, "Bag full", "Not enough rings", "Tossed the X", "went to your bag", "used a Health Ring!", "healed 40 HP".

Voorstel: **HOUDEN** voor het reward-scherm (het tekstvak is daar de uitleg). In het gevecht: "used a X!" HOUDEN, "healed 40 HP" → POP groen `+40`.

## 10. Foutmeldingen bij een verkeerde knop

"Already used an item", "Everyone is at full HP", "doesn't run from a fight", "can't be used twice in a row", "team gauge isn't full", "Nobody on the bench can fight".

Voorstel: rood **mini-tooltipje** bij de knop die je indrukt + het error-geluidje, in plaats van het tekstvak (het menu blijft dan staan).

## 11. Verhaal en bosses

Shadow blocks the way, Dr. Eggman fled, Super Egg Robo Z-fases, "Dr. Eggman's plans are ruined", Bye X / went on their way.

Voorstel: **HOUDEN**.

---

## Samengevat

| | Aantal regels | Wordt |
|---|---|---|
| WEG | ~25 | niets (iets anders laat het al zien) |
| POP boven de sprite | ~45 | kort woord in kleur |
| TOAST (relics) | ~18 | één relic-balkje |
| KAART | ~12 | Heroes-kaartje |
| Mini-tooltip (fouten) | ~10 | rood labeltje bij de knop |
| HOUDEN | ~55 | blijft (verschijnen, wissels, waarschuwingen, verhaal, rewards) |

Gevolg: een gewone beurt heeft geen tekst meer na de aanval, alleen pops. Het tekstvak gaat over wie er komt, wie wisselt, wat de vijand van plan is en het verhaal.

## Gekozen HUD-indeling (december 2026, uit de mockups)

**Status-tags (1 status tegelijk, korte codes):** STN / FRZ / PSN / SHK / PRC met het aantal beurten (poison telt af, geen ∞).
Eerst een pop boven de sprite, daarna vliegt hij naar zijn vaste plek.
- Vijand: de tags vullen eerst de rij onder de HP-box van rechts naar links (rang, status, trait, counters);
  past de volgende niet meer, dan een nieuwe rij (6px naar links, langs de schuine rand). Met BOSS/RIVAL staat de status links daarnaast.
  Rij 1 mag tot de linkerrand (de set-kolom begint eronder).
- Jij: de status plakt rechts tegen het tabje op de onderste rij boven je box (passive, anders zone-label, anders begint hij daar zelf).

**Kortere labels** (alleen het label; de hover houdt de volle naam): HARD SHELL → SHELL, PIGGY BANK → PIGGY, BOMB TOSS → BOMBER,
MIRROR SHINE → MIRROR, RING THIEF → THIEF, BOOST DRAIN → DRAIN, FIRST STRIKE → PRIORITY, HARDENING → HARDEN.

**Zone-effect** (JOY DEF-1): chipje onder de wave-titel, links van de ringteller (niet meer op je HP-box).

**Vijand-effecten** zitten in het trait-label zelf: BOMBER 2 (bom-teller), MIRROR licht op als hij glimt, THIEF met beurten;
Chao Blessing van de vijand wordt een eigen tag in zijn stapel.

**Je buffs** (Shield, Magnet, Hammer, ...): kleine tegels onder je tas rechtsboven, met teller. Dubbele statussen
(Poisoned, Frozen, Shocked, Pierced) gaan uit de buff-lijst.

**Relic-sets**: linker kolom, altijd alle 3 (Speed / Fly / Power), 30px uit elkaar, geen frame, alleen het type-icoon met het aantal
rechtsonder: grijs + grijs icoon = nog niet actief (0-2), groen nummer = actief (3-4), goud nummer + pulserend icoon = max (5).
Hover = beide bonussen (actief in set-kleur, nog niet actief grijs met voortgang). De relic-rij bovenin blijft zoals hij was.

Mockups: `.dashtmp/mock/sheets/8` t/m `11` en `v5`-`v10`-screenshots (lokaal), code in `tools/mock/mockups.ts`.

**Ingebouwd (december 2026):** `src/scenes/callouts.ts` (callouts, tags, foutlabel, kleur-markup) en in `BattleScene`:
`callout()` / `popWord()` / `popAbove()`, `refreshStatus()` + `layoutFoeTags()`, `relicToast()`, `rivalCard()`, `expShareCard()`,
`eggCard()`, `errorTag()`, `colorize()` / `setMsg()`, de set-kolom in `refreshSetIcons()`, buffs onder de tas in `refreshHudExtras()`
en het zone-chipje in `layoutFieldTag()`. In een duo staat de status-tag naast de compacte box.
