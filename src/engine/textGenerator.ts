import words from '../data/words.json';

function shuffle<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function capitalize(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function generateWords(count: number): string {
  const result: string[] = [];
  while (result.length < count) {
    const shuffled = shuffle(words);
    result.push(...shuffled);
  }
  return result.slice(0, count).join(' ');
}

export function generateSentences(wordCount: number): string {
  const pool: string[] = [];
  while (pool.length < wordCount) {
    pool.push(...shuffle(words));
  }
  const allWords = pool.slice(0, wordCount);

  const sentences: string[] = [];
  let i = 0;
  while (i < allWords.length) {
    const sentenceLen = Math.min(randInt(5, 10), allWords.length - i);
    const sentenceWords = allWords.slice(i, i + sentenceLen);
    sentenceWords[0] = capitalize(sentenceWords[0]);
    sentenceWords[sentenceWords.length - 1] += '.';
    sentences.push(sentenceWords.join(' '));
    i += sentenceLen;
  }

  return sentences.join(' ');
}

export function generateTimedText(grammar = false): string {
  return grammar ? generateSentences(500) : generateWords(500);
}
