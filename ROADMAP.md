# Roadmap

## Done
- [x] Turn-based battles with move animations, crits, misses and battle speed settings
- [x] Boost meter (max 6), with an ultimate per character from level 30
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
- [x] Boss recovery: 50% patch-up after zone bosses, full heal and 3+ Boost after waves 20/40/60/80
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
- [x] Classic mode ends at wave 90: Super Egg Robo Z as the final boss (6 shields, 3 phases that change its type, a broken head in the last phase), the Sonic Advance 3 ending art with a short team chat, and a PokéRogue-style run summary after a win or a game over

## Next
- [ ] Villain gauntlet on waves 81-89 before Super Egg Robo Z (Metal Sonic, Chaos, ...), more main bosses with boss charms
- [ ] Endless mode after beating classic
- [ ] More enemy patterns: status moves for Eggman and rivals, minibosses with phases
- [ ] Team ultimates
- [ ] Rouge as a second legendary
- [ ] More badniks from Sonic Advance 1, 2 and 3, with unique enemies per zone
- [ ] Minibosses and a unique boss per zone
- [x] Short dialogue before and after rival fights (per rival and per character on the field, with Sonic Battle portraits)

- [ ] EXP changes: an EXP reward and level caps
- [ ] Balance pass after the reward revamp: price growth and enemy damage

- [ ] A shop in the Sonic Factory (the red pipe; ideas in [docs/design/shop.md](docs/design/shop.md)), and more characters to walk around with

## Later
- [ ] Chao Garden with eggs to work towards
- [ ] Point cost for picking your team
- [ ] Mobile testing and polish
