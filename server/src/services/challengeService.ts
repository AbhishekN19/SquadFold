import { ChallengeSubmission } from "../models/ChallengeSubmission.js";
import { DailyChallenge } from "../models/DailyChallenge.js";
import { getTodayUtc } from "./steamSync.js";

interface SeedQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
}

const QUESTION_BANK: SeedQuestion[] = [
  {
    prompt:
      "In Warframe, what is the name of the player's personal orbiter AI?",
    options: ["Lotus", "Ordis", "Teshin", "Cephalon Simaris"],
    correctIndex: 1,
  },
  {
    prompt:
      "Which Valve game introduced the iconic phrase 'The cake is a lie'?",
    options: ["Half-Life 2", "Team Fortress 2", "Portal", "Left 4 Dead"],
    correctIndex: 2,
  },
  {
    prompt:
      "In Counter-Strike, how many seconds is the standard C4 bomb timer in competitive play?",
    options: ["30 seconds", "35 seconds", "40 seconds", "45 seconds"],
    correctIndex: 2,
  },
  {
    prompt: "Which studio developed Elden Ring?",
    options: ["FromSoftware", "Capcom", "Larian Studios", "CD Projekt Red"],
    correctIndex: 0,
  },
  {
    prompt: "In Minecraft, which material is required to mine Obsidian?",
    options: [
      "Iron Pickaxe",
      "Gold Pickaxe",
      "Diamond Pickaxe",
      "Stone Pickaxe",
    ],
    correctIndex: 2,
  },
  {
    prompt: "What is the name of the fictional kingdom in Hollow Knight?",
    options: ["Lordran", "Hallownest", "Hyrule", "Yharnam"],
    correctIndex: 1,
  },
  {
    prompt: "Which 2023 RPG won Game of the Year at The Game Awards?",
    options: [
      "Alan Wake 2",
      "Tears of the Kingdom",
      "Baldur's Gate 3",
      "Spider-Man 2",
    ],
    correctIndex: 2,
  },
  {
    prompt:
      "In Sea of Thieves, what happens when you sail off the edge of the map?",
    options: [
      "You teleport back to an outpost",
      "You enter the Devil's Shroud and take hull damage",
      "A Kraken spawns guaranteed",
      "Nothing happens",
    ],
    correctIndex: 1,
  },
  {
    prompt:
      "Which weapon class in Monster Hunter is known for playing songs to buff the party?",
    options: ["Switch Axe", "Insect Glaive", "Hunting Horn", "Charge Blade"],
    correctIndex: 2,
  },
  {
    prompt: "In Hades, what is the name of Zagreus's father?",
    options: ["Zeus", "Poseidon", "Hades", "Chronos"],
    correctIndex: 2,
  },
  {
    prompt: "Which year did Valve officially launch Steam?",
    options: ["2001", "2003", "2005", "2007"],
    correctIndex: 1,
  },
  {
    prompt: "In Rocket League, what is the maximum boost meter capacity?",
    options: ["50", "100", "150", "200"],
    correctIndex: 1,
  },

  {
    prompt: "Which Valve game introduced the phrase 'The cake is a lie'?",
    options: ["Team Fortress 2", "Left 4 Dead", "Half-Life 2", "Portal"],
    correctIndex: 3,
  },
  {
    prompt: "What is the name of Mario's brother?",
    options: ["Luigi", "Waluigi", "Toad", "Wario"],
    correctIndex: 0,
  },
  {
    prompt: "Which block-building game features Creepers?",
    options: ["Roblox", "Fortnite", "Terraria", "Minecraft"],
    correctIndex: 3,
  },
  {
    prompt:
      "What is the main protagonist of The Legend of Zelda series called?",
    options: ["Ganon", "Epona", "Link", "Zelda"],
    correctIndex: 2,
  },
  {
    prompt: "Which company makes the PlayStation consoles?",
    options: ["Sony", "Microsoft", "Nintendo", "Sega"],
    correctIndex: 0,
  },
  {
    prompt: "What color is Sonic the Hedgehog?",
    options: ["Blue", "Green", "Red", "Yellow"],
    correctIndex: 0,
  },
  {
    prompt:
      "Which game drops 100 players onto an island with a shrinking storm and building mechanics?",
    options: ["Valorant", "Fortnite", "Rocket League", "Overwatch"],
    correctIndex: 1,
  },
  {
    prompt: "Which Pokémon is number 025 in the National Pokédex?",
    options: ["Eevee", "Bulbasaur", "Pikachu", "Charmander"],
    correctIndex: 2,
  },
  {
    prompt: "In Pac-Man, what are the enemies?",
    options: ["Zombies", "Ghosts", "Aliens", "Robots"],
    correctIndex: 1,
  },
  {
    prompt: "Which game has Crewmates trying to find the Impostor?",
    options: ["Among Us", "Phasmophobia", "Fall Guys", "Lethal Company"],
    correctIndex: 0,
  },
  {
    prompt: "Which sport does Rocket League combine with cars?",
    options: ["Soccer", "Tennis", "Basketball", "Golf"],
    correctIndex: 0,
  },
  {
    prompt: "Who is the main protagonist of the God of War series?",
    options: ["Atreus", "Ares", "Kratos", "Zeus"],
    correctIndex: 2,
  },
  {
    prompt: "Which city-based series includes Vice City and San Andreas?",
    options: ["Grand Theft Auto", "Saints Row", "Watch Dogs", "Mafia"],
    correctIndex: 0,
  },
  {
    prompt: "Which puzzle game uses falling tetrominoes?",
    options: ["Puyo Puyo", "Columns", "Dr. Mario", "Tetris"],
    correctIndex: 3,
  },
  {
    prompt: "What is the name of the princess Mario often rescues?",
    options: ["Daisy", "Zelda", "Rosalina", "Peach"],
    correctIndex: 3,
  },
  {
    prompt: "Which game series stars Master Chief?",
    options: ["Doom", "Gears of War", "Destiny", "Halo"],
    correctIndex: 3,
  },
  {
    prompt: "Who is the archaeologist heroine of Tomb Raider?",
    options: ["Samus Aran", "Jill Valentine", "Aloy", "Lara Croft"],
    correctIndex: 3,
  },
  {
    prompt: "Which company developed Valorant?",
    options: ["Ubisoft", "Riot Games", "Valve", "Blizzard"],
    correctIndex: 1,
  },
  {
    prompt: "What are the in-game currency units in Fortnite called?",
    options: ["V-Bucks", "Robux", "Minecoins", "CoD Points"],
    correctIndex: 0,
  },
  {
    prompt: "Which animal is Donkey Kong?",
    options: ["Chimpanzee", "Bear", "Gorilla", "Orangutan"],
    correctIndex: 2,
  },
  {
    prompt: "In Minecraft, which material is needed to mine obsidian?",
    options: ["Gold", "Iron", "Diamond or better", "Stone"],
    correctIndex: 2,
  },
  {
    prompt: "Which franchise features the Poké Ball?",
    options: ["Pokémon", "Monster Hunter", "Yo-kai Watch", "Digimon"],
    correctIndex: 0,
  },
  {
    prompt: "Which game series features the Assassin Ezio Auditore?",
    options: ["Prince of Persia", "Assassin's Creed", "Dishonored", "Hitman"],
    correctIndex: 1,
  },
  {
    prompt:
      "Which Nintendo console can be played both handheld and docked on a TV?",
    options: ["Nintendo 64", "GameCube", "Switch", "Wii"],
    correctIndex: 2,
  },
  {
    prompt: "Which game features the map Summoner's Rift?",
    options: ["Heroes of the Storm", "Dota 2", "Smite", "League of Legends"],
    correctIndex: 3,
  },
  {
    prompt: "What is the protagonist of Red Dead Redemption 2 called?",
    options: [
      "Dutch van der Linde",
      "John Marston",
      "Micah Bell",
      "Arthur Morgan",
    ],
    correctIndex: 3,
  },
  {
    prompt: "Which company created the Xbox?",
    options: ["Sony", "Microsoft", "Atari", "Nintendo"],
    correctIndex: 1,
  },
  {
    prompt: "Which game lets you fling birds at pigs?",
    options: ["Flappy Bird", "Cut the Rope", "Angry Birds", "Crossy Road"],
    correctIndex: 2,
  },
  {
    prompt: "Who is Mario's dinosaur companion?",
    options: ["Birdo", "Koopa", "Yoshi", "Rex"],
    correctIndex: 2,
  },
  {
    prompt: "Which game is known for the battle royale map Erangel?",
    options: ["Apex Legends", "PUBG", "Fortnite", "Warzone"],
    correctIndex: 1,
  },
  {
    prompt: "Which series features the Triforce?",
    options: [
      "Dragon Quest",
      "The Legend of Zelda",
      "Fire Emblem",
      "Final Fantasy",
    ],
    correctIndex: 1,
  },
  {
    prompt: "Which studio created Minecraft?",
    options: ["Rovio", "Mojang", "King", "Supercell"],
    correctIndex: 1,
  },
  {
    prompt: "Which mobile game is made by King?",
    options: [
      "Subway Surfers",
      "Candy Crush Saga",
      "Clash of Clans",
      "Temple Run",
    ],
    correctIndex: 1,
  },
  {
    prompt: "What is the name of Kratos's son in God of War (2018)?",
    options: ["Atreus", "Modi", "Magni", "Baldur"],
    correctIndex: 0,
  },
  // Medium
  {
    prompt: "Which studio developed Elden Ring?",
    options: ["Capcom", "FromSoftware", "Larian Studios", "CD Projekt Red"],
    correctIndex: 1,
  },
  {
    prompt: "Which year did Valve launch Steam?",
    options: ["2001", "2003", "2007", "2005"],
    correctIndex: 1,
  },
  {
    prompt: "Who is the protagonist of The Witcher 3: Wild Hunt?",
    options: ["Geralt of Rivia", "Lambert", "Eskel", "Vesemir"],
    correctIndex: 0,
  },
  {
    prompt: "Which studio developed Baldur's Gate 3?",
    options: ["Larian Studios", "Obsidian", "Owlcat Games", "BioWare"],
    correctIndex: 0,
  },
  {
    prompt: "What is the name of the underwater city in BioShock?",
    options: ["Rapture", "Atlantis", "Arcadia", "Columbia"],
    correctIndex: 0,
  },
  {
    prompt: "Which fictional city is the setting of Cyberpunk 2077?",
    options: ["New Mombasa", "Neo Tokyo", "Midgar", "Night City"],
    correctIndex: 3,
  },
  {
    prompt:
      "Who is the playable protagonist for most of the first The Last of Us?",
    options: ["Henry", "Joel", "Bill", "Tommy"],
    correctIndex: 1,
  },
  {
    prompt: "Which Valve game features the scientist Gordon Freeman?",
    options: ["Left 4 Dead", "Portal 2", "Half-Life", "Alien Swarm"],
    correctIndex: 2,
  },
  {
    prompt:
      "What is the kingdom beneath the surface explored in Hollow Knight?",
    options: ["Lordran", "Drangleic", "Hallownest", "Pharloom"],
    correctIndex: 2,
  },
  {
    prompt: "Who is the protagonist of Hollow Knight: Silksong?",
    options: ["Quirrel", "Zote", "Hornet", "The Knight"],
    correctIndex: 2,
  },
  {
    prompt: "Which game won Game of the Year at The Game Awards 2022?",
    options: [
      "God of War Ragnarök",
      "Horizon Forbidden West",
      "Stray",
      "Elden Ring",
    ],
    correctIndex: 3,
  },
  {
    prompt: "Which game won Game of the Year at The Game Awards 2023?",
    options: [
      "Alan Wake 2",
      "Resident Evil 4",
      "Marvel's Spider-Man 2",
      "Baldur's Gate 3",
    ],
    correctIndex: 3,
  },
  {
    prompt: "Which game won Game of the Year at The Game Awards 2024?",
    options: [
      "Metaphor: ReFantazio",
      "Astro Bot",
      "Black Myth: Wukong",
      "Balatro",
    ],
    correctIndex: 1,
  },
  {
    prompt: "Which game won Game of the Year at The Game Awards 2025?",
    options: [
      "Clair Obscur: Expedition 33",
      "Hades II",
      "Death Stranding 2",
      "Hollow Knight: Silksong",
    ],
    correctIndex: 0,
  },
  {
    prompt: "Who is the main villain of Final Fantasy VII?",
    options: ["Kefka", "Ultimecia", "Sin", "Sephiroth"],
    correctIndex: 3,
  },
  {
    prompt: "What is the name of the protagonist in Hades?",
    options: ["Zagreus", "Orpheus", "Thanatos", "Hypnos"],
    correctIndex: 0,
  },
  {
    prompt: "Who is the playable heroine of Hades II?",
    options: ["Nemesis", "Persephone", "Melinoë", "Artemis"],
    correctIndex: 2,
  },
  {
    prompt: "Which game is set in Pelican Town?",
    options: [
      "Harvest Moon",
      "My Time at Portia",
      "Stardew Valley",
      "Animal Crossing",
    ],
    correctIndex: 2,
  },
  {
    prompt: "Which studio developed The Last of Us?",
    options: [
      "Santa Monica Studio",
      "Naughty Dog",
      "Sucker Punch",
      "Insomniac Games",
    ],
    correctIndex: 1,
  },
  {
    prompt: "Who created the Metal Gear series?",
    options: [
      "Keiji Inafune",
      "Shinji Mikami",
      "Hidetaka Miyazaki",
      "Hideo Kojima",
    ],
    correctIndex: 3,
  },
  {
    prompt: "Which Resident Evil game first starred Ethan Winters?",
    options: [
      "Resident Evil 6",
      "Resident Evil 5",
      "Resident Evil 4",
      "Resident Evil 7",
    ],
    correctIndex: 3,
  },
  {
    prompt:
      "What is the name of the fictional US state in Grand Theft Auto VI?",
    options: ["North Yankton", "San Andreas", "Alderney", "Leonida"],
    correctIndex: 3,
  },
  {
    prompt: "Which classic Chinese novel inspired Black Myth: Wukong?",
    options: [
      "Romance of the Three Kingdoms",
      "Journey to the West",
      "Dream of the Red Chamber",
      "Water Margin",
    ],
    correctIndex: 1,
  },
  {
    prompt: "Which studio developed Overwatch?",
    options: ["Bungie", "Riot Games", "Blizzard", "Respawn"],
    correctIndex: 2,
  },
  {
    prompt: "Which studio developed Apex Legends?",
    options: ["Infinity Ward", "DICE", "Respawn Entertainment", "Treyarch"],
    correctIndex: 2,
  },
  {
    prompt: "What is the currency in most Fallout games?",
    options: ["Bottle caps", "Rupees", "Septims", "Gil"],
    correctIndex: 0,
  },
  {
    prompt: "What is the dragon antagonist of Skyrim called?",
    options: ["Odahviing", "Durnehviir", "Paarthurnax", "Alduin"],
    correctIndex: 3,
  },
  {
    prompt: "Which game series features the Covenant alien alliance?",
    options: ["Mass Effect", "Halo", "Destiny", "StarCraft"],
    correctIndex: 1,
  },
  {
    prompt: "Who is the protagonist of the Metroid series?",
    options: ["Samus Aran", "Joanna Dark", "Adam Malkovich", "Ridley"],
    correctIndex: 0,
  },
  {
    prompt:
      "Which indie game features a girl named Madeline climbing a mountain?",
    options: ["Braid", "Gris", "Celeste", "Limbo"],
    correctIndex: 2,
  },
  {
    prompt: "What is Ellie's infection-related secret in The Last of Us?",
    options: [
      "She is a clone",
      "She is immune",
      "She is a carrier of rabies",
      "She cannot sleep",
    ],
    correctIndex: 1,
  },
  {
    prompt:
      "Which poker-inspired roguelike was released in 2024 by LocalThunk?",
    options: ["Balatro", "Luck be a Landlord", "Slay the Spire", "Inscryption"],
    correctIndex: 0,
  },
  // Hard
  {
    prompt: "In what year was the arcade game Pong released by Atari?",
    options: ["1975", "1968", "1972", "1978"],
    correctIndex: 2,
  },
  {
    prompt: "What was Mario originally called in Donkey Kong (1981)?",
    options: ["Jumpman", "Plumber Man", "Jump Boy", "Mr. Video"],
    correctIndex: 0,
  },
  {
    prompt: "Which ghost in Pac-Man is the red one?",
    options: ["Inky", "Pinky", "Clyde", "Blinky"],
    correctIndex: 3,
  },
  {
    prompt: "Who designed the original Tetris?",
    options: [
      "Henk Rogers",
      "Shigeru Miyamoto",
      "Gunpei Yokoi",
      "Alexey Pajitnov",
    ],
    correctIndex: 3,
  },
  {
    prompt: "What is the famous Konami Code's first input?",
    options: ["Start", "Down", "Up", "A"],
    correctIndex: 2,
  },
  {
    prompt:
      "Which 1980s event is associated with buried Atari E.T. cartridges in New Mexico?",
    options: [
      "The 1980 arcade boom",
      "The 1983 video game crash",
      "The console wars of 1989",
      "The 1987 stock crash",
    ],
    correctIndex: 1,
  },
  {
    prompt: "Who directed the original Dark Souls?",
    options: ["Hideki Kamiya", "Fumito Ueda", "Yoko Taro", "Hidetaka Miyazaki"],
    correctIndex: 3,
  },
  {
    prompt: "What was Valve's first game?",
    options: [
      "Team Fortress Classic",
      "Half-Life",
      "Ricochet",
      "Counter-Strike",
    ],
    correctIndex: 1,
  },
  {
    prompt: "Counter-Strike began as a mod for which game?",
    options: ["Quake", "Half-Life", "Doom", "Unreal Tournament"],
    correctIndex: 1,
  },
  {
    prompt: "Dota began as a custom map for which game?",
    options: ["Diablo II", "Warcraft III", "StarCraft", "Age of Empires II"],
    correctIndex: 1,
  },
  {
    prompt: "Who is the solo developer of Stardew Valley?",
    options: ["Edmund McMillen", "Lucas Pope", "Eric Barone", "Toby Fox"],
    correctIndex: 2,
  },
  {
    prompt: "Who created Undertale?",
    options: ["Jonathan Blow", "Toby Fox", "Derek Yu", "Eric Barone"],
    correctIndex: 1,
  },
  {
    prompt: "Which company developed Shadow of the Colossus originally?",
    options: [
      "Grasshopper Manufacture",
      "Level-5",
      "Clover Studio",
      "Team Ico",
    ],
    correctIndex: 3,
  },
  {
    prompt: "What is the name of the AI antagonist in System Shock?",
    options: ["SHODAN", "AM", "Durandal", "GLaDOS"],
    correctIndex: 0,
  },
  {
    prompt: "Which 1993 id Software game popularized the first-person shooter?",
    options: ["Marathon", "Doom", "Duke Nukem 3D", "Heretic"],
    correctIndex: 1,
  },
  {
    prompt: "What was Nintendo's original business when founded in 1889?",
    options: ["Playing cards", "Toys", "Rice cookers", "Sewing machines"],
    correctIndex: 0,
  },
  {
    prompt: "Which was Sega's final home console?",
    options: ["Genesis", "Saturn", "Master System", "Dreamcast"],
    correctIndex: 3,
  },
  {
    prompt: "What is the name of the protagonist in Chrono Trigger?",
    options: ["Crono", "Serge", "Magus", "Frog"],
    correctIndex: 0,
  },
  {
    prompt: "In Portal 2, who voices Cave Johnson?",
    options: [
      "John Patrick Lowrie",
      "Stephen Merchant",
      "J.K. Simmons",
      "Nolan North",
    ],
    correctIndex: 2,
  },
  {
    prompt: "In Portal 2, who voices Wheatley?",
    options: [
      "Stephen Merchant",
      "Martin Freeman",
      "Ricky Gervais",
      "J.K. Simmons",
    ],
    correctIndex: 0,
  },
  {
    prompt: "What is the Master Chief's service number?",
    options: ["117", "007", "259", "343"],
    correctIndex: 0,
  },
  {
    prompt:
      "Which was the first commercially released home video game console?",
    options: [
      "Fairchild Channel F",
      "Magnavox Odyssey",
      "ColecoVision",
      "Atari 2600",
    ],
    correctIndex: 1,
  },
  {
    prompt: "Which game is famous for the MissingNo. glitch?",
    options: [
      "Pokémon Gold and Silver",
      "EarthBound",
      "Super Mario Bros.",
      "Pokémon Red and Blue",
    ],
    correctIndex: 3,
  },
  {
    prompt:
      "In which year was the Nintendo Entertainment System's Japanese version, the Famicom, released?",
    options: ["1983", "1985", "1981", "1987"],
    correctIndex: 0,
  },
  {
    prompt: "Which Sega character was the company mascot before Sonic?",
    options: ["NiGHTS", "Ristar", "Alex Kidd", "Opa-Opa"],
    correctIndex: 2,
  },
  {
    prompt: "Who composed the original Super Mario Bros. music?",
    options: [
      "Yoko Shimomura",
      "Hirokazu Tanaka",
      "Koji Kondo",
      "Nobuo Uematsu",
    ],
    correctIndex: 2,
  },
  {
    prompt: "Who composed most of the classic Final Fantasy soundtracks?",
    options: [
      "Yasunori Mitsuda",
      "Akira Yamaoka",
      "Koji Kondo",
      "Nobuo Uematsu",
    ],
    correctIndex: 3,
  },
  {
    prompt: "Who is the protagonist of the first Silent Hill?",
    options: [
      "James Sunderland",
      "Heather Mason",
      "Henry Townshend",
      "Harry Mason",
    ],
    correctIndex: 3,
  },
  {
    prompt: "Which company published the original Street Fighter II?",
    options: ["Capcom", "Konami", "SNK", "Namco"],
    correctIndex: 0,
  },
  {
    prompt: "What is the max score in a perfect game of the original Pac-Man?",
    options: ["999,999", "1,000,000", "3,333,360", "2,560,000"],
    correctIndex: 2,
  },
  {
    prompt:
      "In which year was the original PlayStation first released in Japan?",
    options: ["1993", "1994", "1995", "1996"],
    correctIndex: 1,
  },
  {
    prompt: "Which game introduced the Companion Cube?",
    options: ["Portal", "Half-Life 2", "The Talos Principle", "Portal 2"],
    correctIndex: 0,
  },
  {
    prompt: "What is the hardest-difficulty name in the original Doom?",
    options: [
      "Hurt Me Plenty",
      "Hell on Earth",
      "Nightmare!",
      "Ultra-Violence",
    ],
    correctIndex: 2,
  },
  {
    prompt: "Which studio developed the original Diablo?",
    options: ["BioWare", "Blizzard North", "Westwood Studios", "Troika Games"],
    correctIndex: 1,
  },
];

function dateSeed(dateStr: string): number {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function pickDailyQuestions(dateStr: string, count = 3): SeedQuestion[] {
  const pool = [...QUESTION_BANK];
  let seed = dateSeed(dateStr);
  const picked: SeedQuestion[] = [];

  for (let i = 0; i < count && pool.length > 0; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const idx = seed % pool.length;
    picked.push(pool.splice(idx, 1)[0]);
  }

  return picked;
}

export async function getOrCreateTodayChallenge() {
  const date = getTodayUtc();
  const existing = await DailyChallenge.findOne({ date });
  if (existing) return existing;

  try {
    return await DailyChallenge.create({
      date,
      title: "Daily Gaming Sprint",
      questions: pickDailyQuestions(date, 3),
    });
  } catch {
    const retry = await DailyChallenge.findOne({ date });
    if (!retry) throw new Error("Failed to create daily challenge");
    return retry;
  }
}

export function calculateScore(
  correctCount: number,
  durationMs: number,
): number {
  if (correctCount <= 0) return 0;
  const seconds = Math.floor(Math.max(durationMs, 1000) / 1000);
  const speedBonus = Math.max(0, 60 - seconds);
  return correctCount * 100 + speedBonus;
}

function shiftDateUtc(dateStr: string, deltaDays: number): string {
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

export async function getUserStreak(userId: string): Promise<number> {
  const subs = await ChallengeSubmission.find({ userId })
    .select("date")
    .sort({ date: -1 })
    .lean();

  if (subs.length === 0) return 0;

  const dates = new Set(subs.map((s) => s.date));
  const today = getTodayUtc();
  const yesterday = shiftDateUtc(today, -1);

  let cursor = dates.has(today)
    ? today
    : dates.has(yesterday)
      ? yesterday
      : null;
  if (!cursor) return 0;

  let streak = 0;
  while (dates.has(cursor)) {
    streak++;
    cursor = shiftDateUtc(cursor, -1);
  }
  return streak;
}
