/** Where to read more about each game mentioned in History, plus the style of sketch used for its card. Every link was opened and seen in December 2026. */
export type Kind = 'paths' | 'grid' | 'spots' | 'lanes' | 'merge' | 'coop' | 'traps' | 'kingdom' | 'duel' | 'maze' | 'crystal' | 'invaders' | 'missiles' | 'walls' | 'handheld' | 'gems' | 'elements' | 'factory';
export interface GameRef { kind: Kind; color: string; style: string; links: [string, string][] }

export const GAME_REFS: Record<string, GameRef> = {
  'Bloons TD 6': { kind: 'paths', color: '#ffb23a', style: 'Winding path, towers with range rings', links: [['Bloons TD 6 on Wikipedia', 'https://en.wikipedia.org/wiki/Bloons_TD_6'], ['Ninja Kiwi on Wikipedia', 'https://en.wikipedia.org/wiki/Ninja_Kiwi'], ['Bloons Wiki (Blooncyclopedia)', 'https://www.bloonswiki.com/Bloons_TD_6_v11.0']] },
  'Arknights': { kind: 'grid', color: '#7ad8ff', style: 'Tile grid, blockers on the path, ranged units on high ground', links: [['Arknights on Wikipedia', 'https://en.wikipedia.org/wiki/Arknights']] },
  'Kingdom Rush series': { kind: 'spots', color: '#7bffb0', style: 'Fixed build spots beside a road', links: [['Kingdom Rush on Wikipedia', 'https://en.wikipedia.org/wiki/Kingdom_Rush']] },
  'Plants vs. Zombies series': { kind: 'lanes', color: '#9be85a', style: 'Straight lanes, defenders on the left', links: [['Plants vs. Zombies on Wikipedia', 'https://en.wikipedia.org/wiki/Plants_vs._Zombies']] },
  'Rush Royale': { kind: 'merge', color: '#c08aff', style: 'Merge board of dice-style units', links: [['Rush Royale on Wikipedia', 'https://en.wikipedia.org/wiki/Rush_Royale'], ['Rush Royale at My.Games', 'https://my.games/play/rush_royale'], ['Rush Royale on the App Store', 'https://apps.apple.com/us/app/id1526121033']] },
  'Tower Defense Simulator (Roblox)': { kind: 'coop', color: '#ff7a7a', style: 'Co-op players around one path', links: [['Tower Defense Simulator on Roblox', 'https://www.roblox.com/games/3260590327/Tower-Defense-Simulator'], ['Tower Defense Simulator Wiki (Fandom)', 'https://tds.fandom.com/']] },
  'Anime Vanguards (Roblox)': { kind: 'coop', color: '#ff9ad0', style: 'Co-op players around one path', links: [['Anime Vanguards on Roblox', 'https://www.roblox.com/games/5578556129']] },
  'Orcs Must Die! series': { kind: 'traps', color: '#ff9a3a', style: 'Corridor lined with traps', links: [['Orcs Must Die! on Wikipedia', 'https://en.wikipedia.org/wiki/Orcs_Must_Die!']] },
  'Thronefall': { kind: 'kingdom', color: '#ffe066', style: 'One castle, enemies from every side', links: [['Thronefall on Wikipedia', 'https://en.wikipedia.org/wiki/Thronefall']] },
  'Legion TD 2': { kind: 'duel', color: '#7ad8ff', style: 'Two mirrored sides, send units at your rival', links: [['Legion TD 2 on Steam', 'https://store.steampowered.com/app/469600/Legion_TD_2/'], ['Legion TD returns after 12 years (PC Gamer)', 'https://www.pcgamer.com/popular-warcraft-3-mod-legion-td-returns-after-12-years-with-a-standalone-sequel']] },
  'Defense Grid: The Awakening': { kind: 'maze', color: '#6ae0ff', style: 'Open grid, towers shape the path', links: [['Defense Grid: The Awakening on Wikipedia', 'https://en.wikipedia.org/wiki/Defense_Grid:_The_Awakening'], ['The "beer game" that changed a genre (PC Gamer)', 'https://www.pcgamer.com/defense-grid-the-beer-game-that-changed-a-genre']] },
  'Dungeon Defenders': { kind: 'crystal', color: '#c08aff', style: 'Heroes guard a crystal', links: [['Dungeon Defenders on Wikipedia', 'https://en.wikipedia.org/wiki/Dungeon_Defenders']] },
  'GemCraft': { kind: 'gems', color: '#ff7ab0', style: 'Towers with socketed gems', links: [['GemCraft on Wikipedia', 'https://en.wikipedia.org/wiki/GemCraft']] },
  'Element TD 2': { kind: 'elements', color: '#ffb23a', style: 'Six elements to combine', links: [['Element TD 2 on Steam', 'https://store.steampowered.com/app/1018830/Element_TD_2/'], ['Element TD 2 and the golden age (PC Gamer)', 'https://www.pcgamer.com/element-td-2-is-an-artifact-from-the-golden-age-of-tower-defense']] },
  'Mindustry': { kind: 'factory', color: '#8aa0ff', style: 'Conveyors feeding turrets', links: [['Mindustry on Wikipedia', 'https://en.wikipedia.org/wiki/Mindustry'], ['Mindustry on itch.io', 'https://anuke.itch.io/mindustry'], ['Mindustry website', 'https://mindustrygame.github.io']] },
  'Toilet Tower Defense': { kind: 'coop', color: '#8be0ff', style: 'Co-op players around one path', links: [['How to play (Sportskeeda)', 'https://www.sportskeeda.com/roblox-news/roblox-toilet-tower-defense-how-play-features'], ['Tier list (Pocket Gamer)', 'https://www.pocketgamer.com/roblox/toilet-tower-defense-tier-list']] },
  'All Star Tower Defense': { kind: 'coop', color: '#ffd23a', style: 'Co-op players around one path', links: [['All Star Tower Defense Wiki (Fandom)', 'https://allstartd.fandom.com/wiki/Roblox:_All_Star_Tower_Defense_Wiki'], ['Official links (Sportskeeda)', 'https://sportskeeda.com/roblox-news/roblox-all-star-tower-defense-official-links']] },
};

/** Timeline rows that name a game: a style sketch and a Wikipedia page for it. Matched on the start of the game name. Pages are the ones linked from Wikipedia's own Tower defense article. */
export const ROW_REFS: [string, Kind, string, string][] = [
  ['Space Invaders', 'invaders', '#9be85a', 'https://en.wikipedia.org/wiki/Space_Invaders'],
  ['Missile Command', 'missiles', '#ff7a5a', 'https://en.wikipedia.org/wiki/Missile_Command'],
  ['Game & Watch', 'handheld', '#c9d36a', 'https://en.wikipedia.org/wiki/Game_&_Watch'],
  ['Defender', 'lanes', '#7ad8ff', 'https://en.wikipedia.org/wiki/Defender_(1981_video_game)'],
  ['The Empire Strikes Back', 'lanes', '#ffffff', 'https://en.wikipedia.org/wiki/Star_Wars:_The_Empire_Strikes_Back_(1982_video_game)'],
  ['Pedro', 'maze', '#ffb23a', 'https://en.wikipedia.org/wiki/Pedro_(video_game)'],
  ['Rampart', 'walls', '#ffd23a', 'https://en.wikipedia.org/wiki/Rampart_(arcade_game)'],
  ['Final Fantasy VI', 'grid', '#7ad8ff', 'https://en.wikipedia.org/wiki/Final_Fantasy_VI'],
  ['Fort Condor', 'grid', '#c08aff', 'https://en.wikipedia.org/wiki/Final_Fantasy_VII'],
  ['Dungeon Keeper', 'crystal', '#ff7a5a', 'https://en.wikipedia.org/wiki/Dungeon_Keeper'],
  ['Warcraft III', 'spots', '#7bffb0', 'https://en.wikipedia.org/wiki/Warcraft_III:_Reign_of_Chaos'],
  ['Desktop Tower Defense', 'maze', '#6ae0ff', 'https://en.wikipedia.org/wiki/Desktop_Tower_Defense'],
  ['Flash Element TD', 'elements', '#ffb23a', 'https://en.wikipedia.org/wiki/Flash_Element_Tower_Defense'],
  ['Bloons Tower Defense', 'paths', '#ffb23a', 'https://en.wikipedia.org/wiki/Bloons_Tower_Defense'],
  ['PixelJunk Monsters', 'coop', '#ff9ad0', 'https://en.wikipedia.org/wiki/PixelJunk_Monsters'],
  ['Fieldrunners', 'paths', '#9be85a', 'https://en.wikipedia.org/wiki/Fieldrunners'],
  ['Plants vs. Zombies', 'lanes', '#9be85a', 'https://en.wikipedia.org/wiki/Plants_vs._Zombies'],
  ['Kingdom Rush', 'spots', '#7bffb0', 'https://en.wikipedia.org/wiki/Kingdom_Rush'],
];
export const rowRef = (name: string) => ROW_REFS.find((r) => name.startsWith(r[0]));
