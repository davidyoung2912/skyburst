/** Backstories for Story mode: the villain and every hero. Shown in the Story screen. */
export interface Lore { name: string; title: string; paras: string[]; secret?: string }

export const VILLAIN_LORE: Lore = {
  name: 'Lord Windbag',
  title: 'Duke of Hot Air, Master of the Helium Throne',
  paras: [
    'Before he was a Lord he was Wendell Windbag, the best balloon twister the Sky Kingdom ever employed. For eleven years he opened the Great Sky Festival with a single enormous creation, and every year the crowd gasped. His masterpiece was The Great Giraffe: forty feet of yellow latex, hand-twisted over nine sleepless nights, with real eyelashes.',
    'On the opening night, a firework went off a little early and a dart went off a little sideways. The Giraffe popped with a sound like a very large sneeze. Everybody laughed. Not cruelly, and not for long, but Wendell heard every single chuckle and remembered all of them. He walked out of the Festival that night and did not come back.',
    'He found the Helium Throne in the Astral Citadel, an ancient seat that inflates whatever its owner sits on top of and believes in. Wendell believed in a lot of things by then, mostly grievances. He gave himself a title, hired an army of balloons and announced a plan: inflate the world until nothing in it can ever be popped again. He thinks of this as a kindness. His accountants think of it as a liability.',
  ],
  secret: 'He still twists a tiny giraffe every night before bed. He has never finished one without crying.',
};

export const HERO_LORE: Record<string, Lore> = {
  hero_cap: { name: 'Captain Pop', title: 'Retired Festival Safety Officer', paras: [
    'Captain Pop spent twenty years making sure nothing at the Great Sky Festival went wrong, a record of which she was very proud until the night of the Giraffe. She keeps a clipboard, a neatly folded flag and a dart set that is not for sale. She volunteered for this war faster than anyone, and she has never said why.',
    'She is steady, brave and slightly too good at paperwork. She salutes everything, including the dawn, the enemy and once a particularly impressive sandwich.' ],
    secret: 'The dart that popped the Giraffe was hers. She was aiming at a wasp.' },
  hero_mint: { name: 'Madame Mint', title: 'Royal Treasurer, Collector of Debts', paras: [
    'Madame Mint ran the Sky Kingdom treasury with a smile and a ledger no one has ever been allowed to read. She paid for the Festival, which means she paid for Windbag, which means he owes her forty thousand balloons, plus interest, plus an apology she has itemised.',
    'She believes there is a price for everything and a bargain in almost everything. She is generous with friends, tireless with invoices and has never once lost an argument about a receipt.' ],
    secret: 'She keeps Windbag\'s first, unpaid invoice framed above her bed. She talks to it.' },
  hero_dot: { name: 'Dot Deadeye', title: 'Carnival Dart Champion', paras: [
    'Dot ran the dart stall at the Festival for fifteen years and never gave away a prize she had not earned, which is why the stall never made money and why nobody ever forgot it. Her left eye sees nothing at all; her right eye sees everything, at any distance, in any weather.',
    'She says very little. When she does speak, it is usually one word, and it is usually "no".' ],
    secret: 'She saw the Giraffe pop. She knows exactly whose dart it was. She has never told anyone, not even the dart.' },
  hero_frost: { name: 'Frostbeard', title: 'Hermit of the High Ice', paras: [
    'Frostbeard has lived on the Frostpeak glacier for six hundred years, give or take a nap. His beard is longer than the mountain road and he has taught everything from ice physics to patience, though only the ice physics ever stuck.',
    'Once upon a time a very eager student came to learn why warm air rises. His name was Wendell. Frostbeard answered the question and, to this day, regrets not asking what Wendell planned to do with the answer.' ],
    secret: 'He kept the student\'s notebook. He has read it every winter for years and still cannot decide whether it is a confession or a cry for help.' },
  hero_bea: { name: 'Apiarist Bea', title: 'Beekeeper of the Murkmire', paras: [
    'Bea keeps forty hives in a swamp that has no flowers, which she says is a challenge and the bees say is a mistake. She talks to her bees constantly, and they talk back in a hum she insists she can translate.',
    'The balloons ate her flower meadows two summers ago. She has not forgiven them. She is, however, the only person in the kingdom who can calm a Parasite balloon with a hum and a fat sugar cube.' ],
    secret: 'Her bees were the first to find the Giraffe. They sat on it. It was the happiest the Giraffe ever looked.' },
  hero_blast: { name: 'Professor Blast', title: 'Chief Pyrotechnician', paras: [
    'Professor Blast designed every firework of the Great Sky Festival and has the eyebrows to prove it. He has never knowingly missed a deadline or an opportunity to detonate something, and he describes every disaster as an unscheduled experiment.',
    'He believes every problem has an explosive solution. So far the evidence is on his side, and the evidence is also on fire.' ],
    secret: 'The rocket that went off early was his. He has been trying to make amends with controlled explosions ever since, which is the least controlled way to make amends.' },
  hero_lumen: { name: 'Lady Lumen', title: 'Keeper of the Crystal Light', paras: [
    'Lady Lumen was a lighthouse keeper until the sea moved away from her lighthouse. Now she keeps the light in the Crystal Caverns, where she can see every truth anyone has ever whispered to a wall. Walls, it turns out, are terrible at keeping secrets.',
    'She is calm, kind and unnervingly well informed. She will never tell you a secret that is not yours to know, and will smile as you learn it.' ],
    secret: 'She has known the whole story of the Giraffe for years and has been waiting for someone brave enough to ask.' },
  hero_cinder: { name: 'Cinder Queen', title: 'Ruler of the Magma Rift', paras: [
    'The Cinder Queen rules a very small, very hot kingdom with a very large temper. Her people are mostly lava, her treasury is mostly obsidian and her palace has no doors because she kept losing the keys to the fire.',
    'The Helium Throne was forged in her volcano long ago, and stolen from it more recently. She would like it back. She would like a lot of things back, in a certain tone of voice.' ],
    secret: 'She cried when Windbag stole the Throne. The tears made a small, beautiful, completely useless crystal. She keeps it in her pocket.' },
  hero_volt: { name: 'Ada Volt', title: 'Grid Engineer', paras: [
    'Ada kept the lights on at the Great Sky Festival and has kept them on across Neon Metropolis ever since, mostly out of spite for the nights when they went out. She wears rubber gloves to every meeting and a lightning bolt on every sleeve.',
    'She treats the city\'s power grid like a pet that bites. When the Throne began draining electricity from half the district, she took it personally.' ],
    secret: 'On the night of the Giraffe, her fuses blew in the exact same second as the pop. She has been checking her wiring for coincidences ever since.' },
  hero_spike: { name: 'Sergeant Spike', title: 'Drill Sergeant, Retired From Nothing', paras: [
    'Sergeant Spike lays traps. That is his entire personality, and honestly his entire résumé. He has drilled hundreds of recruits, none of whom enjoyed it, and a handful of whom survived it.',
    'He turns up late to the final battle with a crate of spikes and a plan, which is the same plan as always.' ] },
  hero_tess: { name: 'Tremor Tess', title: 'Seismologist and Occasional Earthquake', paras: [
    'Tess measures the ground for a living and shakes it as a hobby. She felt the Helium Throne wake up three hundred miles away and walked here, because the bus was also shaking.',
    'She communicates mostly in stomps. Her friends have learned to read them.' ] },
  hero_gale: { name: 'Warden Gale', title: 'Commander of the Sky Wardens', paras: [
    'Warden Gale leads the order you belong to. He was a young Warden the night of the Festival, and wrote the official report: eleven words long, signed, sealed and filed under "Do Not Reopen". He has been sitting on the file ever since, and the wind that follows him has been trying to blow it open for years.',
    'He is patient, dry and entirely unflappable, except in a crosswind.' ],
    secret: 'His report says the Giraffe was "lost to a firework". It is a polite lie, and he has hated it every day.' },
};
