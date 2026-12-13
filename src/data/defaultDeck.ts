import type {
  FastMoneyEntry,
  FastMoneyQuestion,
  GameRound,
  GameState,
} from '../types/game';

export const DEFAULT_ROUNDS: GameRound[] = [
  {
    id: 'round-1',
    prompt: 'Name something a student forgets to bring to class.',
    answers: [
      { text: 'Pencil / Pen', points: 34 },
      { text: 'Homework', points: 26 },
      { text: 'Charger / Laptop', points: 16 },
      { text: 'Notebook / Folder', points: 11 },
      { text: 'Textbook', points: 6 },
      { text: 'Water Bottle', points: 4 },
      { text: 'Glasses', points: 3 },
    ],
  },
  {
    id: 'round-2',
    prompt: 'Name a subject students say is the hardest in school.',
    answers: [
      { text: 'Math / Calculus', points: 42 },
      { text: 'Chemistry', points: 19 },
      { text: 'Physics', points: 14 },
      { text: 'History', points: 10 },
      { text: 'Foreign Language', points: 8 },
      { text: 'English / Writing', points: 7 },
    ],
  },
  {
    id: 'round-3',
    prompt: 'Name something teachers say almost every single day.',
    answers: [
      { text: 'Quiet down / Eyes up here', points: 31 },
      { text: 'Put your phones away', points: 24 },
      { text: 'Take out a pencil', points: 15 },
      { text: 'Turn in your homework', points: 12 },
      { text: 'The bell doesn’t dismiss you', points: 9 },
      { text: 'Raise your hand', points: 5 },
      { text: 'Write your name on your paper', points: 4 },
    ],
  },
  {
    id: 'round-4',
    prompt: 'Name a classic school cafeteria lunch.',
    answers: [
      { text: 'Pizza', points: 38 },
      { text: 'Chicken Nuggets / Tenders', points: 23 },
      { text: 'Grilled Cheese & Soup', points: 13 },
      { text: 'Mac & Cheese', points: 10 },
      { text: 'Tacos / Nachos', points: 8 },
      { text: 'PB&J Sandwich', points: 5 },
      { text: 'Mystery Meat / Sloppy Joe', points: 3 },
    ],
  },
  {
    id: 'round-5',
    prompt: 'Name something you see on a classroom wall.',
    answers: [
      { text: 'Whiteboard / Chalkboard', points: 29 },
      { text: 'Clock', points: 22 },
      { text: 'Posters / Rules', points: 18 },
      { text: 'Alphabet / Number Line', points: 12 },
      { text: 'Calendar', points: 9 },
      { text: 'World Map', points: 6 },
      { text: 'Student Artwork', points: 4 },
    ],
  },
];

export const DEFAULT_FAST_MONEY_QUESTIONS: FastMoneyQuestion[] = [
  {
    question: 'Name a popular school supply.',
    sampleAnswers: 'Pencil (38), Notebook (22), Backpack (16), Eraser (10)',
  },
  {
    question: 'Name a month when students are on break.',
    sampleAnswers: 'July (42), June (24), August (18), December (12)',
  },
  {
    question: 'Name something you do during recess or lunch.',
    sampleAnswers: 'Eat (36), Talk to friends (28), Play sports (19), Read (8)',
  },
  {
    question: 'Name a famous planet in our solar system.',
    sampleAnswers: 'Earth (32), Mars (27), Saturn (21), Jupiter (14)',
  },
  {
    question: 'Name a pet a teacher might keep in the classroom.',
    sampleAnswers: 'Fish / Goldfish (41), Hamster (26), Turtle (15), Gecko (9)',
  },
];

export function createEmptyFastMoneyEntries(): FastMoneyEntry[] {
  return Array.from({ length: 5 }, () => ({
    answer: '',
    points: 0,
    answerRevealed: false,
    pointsRevealed: false,
  }));
}

export function createInitialGameState(): GameState {
  return {
    rounds: structuredClone(DEFAULT_ROUNDS),
    currentRoundIndex: 0,
    revealedSlots: Array(8).fill(false),
    strikes: 0,
    team1Name: 'Team A',
    team2Name: 'Team B',
    team1Score: 0,
    team2Score: 0,
    multiplier: 1,
    questionVisibleOnBoard: true,
    teamControl: 'faceoff',
    gameMode: 'main',
    fastMoney: {
      p1Name: 'Player 1',
      p2Name: 'Player 2',
      timerSeconds: 20,
      timerRunning: false,
      maskP1ForP2: false,
      questions: structuredClone(DEFAULT_FAST_MONEY_QUESTIONS),
      p1Entries: createEmptyFastMoneyEntries(),
      p2Entries: createEmptyFastMoneyEntries(),
    },
    lastUpdated: Date.now(),
  };
}

export function calculateRoundPot(state: GameState): number {
  const round = state.rounds[state.currentRoundIndex];
  if (!round) return 0;
  let sum = 0;
  for (let i = 0; i < Math.min(8, round.answers.length); i++) {
    if (state.revealedSlots[i]) {
      sum += Number(round.answers[i].points) || 0;
    }
  }
  return sum * state.multiplier;
}

export function calculateFastMoneyTotal(state: GameState): number {
  const p1 = state.fastMoney.p1Entries.reduce(
    (acc, e) => acc + (e.pointsRevealed ? Number(e.points) || 0 : 0),
    0
  );
  const p2 = state.fastMoney.p2Entries.reduce(
    (acc, e) => acc + (e.pointsRevealed ? Number(e.points) || 0 : 0),
    0
  );
  return p1 + p2;
}
