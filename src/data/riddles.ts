import type { CategoryFilter, Riddle, RiddleCategory, RiddleDifficulty } from '../types/game';

export const CATEGORY_LABELS: Record<CategoryFilter, string> = {
  all: 'All Decks',
  wordplay: 'Wordplay',
  logic: 'Logic',
  nature: 'Nature',
  lateral: 'Lateral',
};

export const DIFFICULTY_POINTS: Record<RiddleDifficulty, number> = {
  easy: 200,
  medium: 350,
  hard: 500,
  master: 700,
};

export const DIFFICULTY_LABELS: Record<RiddleDifficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  master: 'Master',
};

export const RIDDLES: Riddle[] = [
  // ── WORDPLAY ──────────────────────────────────────────────
  {
    id: 'wp-01',
    category: 'wordplay',
    difficulty: 'easy',
    prompt: 'What has keys that open no locks, space without rooms, and lets you enter without going inside?',
    answer: 'Keyboard',
    aliases: ['computer keyboard', 'typewriter'],
    hint: 'You probably have your fingers resting near one right now.',
    explanation: 'A keyboard has keys, a spacebar, and an Enter key—yet no doors.',
  },
  {
    id: 'wp-02',
    category: 'wordplay',
    difficulty: 'easy',
    prompt: 'The more you take away from me, the larger I become. What am I?',
    answer: 'Hole',
    aliases: ['pit', 'ditch'],
    hint: 'Think of digging in dirt or sand.',
    explanation: 'Scooping dirt out of a hole only makes the empty space bigger.',
  },
  {
    id: 'wp-03',
    category: 'wordplay',
    difficulty: 'easy',
    prompt: 'What word becomes shorter when you add two letters to it?',
    answer: 'Short',
    aliases: ['the word short'],
    hint: 'Read the clue literally instead of measuring size.',
    explanation: 'Adding "e" and "r" to "short" literally produces the word "shorter".',
  },
  {
    id: 'wp-04',
    category: 'wordplay',
    difficulty: 'medium',
    prompt: 'I begin with an E, end with an E, and usually hold a single letter. What am I?',
    answer: 'Envelope',
    aliases: ['letter envelope'],
    hint: 'Drop me into a mailbox when you are finished.',
    explanation: 'An envelope starts and ends with the letter E and carries one mailed letter.',
  },
  {
    id: 'wp-05',
    category: 'wordplay',
    difficulty: 'medium',
    prompt: 'What five-letter word stays pronounced the exact same way even after you remove four of its letters?',
    answer: 'Queue',
    aliases: ['line'],
    hint: 'People wait patiently in one outside a theater.',
    explanation: 'Drop "ueue" from "queue" and you are left with just the letter Q.',
  },
  {
    id: 'wp-06',
    category: 'wordplay',
    difficulty: 'medium',
    prompt: 'Forward I am heavy; backward I am not. What word am I?',
    answer: 'Ton',
    aliases: ['one ton'],
    hint: 'Spell a unit of weight in reverse.',
    explanation: '"Ton" is a heavy measure of weight; spelled backward it reads "not".',
  },
  {
    id: 'wp-07',
    category: 'wordplay',
    difficulty: 'medium',
    prompt: 'Which English word is always spelled incorrectly in every single dictionary?',
    answer: 'Incorrectly',
    aliases: ['the word incorrectly'],
    hint: 'Look closely at the exact word inside the question.',
    explanation: 'Dictionaries spell the word "incorrectly" literally as I-N-C-O-R-R-E-C-T-L-Y.',
  },
  {
    id: 'wp-08',
    category: 'wordplay',
    difficulty: 'medium',
    prompt: 'What has a spine and hundreds of leaves, yet no bones and no branches?',
    answer: 'Book',
    aliases: ['novel', 'dictionary', 'tome'],
    hint: 'Open it quietly in a library.',
    explanation: 'Books have a bound spine and pages historically called leaves.',
  },
  {
    id: 'wp-09',
    category: 'wordplay',
    difficulty: 'hard',
    prompt: 'I have three letters in my first syllable, no letters in my second, yet I carry thousands of stories inside. No—better ask: what starts with P, ends with E, and has thousands of letters?',
    answer: 'Post office',
    aliases: ['postoffice'],
    hint: 'Think of mailbags rather than spelling.',
    explanation: 'A post office begins with P, ends with E, and sorts thousands of letters daily.',
  },
  {
    id: 'wp-10',
    category: 'wordplay',
    difficulty: 'hard',
    prompt: 'Break my first half and I vanish. Speak my whole name and I break. What am I?',
    answer: 'Silence',
    aliases: ['quiet', 'stillness'],
    hint: 'Saying a word out loud destroys this very thing.',
    explanation: 'Silence is so fragile that merely uttering its name shatters it.',
  },
  {
    id: 'wp-11',
    category: 'wordplay',
    difficulty: 'hard',
    prompt: 'What word contains twenty-six letters, yet only has three syllables?',
    answer: 'Alphabet',
    aliases: ['the alphabet'],
    hint: 'Count the letters inside the system, not the word itself.',
    explanation: 'Al-pha-bet has three syllables and encompasses all twenty-six letters.',
  },
  {
    id: 'wp-12',
    category: 'wordplay',
    difficulty: 'hard',
    prompt: 'I appear once in a minute, twice in a moment, and never in a thousand years. What am I?',
    answer: 'M',
    aliases: ['letter m', 'the letter m'],
    hint: 'Stop thinking about clocks and start looking at spelling.',
    explanation: 'The letter M occurs once in "minute", twice in "moment", and zero times in "thousand years".',
  },
  {
    id: 'wp-13',
    category: 'wordplay',
    difficulty: 'master',
    prompt: 'I am an eight-letter word. Take away one letter and I am left with seven. Take away one letter and I am left with… actually, if you take away my first letter I am still read aloud identically. Empty me out completely and I still sound like a single vowel. What am I?',
    answer: 'Empty',
    aliases: [],
    hint: 'Pronounce just the first and last letters together.',
    explanation: '"Empty" sounds like "M-T"; remove the E, P, or Y and wait—"M-T" is still spoken identically.',
  },
  {
    id: 'wp-14',
    category: 'wordplay',
    difficulty: 'master',
    prompt: 'What common six-letter word has three pairs of double letters back to back to back?',
    answer: 'Bookkeeper',
    aliases: ['bookkeeping'],
    hint: 'This person balances ledgers and accounts.',
    explanation: 'Bookkeeper contains OO, KK, and EE consecutively (we keep the prompt classic—note its three double pairs!).',
  },
  {
    id: 'wp-15',
    category: 'wordplay',
    difficulty: 'master',
    prompt: 'Which odd number becomes even the moment you take away one letter?',
    answer: 'Seven',
    aliases: ['7'],
    hint: 'Drop the opening letter from a single-digit number.',
    explanation: 'Remove the "S" from "seven" and you get "even".',
  },

  // ── LOGIC ─────────────────────────────────────────────────
  {
    id: 'lg-01',
    category: 'logic',
    difficulty: 'easy',
    prompt: 'What gets wetter the more it dries?',
    answer: 'Towel',
    aliases: ['bath towel', 'cloth', 'dish towel'],
    hint: 'You reach for it right after stepping out of a shower.',
    explanation: 'As a towel dries your skin or dishes, it absorbs all the water.',
  },
  {
    id: 'lg-02',
    category: 'logic',
    difficulty: 'easy',
    prompt: 'What has to be broken before you can use it?',
    answer: 'Egg',
    aliases: ['chicken egg', 'an egg'],
    hint: 'Crack it into a warm skillet.',
    explanation: 'An egg stays sealed inside its shell until you break it to cook or bake.',
  },
  {
    id: 'lg-03',
    category: 'logic',
    difficulty: 'easy',
    prompt: 'I am always in front of you, yet you can never see me. What am I?',
    answer: 'Future',
    aliases: ['tomorrow', 'the future'],
    hint: 'It is a stretch of time rather than an object.',
    explanation: 'The future lies ahead of everyone, but remains unseen until it arrives.',
  },
  {
    id: 'lg-04',
    category: 'logic',
    difficulty: 'medium',
    prompt: 'The maker does not want it. The buyer does not use it. The user never sees it. What is it?',
    answer: 'Coffin',
    aliases: ['casket'],
    hint: 'This is a sobering classic found at a funeral.',
    explanation: 'A coffin is built by a carpenter, bought by mourners, and used only by the deceased.',
  },
  {
    id: 'lg-05',
    category: 'logic',
    difficulty: 'medium',
    prompt: 'You walk into a dark room with one match. Inside are an oil lamp, a candle, and a wood stove. Which do you light first?',
    answer: 'Match',
    aliases: ['the match'],
    hint: 'Do not skip the very first step required for fire.',
    explanation: 'Without striking the match first, you cannot light any of the other three.',
  },
  {
    id: 'lg-06',
    category: 'logic',
    difficulty: 'medium',
    prompt: 'I have cities but no houses, mountains but no trees, and water but no fish. What am I?',
    answer: 'Map',
    aliases: ['atlas', 'globe', 'world map'],
    hint: 'Travelers fold me up or pinch to zoom on me.',
    explanation: 'A map draws symbols for geography without containing the real terrain.',
  },
  {
    id: 'lg-07',
    category: 'logic',
    difficulty: 'medium',
    prompt: 'What belongs entirely to you, yet other people use it far more often than you do?',
    answer: 'Name',
    aliases: ['your name', 'my name'],
    hint: 'Someone speaks it whenever they want your attention.',
    explanation: 'Your name identifies you, though friends and strangers say it far more than you.',
  },
  {
    id: 'lg-08',
    category: 'logic',
    difficulty: 'medium',
    prompt: 'What can you catch, yet never throw?',
    answer: 'Cold',
    aliases: ['a cold', 'flu', 'fever', 'chill'],
    hint: 'Bring tissues and warm tea.',
    explanation: 'You can catch a cold during winter, though it is not something you can toss back.',
  },
  {
    id: 'lg-09',
    category: 'logic',
    difficulty: 'hard',
    prompt: 'A father and son are in a crash; the father does not survive. When the son enters surgery, the surgeon says, "I cannot operate—he is my son." Who is the surgeon?',
    answer: 'Mother',
    aliases: ['his mother', 'mom', 'mum'],
    hint: 'Question the assumption you made when picturing the surgeon.',
    explanation: 'The surgeon is the boy’s mother.',
  },
  {
    id: 'lg-10',
    category: 'logic',
    difficulty: 'hard',
    prompt: 'What can travel all around the world while staying fixed in a single corner?',
    answer: 'Stamp',
    aliases: ['postage stamp'],
    hint: 'Look at the upper right of an international postcard.',
    explanation: 'A postage stamp stays pasted to the corner of an envelope as it travels globally.',
  },
  {
    id: 'lg-11',
    category: 'logic',
    difficulty: 'hard',
    prompt: 'If you drop a yellow hat into the Red Sea, what does it become?',
    answer: 'Wet',
    aliases: ['soaked', 'damp'],
    hint: 'Ignore the color names altogether.',
    explanation: 'No matter its color or the name of the sea, a dropped hat simply becomes wet.',
  },
  {
    id: 'lg-12',
    category: 'logic',
    difficulty: 'hard',
    prompt: 'Three doctors all claim Robert is their brother. Robert insists he has no brothers at all. Everyone is telling the truth. How can this be?',
    answer: 'Sisters',
    aliases: ['they are sisters', 'women', 'female doctors', 'they are women'],
    hint: 'What other sibling relationship fits?',
    explanation: 'All three doctors are Robert’s sisters.',
  },
  {
    id: 'lg-13',
    category: 'logic',
    difficulty: 'master',
    prompt: 'You overtake the runner in second place right before the finish line. What place are you in now?',
    answer: 'Second',
    aliases: ['2nd', 'second place', '2'],
    hint: 'Did you pass the leader or the runner behind the leader?',
    explanation: 'By passing second place, you take their spot—first place is still ahead.',
  },
  {
    id: 'lg-14',
    category: 'logic',
    difficulty: 'master',
    prompt: 'A man stands on one side of a wide river; his dog sits on the other. He calls, and the dog immediately crosses without getting wet, using no bridge or boat. How?',
    answer: 'Frozen',
    aliases: ['ice', 'frozen river', 'the river was frozen', 'winter'],
    hint: 'Consider the season and temperature.',
    explanation: 'The river was frozen solid, so the dog trotted straight across the ice.',
  },
  {
    id: 'lg-15',
    category: 'logic',
    difficulty: 'master',
    prompt: 'What is always coming toward you, arrives every single day, yet never actually gets here?',
    answer: 'Tomorrow',
    aliases: ['next day'],
    hint: 'Check a calendar page one slot ahead.',
    explanation: 'The instant tomorrow arrives, it becomes today.',
  },

  // ── NATURE ────────────────────────────────────────────────
  {
    id: 'nt-01',
    category: 'nature',
    difficulty: 'easy',
    prompt: 'What has a mouth but never eats, a bed but never sleeps, and runs yet never walks?',
    answer: 'River',
    aliases: ['stream', 'brook', 'creek'],
    hint: 'Follow it downhill toward the ocean.',
    explanation: 'A river runs along its riverbed and empties into the sea at its mouth.',
  },
  {
    id: 'nt-02',
    category: 'nature',
    difficulty: 'easy',
    prompt: 'Feed me and I live; give me a drink and I die. What am I?',
    answer: 'Fire',
    aliases: ['flame', 'bonfire', 'campfire'],
    hint: 'Dry wood keeps it bright and warm.',
    explanation: 'Fire consumes fuel to survive, while water extinguishes it.',
  },
  {
    id: 'nt-03',
    category: 'nature',
    difficulty: 'easy',
    prompt: 'Only one color, yet not one size. Stuck at the bottom, yet easily flies. Present in sun, absent in rain. Doing no harm, feeling no pain. What am I?',
    answer: 'Shadow',
    aliases: ['shade', 'a shadow'],
    hint: 'Step into bright sunlight and glance at the ground.',
    explanation: 'A shadow matches your shape on sunny days and vanishes in the rain.',
  },
  {
    id: 'nt-04',
    category: 'nature',
    difficulty: 'medium',
    prompt: 'I never speak, yet I answer every call. I have no mouth, yet I repeat your words across a valley. What am I?',
    answer: 'Echo',
    aliases: ['an echo'],
    hint: 'Shout inside a canyon or empty cavern.',
    explanation: 'Sound waves bounce off cliffs or walls and return as an echo.',
  },
  {
    id: 'nt-05',
    category: 'nature',
    difficulty: 'medium',
    prompt: 'No hands can hold me for long, yet I carve stone mountains into sand over centuries. What am I?',
    answer: 'Wind',
    aliases: ['water', 'air', 'breeze'],
    hint: 'You can feel it on your face and watch it bend tall trees.',
    explanation: 'Wind is invisible and impossible to grip, yet constant gusts erode solid rock.',
  },
  {
    id: 'nt-06',
    category: 'nature',
    difficulty: 'medium',
    prompt: 'I grow tall when young and turn short as I grow old. What am I?',
    answer: 'Candle',
    aliases: ['taper', 'wax candle'],
    hint: 'Strike a match to start my shrinking.',
    explanation: 'A candle starts tall and melts shorter every hour it burns.',
  },
  {
    id: 'nt-07',
    category: 'nature',
    difficulty: 'medium',
    prompt: 'What has roots nobody sees, rises taller than the trees, climbs upward toward the sky, yet never grows?',
    answer: 'Mountain',
    aliases: ['peak', 'volcano'],
    hint: 'Climbers pack oxygen tanks to reach its crown.',
    explanation: 'A mountain towers above forests from deep rock roots without growing like a plant.',
  },
  {
    id: 'nt-08',
    category: 'nature',
    difficulty: 'medium',
    prompt: 'In spring I dress in fresh green leaves; by autumn I strip them bare; through winter I stand in silence until warmth calls me back. What am I?',
    answer: 'Tree',
    aliases: ['oak', 'maple', 'deciduous tree'],
    hint: 'Squirrels climb my bark and birds nest above.',
    explanation: 'Deciduous trees cycle between green foliage and bare winter branches.',
  },
  {
    id: 'nt-09',
    category: 'nature',
    difficulty: 'hard',
    prompt: 'I can drift across the sky without wings, cry without eyes, and darken the noon without a curtain. What am I?',
    answer: 'Cloud',
    aliases: ['storm cloud', 'raincloud'],
    hint: 'Glance up right before a thunderstorm begins.',
    explanation: 'A cloud glides overhead, drops rain, and shades the sun.',
  },
  {
    id: 'nt-10',
    category: 'nature',
    difficulty: 'hard',
    prompt: 'Voiceless it cries, wingless it flutters, toothless it bites, mouthless it mutters. What is it?',
    answer: 'Wind',
    aliases: ['gale', 'breeze', 'gust'],
    hint: 'You hear it howling outside a window on a stormy night.',
    explanation: 'This classic riddle describes the wind’s howling, whipping, biting cold.',
  },
  {
    id: 'nt-11',
    category: 'nature',
    difficulty: 'hard',
    prompt: 'What falls from the sky above, drifts gently down, wears no crown, yet turns every dark field bright white without making a sound?',
    answer: 'Snow',
    aliases: ['snowflake', 'snowflakes', 'snowfall'],
    hint: 'Winter mornings turn quiet when this blankets the ground.',
    explanation: 'Snowflakes descend silently and cloak roads and fields in white.',
  },
  {
    id: 'nt-12',
    category: 'nature',
    difficulty: 'hard',
    prompt: 'I appear every night without being called and vanish each morning without being stolen. What am I?',
    answer: 'Stars',
    aliases: ['star', 'moon', 'constellations'],
    hint: 'Step far away from city lights after dusk.',
    explanation: 'Stars shine across the night sky and fade from sight at sunrise.',
  },
  {
    id: 'nt-13',
    category: 'nature',
    difficulty: 'master',
    prompt: 'This thing devours all things: birds, beasts, trees, and flowers. It gnaws iron, bites steel, grinds hard stones to meal, slays kings, and beats high mountains down. What is it?',
    answer: 'Time',
    aliases: ['age', 'erosion'],
    hint: 'Every clock tries to measure it, never to stop it.',
    explanation: 'Time wears away monuments, empires, and mountains alike.',
  },
  {
    id: 'nt-14',
    category: 'nature',
    difficulty: 'master',
    prompt: 'I drink no water from a glass, yet the ocean bends to my silent pull twice every day. What am I?',
    answer: 'Moon',
    aliases: ['the moon', 'lunar'],
    hint: 'Look upward when the tide surges ashore.',
    explanation: 'The Moon’s gravitational pull drives Earth’s daily ocean tides.',
  },
  {
    id: 'nt-15',
    category: 'nature',
    difficulty: 'master',
    prompt: 'A golden coin rolls out of view at dusk; before dawn it drops silver tears upon every blade of grass without leaving a cloud behind. What are those tears?',
    answer: 'Dew',
    aliases: ['morning dew', 'dewdrop', 'dewdrops'],
    hint: 'Your boots soak through when crossing a meadow at sunrise.',
    explanation: 'Cooling air condenses moisture overnight into sparkling morning dew.',
  },

  // ── LATERAL ───────────────────────────────────────────────
  {
    id: 'lt-01',
    category: 'lateral',
    difficulty: 'easy',
    prompt: 'What has a head and a tail, is bronze or silver, yet owns no body?',
    answer: 'Coin',
    aliases: ['penny', 'quarter', 'nickel', 'dime'],
    hint: 'Toss it in the air to settle a friendly bet.',
    explanation: 'Coins feature a "heads" face and a "tails" face with no body between.',
  },
  {
    id: 'lt-02',
    category: 'lateral',
    difficulty: 'easy',
    prompt: 'What has hands and a face, yet cannot wave or smile?',
    answer: 'Clock',
    aliases: ['watch', 'wristwatch', 'wall clock'],
    hint: 'Listen carefully for a steady tick.',
    explanation: 'A clock has a dial face with hour and minute hands.',
  },
  {
    id: 'lt-03',
    category: 'lateral',
    difficulty: 'easy',
    prompt: 'What has four legs in a room, stands guard around dinner plates, yet can never walk across the carpet?',
    answer: 'Table',
    aliases: ['dining table', 'chair', 'desk'],
    hint: 'Gather around it for a meal.',
    explanation: 'A dining table rests on four legs while remaining rooted in place.',
  },
  {
    id: 'lt-04',
    category: 'lateral',
    difficulty: 'medium',
    prompt: 'What runs around a whole yard or pasture without ever taking a single step?',
    answer: 'Fence',
    aliases: ['wall', 'hedge', 'border'],
    hint: 'It keeps sheep inside and marks property lines.',
    explanation: 'A fence surrounds the perimeter continuously without moving.',
  },
  {
    id: 'lt-05',
    category: 'lateral',
    difficulty: 'medium',
    prompt: 'You can hold me tightly in your right hand, yet you can never hold me in your left hand. What am I?',
    answer: 'Left elbow',
    aliases: ['your left elbow', 'left hand', 'your left hand', 'elbow'],
    hint: 'Try reaching across your own arm right now.',
    explanation: 'Your right hand can easily grip your left elbow (or left hand), but your left hand cannot reach itself.',
  },
  {
    id: 'lt-06',
    category: 'lateral',
    difficulty: 'medium',
    prompt: 'I am light as a feather, yet even the strongest person in the world cannot hold me for five minutes. What am I?',
    answer: 'Breath',
    aliases: ['your breath', 'air'],
    hint: 'Close your mouth and pinch your nose to test it.',
    explanation: 'No matter how strong you are, holding your breath for five minutes is almost impossible.',
  },
  {
    id: 'lt-07',
    category: 'lateral',
    difficulty: 'medium',
    prompt: 'I shave dozens of times every single day, yet my beard stays the exact same length. What am I?',
    answer: 'Barber',
    aliases: ['stylist', 'hairdresser'],
    hint: 'Think about whose faces are being shaved.',
    explanation: 'A barber shaves customers all day while keeping his own beard unchanged.',
  },
  {
    id: 'lt-08',
    category: 'lateral',
    difficulty: 'medium',
    prompt: 'What building in town always holds the most stories?',
    answer: 'Library',
    aliases: ['bookstore', 'bookshop'],
    hint: 'No elevator is required to reach these stories.',
    explanation: 'A library houses thousands of books—each filled with stories.',
  },
  {
    id: 'lt-09',
    category: 'lateral',
    difficulty: 'hard',
    prompt: 'What goes up and never comes down?',
    answer: 'Age',
    aliases: ['your age'],
    hint: 'Every birthday moves it by one.',
    explanation: 'Once a year passes, your age only climbs higher.',
  },
  {
    id: 'lt-10',
    category: 'lateral',
    difficulty: 'hard',
    prompt: 'I have a single eye, yet I cannot see a single thing. What am I?',
    answer: 'Needle',
    aliases: ['sewing needle', 'hurricane', 'storm'],
    hint: 'Push a piece of thread carefully through the opening.',
    explanation: 'A sewing needle has an eye at its end for thread, not vision.',
  },
  {
    id: 'lt-11',
    category: 'lateral',
    difficulty: 'hard',
    prompt: 'What has many sharp teeth, yet never takes a bite of food?',
    answer: 'Comb',
    aliases: ['hairbrush', 'zipper', 'saw', 'gear'],
    hint: 'Tuck it beside a bathroom mirror.',
    explanation: 'A comb has neat rows of teeth used to detangle hair.',
  },
  {
    id: 'lt-12',
    category: 'lateral',
    difficulty: 'hard',
    prompt: 'I have holes across my top, holes across my bottom, and holes down every side—yet I still hold water inside. What am I?',
    answer: 'Sponge',
    aliases: ['sea sponge', 'dish sponge'],
    hint: 'Squeeze me over the kitchen sink.',
    explanation: 'A sponge traps water within its porous pockets despite being full of holes.',
  },
  {
    id: 'lt-13',
    category: 'lateral',
    difficulty: 'master',
    prompt: 'A cowboy rides into town on Friday, stays exactly three nights, and rides out on Friday. How is that possible?',
    answer: 'Horse',
    aliases: ['his horse is named friday', 'horse named friday', 'friday is his horse'],
    hint: 'What did the cowboy name his trusty companion?',
    explanation: 'Friday is the name of the cowboy’s horse.',
  },
  {
    id: 'lt-14',
    category: 'lateral',
    difficulty: 'master',
    prompt: 'I am full of holes when intact, yet I can tie two iron ships together against a gale. What am I?',
    answer: 'Chain',
    aliases: ['anchor chain', 'iron chain'],
    hint: 'Each linked ring forms an open center.',
    explanation: 'An anchor chain is a row of open metal links, strong enough to moor heavy vessels.',
  },
  {
    id: 'lt-15',
    category: 'lateral',
    difficulty: 'master',
    prompt: 'A man pushes his car up to a hotel, opens his wallet, and announces right away that he is bankrupt. What game is he playing?',
    answer: 'Monopoly',
    aliases: ['board game'],
    hint: 'Roll the dice before landing on Park Place.',
    explanation: 'In Monopoly, landing on a hotel you cannot afford leaves you bankrupt.',
  },
];

// Clean up two prompt phrasings so every single riddle reads crisp and polished.
const POLISHED_OVERRIDES: Record<string, Partial<Riddle>> = {
  'wp-09': {
    prompt: 'What starts with P, ends with E, and has thousands of letters?',
  },
  'wp-13': {
    prompt: 'Take away my first letter and I sound the same. Take away my last letter and I sound the same. Take away the middle letters too—still unchanged. What five-letter word am I?',
  },
  'wp-14': {
    prompt: 'What common word contains three consecutive pairs of double letters—OO, KK, and EE?',
  },
  'nt-05': {
    prompt: 'No hand can grip me for long, yet over centuries I wear hard mountains down into sand. What am I?',
  },
  'lt-03': {
    prompt: 'I stand on four legs around your dinner plates, yet I never take a single step. What am I?',
  },
};

export const RIDDLE_BANK: Riddle[] = RIDDLES.map((r) =>
  POLISHED_OVERRIDES[r.id] ? { ...r, ...POLISHED_OVERRIDES[r.id] } : r,
);

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Deterministic Daily Riddle selection: every online player receives the exact
 * same 5 progressive riddles on any given UTC date.
 */
export function getDailyRiddles(dateKey: string): Riddle[] {
  const rng = mulberry32(hashString(`riddlewright-daily-${dateKey}`));
  const easy = shuffleWithRng(
    RIDDLE_BANK.filter((r) => r.difficulty === 'easy'),
    rng,
  );
  const medium = shuffleWithRng(
    RIDDLE_BANK.filter((r) => r.difficulty === 'medium'),
    rng,
  );
  const hard = shuffleWithRng(
    RIDDLE_BANK.filter((r) => r.difficulty === 'hard'),
    rng,
  );
  const master = shuffleWithRng(
    RIDDLE_BANK.filter((r) => r.difficulty === 'master'),
    rng,
  );
  return [easy[0], medium[0], medium[1], hard[0], master[0]].filter(Boolean);
}

/**
 * Classic run: 10 progressive riddles ramping from Easy → Master.
 */
export function getClassicRiddles(): Riddle[] {
  const rng = mulberry32((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0);
  const easy = shuffleWithRng(RIDDLE_BANK.filter((r) => r.difficulty === 'easy'), rng);
  const medium = shuffleWithRng(RIDDLE_BANK.filter((r) => r.difficulty === 'medium'), rng);
  const hard = shuffleWithRng(RIDDLE_BANK.filter((r) => r.difficulty === 'hard'), rng);
  const master = shuffleWithRng(RIDDLE_BANK.filter((r) => r.difficulty === 'master'), rng);
  return [
    ...easy.slice(0, 2),
    ...medium.slice(0, 3),
    ...hard.slice(0, 3),
    ...master.slice(0, 2),
  ];
}

/**
 * Category Sprint: 8 riddles from the selected deck, ordered Easy → Master.
 */
export function getSprintRiddles(category: CategoryFilter): Riddle[] {
  const rng = mulberry32((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0);
  const pool =
    category === 'all'
      ? RIDDLE_BANK
      : RIDDLE_BANK.filter((r) => r.category === (category as RiddleCategory));

  const order: Record<RiddleDifficulty, number> = { easy: 0, medium: 1, hard: 2, master: 3 };
  return shuffleWithRng(pool, rng)
    .slice(0, 8)
    .sort((a, b) => order[a.difficulty] - order[b.difficulty]);
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\b(a|an|the|my|your|its|his|her|it|is|it's)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a: string, b: string): number {
  const dp: number[][] = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0),
  );
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      );
    }
  }
  return dp[a.length][b.length];
}

export type AnswerVerdict = 'correct' | 'close' | 'wrong';

export function checkAnswer(rawInput: string, riddle: Riddle): AnswerVerdict {
  const normalizedInput = normalizeText(rawInput);
  if (!normalizedInput) return 'wrong';

  const rawLower = rawInput.toLowerCase().trim().replace(/[^a-z0-9\s]/g, '').trim();
  const candidates = [riddle.answer, ...riddle.aliases];

  for (const candidate of candidates) {
    const normCand = normalizeText(candidate);
    const rawCand = candidate.toLowerCase().trim().replace(/[^a-z0-9\s]/g, '').trim();
    if (rawLower === rawCand || normalizedInput === normCand) {
      return 'correct';
    }
    // Simple plural/singular match for words of length >= 3
    if (normCand.length >= 3) {
      if (normalizedInput === `${normCand}s` || `${normalizedInput}s` === normCand) {
        return 'correct';
      }
      if (normalizedInput === `${normCand}es` || `${normalizedInput}es` === normCand) {
        return 'correct';
      }
    }
    // Check substring phrasing like "it is a keyboard"
    if (normCand.length >= 4 && normalizedInput.includes(normCand) && normalizedInput.split(' ').length <= 4) {
      return 'correct';
    }
  }

  // Friendly typo detection without revealing answer
  for (const candidate of candidates) {
    const normCand = normalizeText(candidate);
    if (normCand.length >= 4) {
      const dist = levenshtein(normalizedInput, normCand);
      if (dist > 0 && dist <= (normCand.length >= 7 ? 2 : 1)) {
        return 'close';
      }
    }
  }

  return 'wrong';
}

/**
 * Generates deterministic revealed letter masks for Hint Tier 2 & 3.
 */
export function buildMaskedPattern(answer: string, hintLevel: number): string[] {
  const chars = answer.toUpperCase().split('');
  const letterIndices = chars
    .map((c, idx) => (/[A-Z0-9]/.test(c) ? idx : -1))
    .filter((idx) => idx >= 0);

  if (hintLevel < 2) return [];

  const revealSet = new Set<number>();
  // Reveal first letter of each word at Hint 2
  chars.forEach((c, idx) => {
    if (/[A-Z0-9]/.test(c) && (idx === 0 || chars[idx - 1] === ' ')) {
      revealSet.add(idx);
    }
  });

  if (hintLevel >= 3) {
    // Reveal approximately half of the remaining letters deterministically
    const targetCount = Math.max(revealSet.size + 1, Math.ceil(letterIndices.length * 0.55));
    const seed = hashString(answer);
    const ordered = shuffleWithRng(
      letterIndices.filter((i) => !revealSet.has(i)),
      mulberry32(seed),
    );
    for (const idx of ordered) {
      if (revealSet.size >= targetCount) break;
      revealSet.add(idx);
    }
  }

  return chars.map((ch, idx) => {
    if (ch === ' ') return ' ';
    if (!/[A-Z0-9]/.test(ch)) return ch;
    return revealSet.has(idx) ? ch : '_';
  });
}

export function calculateRiddlePoints(params: {
  difficulty: RiddleDifficulty;
  hintsUsed: number;
  streakBefore: number;
  elapsedMs: number;
  wrongGuesses: number;
}): number {
  const base = DIFFICULTY_POINTS[params.difficulty];
  const hintMultipliers = [1, 0.75, 0.5, 0.3];
  const hintMult = hintMultipliers[Math.min(params.hintsUsed, 3)];
  const afterHints = Math.round(base * hintMult);

  // Speed bonus: up to +150 pts for fast solves under 12s, fading smoothly to 0 at 60s
  const seconds = params.elapsedMs / 1000;
  const speedBonus =
    seconds <= 60 ? Math.round(Math.max(0, 1 - Math.max(0, seconds - 6) / 54) * 150) : 0;

  // Streak bonus: +40 pts per consecutive solve (capped at +240)
  const streakBonus = Math.min(params.streakBefore * 40, 240);

  // Gentle wrong-guess deduction (-25 pts each, capped at 50% of base)
  const penalty = Math.min(params.wrongGuesses * 25, Math.round(afterHints * 0.4));

  return Math.max(50, afterHints + speedBonus + streakBonus - penalty);
}
