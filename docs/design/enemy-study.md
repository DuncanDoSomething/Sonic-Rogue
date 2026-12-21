# Enemy design study (20 Dec 2026)

Duncan's goal for the next version: **every enemy feels unique, like in Slay the Spire 2.** You walk into a fight, you see the enemy's signature move, and you know at once what this fight asks of you and what you can't do. Today only the rival fights feel like that. Duncan studies StS2 himself; this doc collects what other games do well, and what it could mean for us. Nothing here is decided: it's a menu to pick from. The balance pass comes after the new kits ([difficulty.md](difficulty.md)).

## Why our fights feel the same

What we have: every badnik has a rhythm of 2-3 moves, the "!" before a Charge Up, traits (Hard Shell, Spikes, Mirror Shine, Ring Thief, Bomb Toss, Piggy Bank, Shell Up) and counter traits (Lock-On, Hardening, Steady, Quick, and for rivals and bosses Crit Armor, Null Field, Boost Jammer, Anti-Heal, Enrage). See [difficulty.md](difficulty.md).

Why that still feels the same:

- **Most traits change a number, not your choice.** Hard Shell halves the first hit, Hardening adds DEF. Your best move stays "hit it with your strongest move".
- **Fights are 1-3 turns** (on purpose). A rule that needs 4 turns to matter never shows up.
- **You can't see what's coming,** except the "!". On 11 Dec 2026 we decided on no intent icons, like PokéRogue. In Slay the Spire, seeing the next move is exactly what turns a fight into a puzzle.

## A frame for studying an enemy

For every enemy you study, write down four things:

1. **The question:** what does this fight ask of you? ("Are you fast enough?", "Can you stop playing Skills?")
2. **The read:** how do you see it coming? An intent, an animation, a counter, how it looks.
3. **The answer:** what beats it? And does more than one build have an answer?
4. **The length:** how many turns does the question last? For us it has to matter within 1-3 turns.

Plus one rule from StS2 (below): **it has to fit in one sentence.**

## The games

### Slay the Spire (1)

- **Intents:** every enemy shows its next action: an attack with its damage, block, a buff, a debuff, or "unknown". You plan your turn around it. Intents grew out of playtesting in Early Access.
- **Each enemy punishes one habit:**
  - **Gremlin Nob** gets stronger every time you play a Skill. You have to stop defending.
  - **Lagavulin** sleeps for a few turns with lots of armour, unless you hit it, and then drains your Strength and Dexterity. You choose: set up while it sleeps, or wake it now.
  - **Time Eater** ends your turn after every 12 cards you play. It punishes decks that play many cards.
  - **Awakened One** gets stronger whenever you play a Power, and comes back once in a second form.
  - **Transient** hits harder every turn but leaves after 5 turns: survive it or kill it.
  - **Book of Stabbing** stabs once more every time it attacks: a fight that punishes being slow.
  - **Sentries** come in threes and take turns: one stuffs useless cards in your deck, the next attacks. Which one do you kill first?
- **Lesson:** one hook per enemy, and the hook is about **what you do**, not a bigger number.

### Slay the Spire 2 (Early Access since 5 March 2026)

- Reviewers say the new enemies **react more** instead of following fixed patterns you memorise.
- **Afflictions:** enemies put a bad effect on your cards. One example makes you lose 1 energy every time you play that card. The enemy changes **your** tools, not just your HP.
- **The Doormaker** (Act 3 boss) kept vanishing behind doors you had to break, and switched between phases that took away what you played or stopped your draw. Players hated it. Mega Crit removed it in patch 0.105.0, because it was "over the complexity threshold" they want.
- **Lesson:** unique, but **readable**. A boss that switches off your whole deck feels unfair, not interesting. One clear rule per enemy, two at most for a boss.

### Into the Breach

- Every enemy shows **exactly** where it will hit at the end of your turn. You have the whole turn to answer: kill it, block it, or push it so it hits another enemy or nothing.
- The enemies themselves are simple (shoot in a line, hit the tile in front). The fun is in the perfect information plus tools that **change** the enemy's plan.
- **Lesson:** a telegraph + a way to mess with it = a puzzle every turn. We already have tools for this: stun, SPD order, switching, Tails' Sabotage, Sonic dodging.

### Sea of Stars

- When an enemy prepares a big attack, **locks** appear above it: a row of damage-type icons and a turn counter. Hit it with those types before the counter runs out and the attack is cancelled; break some of the locks and it gets weaker.
- **Lesson:** this fits us almost one-to-one. Our Charge Up already has the "!" and a turn of warning. With two or three type locks (SPEED, FLY, POWER, CHAOS), **who you have on the field and which move you pick** suddenly matter every fight. Team building gets a reason too: bring different types.

### Balatro (boss blinds) and Hearthstone's Dungeon Run

- Every boss blind in Balatro has **one rule** you see before it starts: The Needle gives you only one hand, The Psychic only accepts hands of five cards, The Club turns off all clubs, The Hook throws away two random cards after every hand.
- Dungeon Run (Hearthstone, 2017) did the same with bosses: every boss had its own hero power or passive that **was** the fight.
- **Lesson:** one sentence on a card = a whole different fight. Cheap to build, easy to read, lots of variety. Our counter traits (Boost Jammer, Null Field, Anti-Heal) already are such rules, but they sit in a small purple icon. For rivals and zone bosses they could be **the headline**: a banner at the start ("This fight: your moves cost 1 more Boost").

### Darkest Dungeon

- Bosses change **your team**, not just your HP: the Siren charms one of your heroes, who then fights for her; the Hag puts a hero in her cauldron, and you have to hit her hard to get them out.
- Enemies also stand in a front and back row, so **who you hit** matters.
- **Lesson:** our team of three, switching and duo battles are a perfect board for this: an enemy that grabs your Boost, locks a teammate on the bench, or forces a switch.

### Monster Train and Wildfrost

- **Monster Train:** enemies carry short keywords (Armor, Spikes, Multistrike, Sweep, Quick) that tell you at a glance what to do. A boss that reaches the top floor turns **Relentless** and keeps attacking until it falls, or your Pyre does.
- **Wildfrost:** every enemy shows a **counter**: it attacks when the counter hits 0. Snow holds the counter back.
- **Lesson:** a countdown is the friendliest possible intent, and it suits a GBA look. We already count down on the Bomb Toss and Ring Thief icons. "BOOM IN 2" on a badnik is a whole fight in two words.

### Mario & Luigi and Paper Mario

- Turn-based, but every enemy attack has a **tell** you learn to read, and you counter it with a well-timed jump or hammer.
- The enemy's **body** tells you what works: you can't jump on a spiky enemy, and the hammer can't reach a flying one.
- **Lesson:** very Sonic. In the platformers you read a badnik by its look: spikes on top means don't jump on it. If a badnik's sprite shows its rule, players learn it without reading.

### Sonic Mania and Sonic Advance (bosses)

- No two Mania bosses play the same, and the rule fits the zone: Chemical Plant Act 2 even ends in a round of Puyo Puyo (Mean Bean Machine). The Advance bosses have clear patterns with a safe moment to hit.
- **Lesson:** tie the rule to the zone. We already have zone effects (Mirror Ice, Frostbite, the wind, Wrong Notes); bosses and badniks could play **with** them.

## A toolbox of patterns

| Pattern | The question | Seen in | A Sonic Rogue version |
|---|---|---|---|
| Telegraph | Get ready for the big one | StS intents, Into the Breach | The "!" shows what is coming and how hard |
| Punish a habit | Can you stop doing X? | Gremlin Nob, Time Eater | A badnik that reflects Boost moves; one that grows when you use your strongest move |
| Countdown | Kill it in time, or survive it | Wildfrost, Transient | "BOOM IN 2": it explodes on your team unless it goes down first |
| Break the charge | Use the right types | Sea of Stars locks | Charge Up shows two type locks; hit those types and it falls over |
| Sleep and wake | When do you start? | Lagavulin | A badnik that hides (Mogu underground); only POWER reaches it, it pops up every 2 turns |
| Rule of the fight | Play differently | Balatro boss blinds, Dungeon Run | A banner at the start of a rival or boss fight with its one rule |
| Board change | Protect or rescue | Darkest Dungeon | Grabs a teammate's Boost, blocks a switch, bombs your bench |
| Escalation | Be fast | Book of Stabbing, Relentless | Calls in another badnik every turn it lives |
| Weak point and stance | Hit it at the right time | Mario & Luigi, Into the Breach | Claws up every other turn: contact moves get pinched, wait or use ranged moves |
| Kill order | Who goes first? | Sentries | In a duo, one badnik powers up the other while it lives |

## What it could mean for us

Ideas for the next version, for Duncan to pick from:

1. **One signature per badnik,** on top of its rhythm, readable from its card or its sprite, and it matters within 1-3 turns. Zone 1 stays simple (a walk in the park until wave 5).
2. **Show what's coming,** at least for the signature move. That goes against "no intent icons" (11 Dec 2026), so it's Duncan's call. A middle way: no icons for normal attacks, but the signature move announces itself a turn earlier, with an icon or a countdown, like the "!" today.
3. **Use our own systems as the question:** the four types (locks), SPD order (Quick), Boost (Jammer), the bench and switching, duo battles (kill order), and the zone effects.
4. **Rivals and zone bosses get a headline rule** (a banner at the start) and phases. That's a maximum of two rules, so it stays below the complexity threshold that sank the Doormaker.
5. **Every new kit goes into `sim/engine.ts` too,** or the sim stops matching the game, and the balance pass needs it.

Some first examples with badniks we already have (just ideas):

- **Rhinotank** (Leaf Forest): its Charge Up shows a SPEED lock. A SPEED hit knocks it over and cancels the Drill Ram.
- **Leon** (Leaf Forest): invisible every other turn. Normal hits miss, only moves that never miss find it, or you wait one turn.
- **Gamigami** (Leaf Forest): claws up every other turn. Contact moves get pinched for recoil; wait a turn or use a ranged move.
- **Kiki** (Leaf Forest): its bomb counts down above **your bench**. Switch that teammate in, or knock Kiki out first.
- **Mogu:** digs in. Only POWER moves reach it underground, and it pops up every 2 turns for a big hit.
- **A support badnik in duos:** while it stands, its partner has +1 ATK, so kill it first.

## Bosses (20 Dec 2026)

Duncan started the enemy work with Eggman's bosses. The full boss study (13 games, with lessons) is written out in his GDD, next to the Eggman drafts. The short version, with what [enemy-kits.md](enemy-kits.md) uses:

- **Slay the Spire 2** has 12 bosses now, one random per act. The Ceremonial Beast grows every turn until you knock it under a line, The Insatiable eats you in 4 turns unless you buy time, and the Kaiser Crab has two claws you can target. The Doormaker was replaced by Aeonglass in the 0.105.0 beta (8 May 2026): a boss that taxes your cards instead of blocking whole builds.
- **Sea of Stars:** breaking some locks weakens a big move, breaking all of them cancels it. Elder Mist's sword is a separate target. A late boss traps a hero in crystal until you break its locks.
- **Darkest Dungeon:** the Hag's cauldron holds a hero until you hit the pot hard enough. Hitting little Wilbur makes the Swine Prince rage at the whole party.
- **Sonic Advance 2 and 3** (from the SAT-R decompilations): every machine has a moment to hit it, and most get faster when they are low. You hit the Egg Hammer 3 while its hammer is down, the Egg Saucer's hand locks onto your spot and then smacks, the Aero Egg bombs faster near the end.
- **Lessons:** one rule per habit, a tax and not a ban, the machine is the tell, the last shield changes the question, parts give a choice of target, a visible clock stops stalling, and the final boss is an exam of the whole team.
- **Second look (21 Dec 2026), for Duncan's notes on the drafts:**
  - **Kaiser Crab (Slay the Spire 2):** its body can't be hit. You stand in the middle between its two claws, Crusher on the left and Rocket on the right, and the claw behind you does a back attack. One claw is tougher and lowers your stats, the other hits harder. With both claws down, it retreats. This is the model for the Hyper Eggrobo.
  - **Pokémon:** Fly takes the user out of reach for a turn, then it strikes (the Aero Egg does that to the whole team). Bide takes hits for two turns and strikes back for double, and Counter sends a physical hit back double (the Egg Bomber Tank's Return fire).
  - **Egg Bomber Tank (Sonic Advance 2):** two phases on an endless circuit. First its cannon lobs bombs at you while Eggman drives away, then the tank itself, with bombs that roll low.
  - **New lesson:** not every fight is a race. It is easy to deal a lot of damage in this game, so one machine punishes big hits (the Egg Bomber Tank) and another rewards them (the Egg Saucer).

Boss sources: [Slay the Spire wiki: bosses](https://slaythespire.wiki.gg/wiki/Bosses) and [StS2 bosses](https://slaythespire.wiki.gg/wiki/Slay_the_Spire_2:Bosses), [Kotaku on the Doormaker and Aeonglass](https://kotaku.com/slay-the-spire-2-doormaker-boss-update-aeonglass-defect-regent-buff-nerf-2000694262), [Balatro wiki: blinds](https://balatrowiki.org/w/Blinds_and_Antes), [Darkest Dungeon wiki: bosses](https://darkestdungeon.wiki.gg/wiki/Boss), [Hearthstone wiki: Dungeon Run](https://hearthstone.wiki.gg/wiki/Dungeon_Run), [Wildfrost wiki: bosses](https://wildfrostwiki.com/Bosses), [Kotaku on Sonic Mania's bosses](https://kotaku.com/sonic-manias-clever-boss-fight-twists-1798700975), the Kaiser Crab guides of [The Phrasemaker](https://thephrasemaker.com/2026/03/11/slay-the-spire-2-kaiser-crab-boss-guide/) and [All Things How](https://allthings.how/every-boss-in-slay-the-spire-2-organized-by-act-and-location/), [Sonic Retro: Egg Bomber Tank](https://info.sonicretro.org/Egg_Bomber_Tank), and the [SAT-R sa2](https://github.com/SAT-R/sa2) and [sa3](https://github.com/SAT-R/sa3) decompilations.

## Sources

- [Slay the Spire 2: all the key details (PC Gamer)](https://www.pcgamer.com/uk/games/card-games/slay-the-spire-2-guide/) and [first impressions (Dawn)](https://www.dawn.com/news/2004704): Early Access on 5 March 2026, more reactive enemies, Afflictions.
- [StS2 removes the Doormaker (GamesRadar)](https://www.gamesradar.com/games/roguelike/slay-the-spire-2-patch-hits-the-nuclear-option-deletes-doormaker-boss-countless-players-hated-he-was-over-the-complexity-threshold-of-what-we-want/) and [how the Doormaker worked (PC Gamer)](https://www.pcgamer.com/games/roguelike/slay-the-spire-2-doormaker).
- [How Slay the Spire's interface and intents came about (Nintygamer)](https://nintygamer.com/tag/slay-the-spire/) and [a review on intents as the core idea (LessWrong)](https://www.lesswrong.com/posts/MEimkSwwuRgiPaZaY/review-slay-the-spire).
- The other games come from general knowledge of how they play; check the details there when you study them.
