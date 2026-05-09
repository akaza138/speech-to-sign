const FILLER_WORDS = new Set(['um', 'uh', 'er', 'ah', 'like', 'the', 'an', 'is', 'am', 'are', 'was', 'were', 'be', 'been', 'being']);

const SIGN_GLOSS_MAP: Record<string, string> = {
    'hello': 'HELLO',
    'hi': 'HELLO',
    'hey': 'HELLO',
    'i': 'ME',
    'me': 'ME',
    'my': 'ME',
    'you': 'YOU',
    'your': 'YOU',
    'college': 'COLLEGE',
    'school': 'COLLEGE',
    'university': 'COLLEGE',
    'go': 'GO',
    'going': 'GO',
    'went': 'GO',
    'name': 'NAME',
    'love': 'LOVE',
    'like': 'LOVE',
    'eat': 'EAT',
    'food': 'EAT',
    'water': 'WATER',
    'drink': 'WATER',
    'thank': 'THANK_YOU',
    'thanks': 'THANK_YOU',
    'good': 'GOOD',
    'morning': 'MORNING',
    'dance': 'DANCE',
    'run': 'RUN',
    'walk': 'WALK',
    'jump': 'JUMP',
    'kick': 'KICK',
    'punch': 'PUNCH',
};

const NUMBER_WORDS: Record<string, string> = {
    'one': '1', 'two': '2', 'three': '3', 'four': '4', 'five': '5',
    'six': '6', 'seven': '7', 'eight': '8', 'nine': '9'
};

/**
 * Converts natural speech into ASL-like Gloss tokens.
 * 1. Lowercase and remove punctuation.
 * 2. Filter out common filler words and articles.
 * 3. Map common words to their Gloss equivalent.
 * 4. Map numbers and single characters (alphabets/digits).
 */
export const tokenizeTranscript = (text: string): string[] => {
    if (!text) return [];

    const words = text.toLowerCase()
        .replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "")
        .split(/\s+/);

    const tokens = words
        .filter(word => {
            if (!word) return false;
            if (word === 'a') return true; // Keep 'a' for alphabet support
            return !FILLER_WORDS.has(word);
        })
        .flatMap(word => {
            if (word === 'alphabets' || word === 'alphabet') {
                return 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
            }
            if (NUMBER_WORDS[word]) return NUMBER_WORDS[word];
            if (word.length === 1 && /[a-z1-9]/.test(word)) return word.toUpperCase();
            return SIGN_GLOSS_MAP[word] || word.toUpperCase();
        });

    return tokens;
};
