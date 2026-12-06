// Extra History content: honourable-mention profiles and the people behind the genre.
// Facts come from the research document plus later checks of Wikipedia, PC Gamer, Steam and Roblox trackers (figures as of Nov 2026; Roblox and Steam numbers are third-party estimates).

export interface MoreGame { name: string; maker: string; years: string; studio: string; tl: string[][]; stand: string[]; why: string; sky: string }

export const MORE_GAMES: MoreGame[] = [
  {
    name: 'Defense Grid: The Awakening', maker: 'Hidden Path Entertainment (USA)', years: '2008–2014',
    studio: 'Hidden Path was founded by veterans of earlier games, including Michael Austin, who designed Defense Grid. It was their first self-published title. Austin saw a colleague playing Desktop Tower Defense and wanted a "beer game" you could play with one hand, but with AAA polish, since the genre then lived only in mods and Flash. The game was meant for Xbox Live Arcade but became one of the early third-party hits on Steam instead (PC Gamer).',
    tl: [['8 Dec 2008', 'Launches on Steam with 20 environments.'], ['2 Sep 2009', 'Xbox Live Arcade version.'], ['Apr 2010', 'Resurgence map packs; Mac release in July.'], ['Jul 2012', 'Kickstarter for new content; the Containment expansion follows.'], ['23 Sep 2014', 'Defense Grid 2 adds multiplayer and a level editor, funded by an angel investor and published by 505 Games.']],
    stand: ['A glowing "core" you protect: enemies steal cores and carry them out, so the game tells you how you are doing at a glance.', 'Towers sit on open build areas, so you can build mazes, and the orbital laser is a one-shot emergency button.', 'Dry, cheerful AI narration and a polished 3D look that the browser games lacked.'],
    why: 'It proved a premium, polished tower defense could sell on PC. Steam owner estimates put the first game at roughly half a million to a million copies. Defense Grid 2 sold well but not well enough to justify a third game.',
    sky: 'Skyburst\'s lives are the "cores": a number you watch fall. The one-button emergency idea lives on in the free Freeze and Supply Drop abilities.',
  },
  {
    name: 'Dungeon Defenders', maker: 'Trendy Entertainment / Chromatic Games (USA)', years: '2010–2022',
    studio: 'Trendy Entertainment, based in Gainesville, Florida, built a four-week prototype called Dungeon Defence on Unreal Engine (released 4 February 2010). That became Dungeon Defenders, launched on 19 October 2011. After a troubled sequel, the studio rebranded as Chromatic Games in March 2019 under co-founder Augi Lye and raised money on Kickstarter for Dungeon Defenders: Awakened.',
    tl: [['4 Feb 2010', 'Dungeon Defence, the four-week prototype.'], ['Dec 2010', 'Mobile prequel.'], ['19 Oct 2011', 'Dungeon Defenders launches on console and PC; 250,000 sold in two weeks, 600,000 by the end of the year.'], ['2013–2017', 'Dungeon Defenders II: announced March 2013, early access from December, full release 20 June 2017.'], ['Mar 2019', 'Trendy rebrands as Chromatic Games and launches the Awakened Kickstarter.'], ['2020', 'Dungeon Defenders: Awakened.']],
    stand: ['Four-player co-op where each player is a character class with a build phase and a fight phase.', 'RPG loot and levelling: gear matters as much as tower placement.', 'Cartoon art and a hub where you equip, trade and shop between waves.'],
    why: 'It showed that "build, then fight beside your defences" could be a cooperative RPG. Friends played it for months because the loot kept changing what a good build was.',
    sky: 'Skyburst\'s heroes level as they pop, a small echo of "character growth during a defence".',
  },
  {
    name: 'GemCraft', maker: 'Game in a Bottle (Hungary)', years: '2008–2026',
    studio: 'Game in a Bottle is a one-person Hungarian studio that has spent nearly two decades on deep, brutally difficult tower defense. The series is set in a fantasy world where wizards fight a demon called The Forgotten.',
    tl: [['26 Jun 2008', 'GemCraft Chapter One: The Forgotten, a Flash game published by Armor Games.'], ['16 Apr 2009', 'GemCraft: Chapter Zero.'], ['17 Feb 2011', 'GemCraft: Labyrinth (iOS on 14 Apr 2011).'], ['4 Apr 2014', 'GemCraft: Chasing Shadows; on Steam 30 Apr 2015.'], ['10 Jan 2020', 'GemCraft: Frostborn Wrath on Steam, with 100+ battle fields.'], ['21 Oct 2026', 'GemCraft Legacy Collection brings the first three games to Steam.']],
    stand: ['Gems are the weapon: you forge them, combine two into a stronger one and socket them into towers, traps and lanterns.', 'Mana management: you spend mana to build and cast, and to level up the mana pool itself.', 'Optional "battle traits" that make a stage harder for more reward.'],
    why: 'Gem crafting gave the genre real depth long before most games had "builds". The one-developer story and the difficulty gave it a loyal, long-lived audience.',
    sky: 'The optional battle traits in GemCraft are the ancestors of Skyburst\'s round challenges: opt in to a handicap for a larger reward.',
  },
  {
    name: 'Element TD 2', maker: 'Element Studios (USA)', years: '2006–2026',
    studio: 'Brian Powers created Element TD as a Warcraft III map. Evan Hatampour took over in 2006 and carried it to Flash, StarCraft II, Dota 2 and mobile ("I\'m the only person to have done every version"). With lead designer Stuart Hwang he built Element TD 2 as a standalone game (PC Gamer).',
    tl: [['2006', 'Hatampour takes over Element TD for Warcraft III.'], ['28 Feb 2020', 'Element TD 2 enters Steam Early Access.'], ['2 Apr 2021', 'Version 1.0 release, with a 28-mission campaign.'], ['2023–2024', 'Mazing expansion and 15 new "quad element" towers, 15 years after the original map.']],
    stand: ['Six elements (fire, water, earth, nature, light, darkness) combine into dozens of towers with different upgrade paths.', 'Duel mode, co-op and a campaign.', 'A community that has been feeding the developers ideas for 15+ years.'],
    why: 'It is the clearest single line from the mod scene to a commercial game. The original mod was downloaded over 5 million times across three games.',
    sky: 'Skyburst has five damage types and counters; Element TD 2 shows how far a pure type-matching idea can be pushed.',
  },
  {
    name: 'Mindustry', maker: 'Anuke (independent, open source)', years: '2017–2026',
    studio: 'Created by the developer known as Anuke for the "Metal Monstrosity" game jam in April 2017, where it ranked first among 15 entries. It grew into an open-source game you can mod freely, with no ads or in-app purchases, supported by donations.',
    tl: [['Apr 2017', 'Game-jam prototype; first public release the same year.'], ['26 Sep 2019', 'Steam release.'], ['2020', 'Version 6 adds a persistent campaign map.'], ['2024–2026', 'Steam reviews around 96% positive; all-time Steam peak a little over 4,000 players.']],
    stand: ['A factory-builder: you mine, belt and craft ammunition, then defend with turrets fed by your supply chains.', 'Co-op and PvP servers, mods and a map editor.', 'Open source and free of monetisation.'],
    why: 'It is a tower defense on top of a logistics game. It was left off the top ten because it sits closer to the factory genre than to classic tower defense.',
    sky: 'Not borrowed: Skyburst has no logistics. It does share the idea that your economy is part of the defence.',
  },
  {
    name: 'Toilet Tower Defense', maker: 'Telanthric Development (Roblox)', years: '2023–2026',
    studio: 'A Roblox group whose flagship game was built on the Skibidi Toilet videos. It launched on 17 June 2023 and grew explosively. Later the developer reported a copyright strike from that franchise\'s creator, the original game was taken down from Roblox for a time, and remastered and legacy versions followed.',
    tl: [['17 Jun 2023', 'Launches on Roblox.'], ['2023', 'Peaks at over 440,000 concurrent players.'], ['2026', 'About 6.2 billion visits and 1.5 million favourites (tracker estimates); event versions still draw tens of thousands of players.']],
    stand: ['Unit collection with rarities and evolutions, in the Roblox "gacha tower defense" mould.', 'A meme theme that kids already knew.', 'Constant events and codes.'],
    why: 'It shows how a cultural moment can drive a genre game to billions of visits quickly, and how fragile that can be when the theme belongs to someone else.',
    sky: 'Not borrowed: Skyburst has no gacha. Its own theme (balloons, towers, heroes) is original.',
  },
  {
    name: 'All Star Tower Defense', maker: 'Top Down Games (Roblox)', years: '2020–2026',
    studio: 'Top Down Games is a Roblox group (now under Gamefam). All Star Tower Defense launched on 7 May 2020 and defined the anime gacha tower defense formula on the platform: summon units from rotating banners, evolve them and place them on a map.',
    tl: [['7 May 2020', 'Launches on Roblox.'], ['2020–2026', 'About 7.9 billion visits, 2.3 million favourites and an all-time peak near 69,000 concurrent players (tracker estimates).'], ['5 Jul 2025', 'All Star Tower Defense X, a rebuilt successor, was announced for this date. Trackers show it has drawn far fewer players than the original.']],
    stand: ['A "Summon Gate" with rotating banners and 60+ characters with evolution trees.', 'Story mode, an Infinity Tower and timed raids.', 'A free-to-play loop with a very large community.'],
    why: 'It created the template that Anime Vanguards and others later refined, and it is a reminder that a successful live game is hard to replace even with a better-built sequel.',
    sky: 'Skyburst\'s roster pacing (unlock towers by clearing maps) is the single-player cousin of earning units over time.',
  },
];

export interface Person { name: string; role: string; bio: string; known: string; /** LinkedIn profiles that were checked against the person's known work; entries with none are left out rather than guessed. */ links?: { who: string; url: string }[] }

export const PEOPLE: Person[] = [
  { name: 'Dave Theurer', role: 'Designer, Missile Command (Atari, 1980)', bio: 'Turned a shooter into a defence problem: a few bases, limited missiles and several incoming paths, so every shot decides what to save.', known: 'Missile Command' },
  { name: 'John Salwitz and Dave Ralston', role: 'Programmer and artist, Rampart (Atari Games, 1990)', bio: 'Built Rampart around a trackball and three phases: place cannons, survive a naval bombardment, then patch your walls with Tetris-like pieces. Historians treat it as the prototype of the genre\'s build–defend–repair loop.', known: 'Rampart' },
  { name: 'Eul', role: 'Modder, Defense of the Ancients (2003)', bio: 'Rebuilt the StarCraft map Aeon of Strife in Warcraft III, then made the code open so others could build DotA Allstars from it. Tower defense and the MOBA are siblings from the same lane-and-waves ancestry.', known: 'Defense of the Ancients' },
  { name: 'Brian Powers and Evan Hatampour', role: 'Creators, Element TD', bio: 'Powers made Element TD for Warcraft III. Hatampour took it over in 2006 and carried it across Flash, StarCraft II, Dota 2 and mobile, finally releasing Element TD 2 as a standalone game.', known: 'Element TD, Element TD 2', links: [{ who: 'Evan Hatampour', url: 'https://www.linkedin.com/in/ehatampour/' }] },
  { name: 'David Scott', role: 'Flash Element TD, The Casual Collective', bio: 'Built the Flash version in 2006 as a technical exercise to see whether tower defense could work in a browser, and launched it on 12 January 2007. Co-founded The Casual Collective with Paul Preece and Will Harbin in December 2007.', known: 'Flash Element TD' },
  { name: 'Paul Preece', role: 'Hand Drawn Games, Desktop Tower Defense', bio: 'Wanted proper "mazing" and, inspired by Scott\'s game and a Warcraft III map called Autumn Tower Defense, built Desktop Tower Defense. It was so popular he quit his programming job.', known: 'Desktop Tower Defense', links: [{ who: 'Paul Preece', url: 'https://www.linkedin.com/in/paul-preece-89125712/' }] },
  { name: 'Chris and Stephen Harris', role: 'Founders, Ninja Kiwi (Auckland, 2006)', bio: 'Brothers who started Kaiparasoft on 15 March 2006. After a scrapped first game, a carnival darts-and-balloons idea became Bloons, then monkeys, then Bloons Tower Defense, which grew into a company bought for about $186 million in 2021.', known: 'Bloons TD series' },
  { name: 'George Fan', role: 'Designer, Plants vs. Zombies (PopCap, 2009)', bio: 'Born in 1978. Made Insaniquarium, worked at Blizzard, then designed Plants vs. Zombies as a defensive Insaniquarium sequel. The working title was "Weedlings" until he drew a zombie. He said it was never meant to be a tower defense game.', known: 'Plants vs. Zombies', links: [{ who: 'George Fan', url: 'https://www.linkedin.com/in/george-fan-888a352/' }] },
  { name: 'Álvaro Azofra, Pablo Realini and Gonzalo Sande', role: 'Founders, Ironhide Game Studio (Montevideo, 2010)', bio: 'Paid the bills with work-for-hire Flash games, then spent six months making Kingdom Rush, believing a flop would close the studio. It inspired plans to grow Uruguay\'s game industry.', known: 'Kingdom Rush series', links: [{ who: 'Álvaro Azofra', url: 'https://www.linkedin.com/in/vanzen' }] },
  { name: 'Michael Austin', role: 'Designer, Defense Grid (Hidden Path, 2008)', bio: 'Wanted a one-handed "beer game" with AAA polish. Defense Grid became one of the early third-party hits on Steam.', known: 'Defense Grid' },
  { name: 'Lars Doucet', role: 'Level Up Labs, Defender\'s Quest (2012)', bio: 'Designed Defender\'s Quest for focus: total information, pause with commands live, and speeds from 25% to 400%.', known: 'Defender\'s Quest', links: [{ who: 'Lars Doucet', url: 'https://www.linkedin.com/in/lars-doucet-aa4a92331/' }] },
  { name: 'Tony Goodman, Patrick Hudson and Harter Ryan', role: 'Robot Entertainment (Plano, 2009)', bio: 'Leaders of Ensemble Studios, the Age of Empires developer closed by Microsoft in 2009, who formed Robot Entertainment and made Orcs Must Die!.', known: 'Orcs Must Die!' },
  { name: 'Brent Batas', role: 'Creator, Legion TD / AutoAttack Games', bio: 'Made Legion TD as a Warcraft III mod in 2009 while still in high school, founded AutoAttack in 2014 and shipped Legion TD 2 in 2021. Ninja Kiwi acquired the studio in April 2024.', known: 'Legion TD 2', links: [{ who: 'Brent Batas', url: 'https://www.linkedin.com/in/bbatas/' }] },
  { name: 'Paul Schnepf and Jonas Tyroller', role: 'Grizzly Games (Berlin)', bio: 'Met studying game design at HTW Berlin and made Superflight and Islanders before Thronefall, a two-person studio that sold over a million copies.', known: 'Thronefall' },
  { name: 'BelowNatural', role: 'Founder, Paradoxum Games', bio: 'Joined Roblox aged eight, made Ninja Simulator, and started Tower Defense Simulator in spring 2019 as a passion project for school.', known: 'Tower Defense Simulator' },
  { name: 'Anuke', role: 'Creator, Mindustry', bio: 'Built Mindustry for a game jam in April 2017 and kept it open source, free of ads and supported by donations.', known: 'Mindustry' },
];

/** Sources with links that were opened and seen during research. Other sources in SOURCES are listed without links. */
export const SOURCE_LINKS: [string, string][] = [
  ['Tower defense (Wikipedia)', 'https://en.wikipedia.org/wiki/Tower_defense'],
  ['Rampart (Wikipedia)', 'https://en.wikipedia.org/wiki/Rampart_(video_game)'],
  ['Desktop Tower Defense (Wikipedia)', 'https://en.wikipedia.org/wiki/Desktop_Tower_Defense'],
  ['Ninja Kiwi (Wikipedia)', 'https://en.wikipedia.org/wiki/Ninja_Kiwi'],
  ['Bloons TD 6 (Wikipedia)', 'https://en.wikipedia.org/wiki/Bloons_TD_6'],
  ['Bloons TD 6 version 11.0, Co-op (Blooncyclopedia)', 'https://www.bloonswiki.com/Bloons_TD_6_v11.0'],
  ['Bloons TD 6 version 12.0 (Blooncyclopedia)', 'https://www.bloonswiki.com/Update_history:Bloons_TD_6/Version_12.0'],
  ['Bloons TD 6 version 19.0, Odyssey (Blooncyclopedia)', 'https://www.bloonswiki.com/Update_history:Bloons_TD_6/Version_19.0'],
  ['Plants vs. Zombies (Wikipedia)', 'https://en.wikipedia.org/wiki/Plants_vs._Zombies'],
  ['Kingdom Rush (Wikipedia)', 'https://en.wikipedia.org/wiki/Kingdom_Rush'],
  ['Arknights (Wikipedia)', 'https://en.wikipedia.org/wiki/Arknights'],
  ['Thronefall (Wikipedia)', 'https://en.wikipedia.org/wiki/Thronefall'],
  ['Orcs Must Die! (Wikipedia)', 'https://en.wikipedia.org/wiki/Orcs_Must_Die!'],
  ['Defense Grid: The Awakening (Wikipedia)', 'https://en.wikipedia.com/wiki/Defense_Grid:_The_Awakening'],
  ['Defense Grid, the "beer game" that changed a genre (PC Gamer)', 'https://www.pcgamer.com/defense-grid-the-beer-game-that-changed-a-genre'],
  ['Element TD 2 is an artifact from the golden age of tower defense (PC Gamer)', 'https://www.pcgamer.com/element-td-2-is-an-artifact-from-the-golden-age-of-tower-defense'],
  ['Element TD 2 press kit (Element Studios)', 'https://eletd.com/press'],
  ['GemCraft Legacy Collection launch (Armor Games Studios)', 'https://www.gamespress.com/The-Games-You-Played-Between-Classes-Are-Back-GemCraft---Legacy-Collec'],
  ['GemCraft (Wikipedia)', 'https://en.wikipedia.org/wiki/GemCraft'],
  ['Dungeon Defenders (Wikipedia)', 'https://en.wikipedia.com/wiki/Dungeon_Defenders'],
  ['Mindustry on SteamDB', 'https://steamdb.info/app/1127400'],
  ['Tower Defense Simulator Hardcore release log (Roblox Developer Forum)', 'https://devforum.roblox.com/t/tower-defense-simulator-hardcore-release-log/844207'],
  ['All Star Tower Defense X release date (Destructoid)', 'https://www.destructoid.com/official-all-star-tower-defense-x-release-date/'],
  ['Tower defense is thriving on Roblox (RoWatcher)', 'https://rowatcher.com/news/tower-defense-is-thriving-on-roblox-inside-the-genre-s-renaissance'],
  ['Why Toilet Tower Defense went missing (Game.guide)', 'https://www.game.guide/why-was-toilet-tower-defense-deleted-on-roblox'],
];
