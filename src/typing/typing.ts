const SENTENCES = [
  "The rain stopped just before the bus came around the corner.",
  "She keeps a spare key under the third pot from the left.",
  "Nobody at the table wanted to be the first to leave.",
  "A good chair will do more for your back than a week of rest.",
  "He wrote the whole letter by hand and then forgot to post it.",
  "Turn left at the bakery, then follow the smell of coffee.",
  "The cat waited by the door as if it had an appointment.",
  "Most of the work was done quietly, long before anyone noticed.",
  "We packed too many books and not nearly enough socks.",
  "The market opens at six, but the best fish is gone by seven.",
  "It took three tries to fold the map back into its cover.",
  "My brother plays the same four songs, and he plays them well.",
  "They painted the kitchen yellow so mornings would feel warmer.",
  "You can hear the sea from the back room when the wind is right.",
  "The recipe says ten minutes, but the oven has its own ideas.",
  "Somebody left an umbrella on the train again this evening.",
  "The lights went out, so we finished the game by candle.",
  "Her first garden grew nothing but one very proud tomato.",
  "Take the stairs if you're early and the lift if you're not.",
  "The old clock runs five minutes fast, and everyone knows it.",
];

/** Enough for the longest test at a very fast pace. */
const TEXT_LENGTH = 1500;

/** The sentences in an order set by the round number, so a round always gets the same text. */
export function buildText(round: number) {
  let seed = round * 7919;
  const random = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const picked: string[] = [];
  while (picked.join(" ").length <= TEXT_LENGTH) {
    const deck = [...SENTENCES];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    picked.push(...deck);
  }
  return picked.join(" ");
}

export type Entry = {
  typed: string;
  /** Every character typed, including ones deleted later. */
  strokes: number;
  mistakes: number;
  /** How often each expected key was missed. */
  missed: Record<string, number>;
};
export const EMPTY: Entry = { typed: "", strokes: 0, mistakes: 0, missed: {} };

/** Takes the text box's new value and counts whatever was added since last time. */
export function applyInput(entry: Entry, text: string, value: string): Entry {
  const typed = value.replaceAll("\n", "").slice(0, text.length);
  let same = 0;
  while (same < typed.length && typed[same] === entry.typed[same]) same++;
  let { strokes, mistakes } = entry;
  const missed = { ...entry.missed };
  for (let i = same; i < typed.length; i++) {
    strokes++;
    if (typed[i] === text[i]) continue;
    mistakes++;
    const key = text[i] === " " ? "Space" : text[i].toUpperCase();
    missed[key] = (missed[key] ?? 0) + 1;
  }
  return { typed, strokes, mistakes, missed };
}

export function scoreOf(entry: Entry, text: string, seconds: number) {
  let correct = 0;
  for (let i = 0; i < entry.typed.length; i++) if (entry.typed[i] === text[i]) correct++;
  return {
    wpm: seconds > 0 ? Math.round(correct / 5 / (seconds / 60)) : 0,
    accuracy: entry.strokes ? Math.round(((entry.strokes - entry.mistakes) / entry.strokes) * 100) : 100,
  };
}

export const mostMissed = (entry: Entry, count = 3) =>
  Object.entries(entry.missed).sort((a, b) => b[1] - a[1]).slice(0, count).map(([key]) => key);

const PUNCTUATION: Record<string, string> = { " ": "Space", ",": "Comma", ".": "Period", "'": "Quote" };

/** The physical key for a character. Phone keyboards don't report which key was pressed. */
export const codeFor = (character: string) =>
  /^[a-z]$/i.test(character) ? `Key${character.toUpperCase()}` : PUNCTUATION[character];
