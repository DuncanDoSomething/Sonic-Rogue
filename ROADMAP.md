# Roadmap

## Done
- [x] Turn-based battles with move animations, crits, misses and battle speed settings
- [x] Boost meter (max 6), with an ultimate per character from level 25 (was 30)
- [x] Stat stages for ATK, DEF, SPD and accuracy (-6 to +6)
- [x] Speed / Fly / Power types
- [x] Nine zones from Sonic Advance 2 and 3, with zone effects
- [x] Zone bosses and Chaos Emeralds
- [x] Team of three with switching, KOs and Exp. Share
- [x] Rivals that unlock characters and can join your team
- [x] Shop with prices that scale per zone
- [x] Sonic Advance 2-style intro, music and sound effects
- [x] Passives for every character, plus unique ultimate effects
- [x] Stuns, team heals and moves that change your own stats
- [x] Character kit screen (I) in battle and character select
- [x] Ultimate cut-ins and animations, impact effects and hit-stop
- [x] Pause menu, KOs that last until the zone boss, Revive item
- [x] Test mode (?test) with battle hotkeys
- [x] Layered idles, smooth Sonic and Amy idles, attack flow (run-ups, knockback, landings) and upgraded move animations
- [x] Shop rebalance: percentage heals, two-item bag
- [x] Auto-save after every wave, Save & Quit in the pause menu and Continue on the title screen
- [x] Reward revamp: five rarity tiers, buffs, level-ups, Move Chip, PokéRogue-style money curve (see [docs/design/rewards.md](docs/design/rewards.md))
- [x] Balance pass: faster Sonic, stronger Knuckles (Fired Up), free items (1 per fight), heals for any teammate, flat-or-percent heals, better boss rewards
- [x] Boss recovery: a full heal after every boss (KOs too), plus 3+ Boost after waves 20/40/60/80 (until Dec 2026 zone bosses only patched up to 50%)
- [x] Random zone order per run (fixed start, shuffled mid / mid-late / end groups)
- [x] Sonic-style battle HUD: ring counter, bag and buff icons on screen with hover info, Boost in the party menu and during rewards
- [x] How to Play by topic, a guided practice fight with Tails, and one-time tips (can be turned off)
- [x] Unit tests, end-to-end tests and automatic deploys
- [x] Shadow as a playable character (Chaos Spear, Chaos Control, Super Shadow ultimate, Ultimate Lifeform passive)
- [x] Main bosses every 20 waves: Dr. Eggman in X-Zone / XX, rarely Shadow instead (unlocks him), PokéRogue-style boss shields
- [x] Balance pass: enemies scale per zone, more (and later stronger) rivals, full EXP for everyone who fought, Shadow nerfs
- [x] Toss items from your bag, voice lines for Shadow, spin balls for Knuckles and Shadow
- [x] Chaos Emeralds give the bench +5% EXP each; Eggman's Egg Mobile gets a random type
- [x] New animations for every team move (1 Boost and 2-3 Boost), Amy and Shadow buffs
- [x] Cream rework: Chao Attack (Cheese as a weapon), cheaper Chao Cheer with +1 Boost, Chao Blessing revives and powers up the team
- [x] Balance simulation (`npm run sim`) and a balance pass from it: Glove Punch stuns once per fight, Sonic dodges and has more HP, Amy is sturdier and keeps her ATK raises, Shadow's Ultimate Lifeform, Iron Fists only from above half HP, stronger 1-Boost moves
- [x] Rival update: 2 shields, a trick per rival, never the same rival twice in a row
- [x] Enemy variety: every badnik plays differently (Hard Shell, Charge with an intent icon, Spikes, Piggy Bank, poison, freeze, Boost drain, stat drops, first strike), Shell Tank's Shell Up, and elites with a random trait (Armored, Enraged, Regenerating, Swift)
- [x] Badniks that make you react, from Sonic Advance 1: Kiki's bomb counts down, Mirror bounces hits back every other turn, Slot steals your rings and flies off. Badniks have 1.3x HP and 1.5x ATK so they are a real threat
- [x] Type advantage arrow next to your type, a toss-item button in the reward screen, and a calmer kit screen (a short list, details for the line under your cursor)
- [x] Route choices: after Leaf Forest you pick the next zone, one Calm and one Wild
- [x] The Sonic Factory hub instead of the world map: walk around as Sonic (SA3 movement and animations) and jump into a monitor
- [x] Phones and tablets: the music pauses when you switch to another app or tab
- [x] Training in the Sonic Factory (the red pipe): buy moves for a fixed price in rings, or with tickets, instead of getting them as rewards; rarer rewards are less rare
- [x] Classic mode ends at wave 90: Super Egg Robo Z as the final boss (6 shields, 3 phases that change its type, a broken head in the last phase), the Sonic Advance 3 ending art with a short team chat, and a PokéRogue-style run summary after a win or a game over

## Next
- [ ] Villain gauntlet on waves 81-89 before Super Egg Robo Z (Metal Sonic, Chaos, ...), more main bosses with boss charms
- [ ] Endless mode after beating classic
- [ ] More enemy patterns: status moves for Eggman and rivals, minibosses with phases
- [ ] Team ultimates
- [ ] Rouge as a second legendary
- [ ] More badniks from Sonic Advance 1, 2 and 3, with unique enemies per zone
- [ ] Minibosses and a unique boss per zone
- [x] Rings: a rank for every wave (S / A / B / C) on a Sonic Rush-style meter, paid out per zone in a "GOT THROUGH" tally before the Sonic Factory, the Ring Bank (10% interest), and fixed prices like gold in Slay the Spire; click the meter (or P) for the SCORE window with every rank and your ranks this zone
- [x] Tails has a new victory animation (spin, then thumbs up), built from Duncan's GIF with `tools/build_gif_anim.py`, his feet in the same spot as in his idle (back foot on the line)
- [x] Start relic in the Sonic Factory: Tails waves next to the Sonic Rush goal ring, you pick while the hub stays visible, the ring is collected and he flies off; the old start screen is gone (see [docs/design/hub.md](docs/design/hub.md))
- [x] The training opens after zone 1 (the chao tells you), and a ticket shows on TRAIN and the pipe
- [x] Playtest feedback (19 Dec 2026): a pause menu in the Sonic Factory, and Continue puts you back where you quit (the Factory or the fight); team moves break through boss shields; a boss's DEF stops at +2; the zone's music plays on after its boss; Calm zones no longer heal (every boss does); GACHAPOP chip, WILD! under the zone chip; a clearer Ring Bank and Emerl tip; fixes for SS ranks after Continue, the zone-choice arrows, many SS ranks on GOT THROUGH and keys during it
- [x] Silver joins the game: unlocked by beating the final boss (no rival yet), with a real cutscene for all six of his team moves; the old AI world map is gone
- [x] Fixes after going live (20 Dec 2026): the WILD x1.5 on GOT THROUGH is a tab above RANK BONUS (it ran over the numbers); Shovel Claw only digs up a Health Ring with room in your bag; Shadow's Chaos Spear uses his full hit, also past a KO
- [x] Playtest feedback (20 Dec 2026): every team move with Cream also gives +50% damage for 4 turns; Z/Enter and X/Esc for the talks in the Sonic Factory; NOT ENOUGH RINGS in the training; Silver's own lines in the ending; everyone stands on the grass in the Leaf Forest cutscenes
- [x] Super Sonic and Super Shadow dodge 70% (was 50%), plus the Speed Set's +15%
- [x] Duncan's list (21 Dec 2026): ultimates at level 25; three tickets in the training, green (Attack), purple (Move 1 and 2, a new rare reward) and gold (ultimate), always shown at the top (0 when you have none); with a ticket and enough rings a small window asks how you pay; Eggman's bosses are called after their machine (Egg Hammer Tank II, not Dr. Eggman); the Exp Share only comes from Emerl on wave 5, 50% right away, and losing to Emerl ends the run; the two EXP Charms became one reward, EXP Share Up (+25% for the bench, twice)
- [x] First-time help after a beginner playtest: the practice fight is offered on your first GAME START, new Tails tips (your card, low HP, passives, zone rank, duo targets, TEAM ULT, relic sets), the hub's control hints stay until you move, and PLAY AGAIN on the game over screen
- [ ] Walk around the Sonic Factory as your team leader (SA3 has Tails, Knuckles, Amy and Cream; their own moves first)
- [ ] Rings, still ideas: selling items and relics, something exciting in the shop after a wave (see [docs/design/rings.md](docs/design/rings.md))
- [ ] Special Stage (Sonic 2 and 3): with enough rings at a Star Post, a bonus stage for a Chaos Emerald; later, maybe as an event
- [ ] Every enemy feels unique, like in Slay the Spire 2 (next version): you walk in, see its signature move, and know at once what this fight asks and what you can't do. Today only the rival fights feel like that (study of other games and first ideas: [docs/design/enemy-study.md](docs/design/enemy-study.md), the Eggman fights decided on 21 Dec 2026, with the Hyper Eggrobo as the second part of the final boss, and first kits for the rest: [docs/design/enemy-kits.md](docs/design/enemy-kits.md))
- [x] Short dialogue before and after rival fights (per rival and per character on the field, with Sonic Battle portraits)

- [ ] EXP changes: an EXP reward and level caps
- [ ] Balance pass, after the unique enemy kits: the sim player wins 45% of its runs, the goal is 5-10%. Until 17 Dec it was 7.6%; the shield rule, cheaper levels and the training made it easier ([docs/design/difficulty.md](docs/design/difficulty.md))

- [ ] More characters to walk around with in the Sonic Factory, and more to do there (Tails' Workshop and other ideas in [docs/design/shop.md](docs/design/shop.md))

## Later
- [ ] Chao Garden with eggs to work towards
- [ ] Point cost for picking your team
- [ ] Mobile testing and polish
