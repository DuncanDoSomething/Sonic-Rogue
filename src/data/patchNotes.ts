// ---------------------------------------------------------------------------
// Patch notes: wat er nieuw is sinds de vorige versie op de site (PATCH NOTES op het startscherm, zie PatchNotesScene).
//
// Bij elke push naar de site: zet hier wat er in die push zit, in plaats van wat er stond, met een nieuwe `id` (dan hangt de
// NEW!-sticker weer bij iedereen aan de knop) en de datum van die dag. Een "was" is altijd wat er nu op de site staat, dus niet
// een getal van een versie ertussen. De eindbaas blijft een raadsel (Duncan, 28 dec 2026).
// Een kleine push vlak na een grote krijgt er alleen een regel bij (zo kwam de wiki op 29 dec bij de Eggman update), anders zijn de notes
// van de grote na een dag al weg. De datum staat ook onderaan elke pagina van de wiki.
// ---------------------------------------------------------------------------

/** Een getal dat veranderde: MAX HP -50% > -15%, of alleen het verschil (HP +33%). `good` = beter voor de speler (groen), anders oranje. */
export interface PatchNumber { label: string; /** korter, op het kaartje */ short?: string; was?: string; now: string; good: boolean }
/** Een nieuwe boss: groot in beeld in zijn eigen zone, en in de rij onderaan. */
export interface PatchBoss { zone: string; wave: number; name: string; text: string }
/** Een kaartje bij CHANGED, met het hoofd van een character of het icoon van een relic. */
export interface PatchCard { name: string; head?: string; relic?: string; text: string; numbers?: PatchNumber[] }
export interface PatchColumn { name: string; color: [number, number]; cards: PatchCard[] }
export interface PatchList { name: string; color: [number, number]; lines: string[] }

/** `intro`: de update in een paar zinnen, bovenaan de patch notes op de wiki (in de game staat hij niet). */
export const PATCH: { id: string; name: string; date: string; intro: string; bosses: PatchBoss[]; changed: PatchColumn[]; fixed: PatchList[] } = {
  id: 'eggman-wiki',
  name: 'EGGMAN UPDATE',
  date: '29 DEC 2026',
  intro: 'Every Eggman boss is new. Nine machines with their own rule, and a final boss like you have never seen.',
  bosses: [
    { zone: 'route99', wave: 10, name: 'EGG HAMMER 3', text: 'Charges for 2 turns, then slams your fighter for a KO. Dodge it, or stun the machine to reset the charge.' },
    { zone: 'leafforest', wave: 20, name: 'EGG HAMMER TANK II', text: 'A 2 vs 2 boss. The hammer gets stronger every turn. Knock it off, and the tank is open for 2 turns.' },
    { zone: 'sunset', wave: 40, name: 'EGG BALL NO.2', text: 'Gains SPD +1 every turn, which makes its roll stronger. Lower one of its stats to halve the damage.' },
    { zone: 'musicplant', wave: 40, name: 'EGG TOTEM', text: 'Every Boost you spend lights a disc. With 3 discs lit it strikes back right away, for 25% of your max HP.' },
    { zone: 'toy', wave: 40, name: 'EGG CUBE', text: 'Rolls to a new side every turn. Shield halves your damage, Spikes hurt you, Eggman takes 50% more.' },
    { zone: 'twinkle', wave: 60, name: 'EGG CHASER', text: 'Every hit makes you colder and can freeze you for 2 turns. Break a shield to warm up again.' },
    { zone: 'iceparadise', wave: 60, name: 'AERO EGG', text: 'Climbs out of reach, then bombs your whole team, the bench too. One Fly move knocks it down.' },
    { zone: 'hotcrater', wave: 80, name: 'EGG BOMBER TANK', text: 'The more damage you deal, the bigger the bomb it fires back. A huge one hits your whole team.' },
    { zone: 'skycanyon', wave: 80, name: 'EGG SAUCER', text: 'Its giant hand grabs someone from your bench. Break 2 shields within 2 turns, or they are KO.' },
    { zone: 'final', wave: 90, name: '???', text: 'Eggman saved his best machine for last. See it for yourself at wave 90.' },
  ],
  changed: [
    {
      name: 'HEROES', color: [0x3a9aff, 0x0a3a8a],
      cards: [
        { name: 'SILVER', head: 'silver', text: 'Fly enemies give him crit chance, not a random stat.', numbers: [{ label: 'CRIT', now: '+10%', good: true }] },
        { name: 'TAILS', head: 'tails', text: 'Can take more damage.', numbers: [{ label: 'HP', now: '+9%', good: true }, { label: 'DEF', now: '+7%', good: true }] },
        { name: 'SHADOW', head: 'shadow', text: 'Can take more damage.', numbers: [{ label: 'HP', now: '+8%', good: true }] },
      ],
    },
    {
      name: 'RELICS', color: [0x9a5aff, 0x3a1a8a],
      cards: [
        { name: 'MIMIC CHIP', relic: 'mimicChip', text: 'Copies stat raises too.', numbers: [{ label: 'MAX HP', short: 'HP', was: '-50%', now: '-15%', good: true }] },
        { name: 'EGG ENGINE', relic: 'eggEngine', text: 'Boost for your whole team.', numbers: [{ label: 'HEALING', short: 'HEAL', was: '-25%', now: '-15%', good: true }] },
        { name: 'EGG MOBILE CORE', relic: 'eggMobileCore', text: 'Bosses heal your team again.', numbers: [{ label: 'HEAL', was: '0%', now: '75%', good: true }] },
        { name: 'EMERALD REPLICA', relic: 'emeraldReplica', text: 'More damage for every emerald.', numbers: [{ label: '', was: '+8%', now: '+10%', good: true }] },
        { name: "RIVAL'S CHALLENGE", relic: 'rivalsChallenge', text: 'No extra shield for rivals.' },
      ],
    },
    {
      name: 'BALANCE', color: [0xffc030, 0x9a5a00],
      cards: [
        { name: 'WAVE 10 BOSS', head: 'eggman', text: 'Easier for a new team.', numbers: [{ label: 'HP', now: '-48%', good: true }] },
        { name: 'ZONE BOSSES', head: 'chaos0', text: 'Chaos 0, Chaos Gamma and Gemerl are tougher.', numbers: [{ label: 'HP', now: '+33%', good: false }, { label: 'ATK', now: '+15%', good: false }] },
        { name: 'BOSS SHADOW', head: 'shadow', text: 'On wave 20. After that he grows with every zone.', numbers: [{ label: 'HP', now: '-25%', good: true }, { label: 'ATK', now: '-47%', good: true }] },
        { name: 'RIVALS', head: 'emerl', text: 'Their HP and ATK now grow with every zone.', numbers: [{ label: 'HP', now: '+42%', good: false }] },
        { name: 'ENEMIES', head: 'gamma', text: 'No big move twice in a row, and weaker healing moves.' },
      ],
    },
  ],
  fixed: [
    {
      name: 'FIXES', color: [0x8a94b4, 0x2a3048],
      lines: [
        'No more freeze when a rival dodges Grab All.',
        'One key press now counts once.',
        'Super forms and Emerl keep moving.',
        'Relics also work for your partner in a 2 vs 2.',
        'Boss banners follow your battle speed.',
      ],
    },
    {
      name: 'EXTRAS', color: [0x2aa84a, 0x0a5a20],
      lines: [
        'The game has its own wiki now, see the title screen.',
        '152 effect texts are now easier to read.',
        'Press V or tap ENEMY to read the rule of a boss.',
        'You get more turns for an S rank.',
        'The EXP bar is now orange.',
        'Silver has his own icon.',
      ],
    },
  ],
};
