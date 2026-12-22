const CONTRACTIONS = [
  [/\bi'm\b/g, 'i am'],
  [/\byou're\b/g, 'you are'],
  [/\bwe're\b/g, 'we are'],
  [/\bthey're\b/g, 'they are'],
  [/\bhe's\b/g, 'he is'],
  [/\bshe's\b/g, 'she is'],
  [/\bit's\b/g, 'it is'],
  [/\bthat's\b/g, 'that is'],
  [/\bthere's\b/g, 'there is'],
  [/\bdon't\b/g, 'do not'],
  [/\bdoesn't\b/g, 'does not'],
  [/\bdidn't\b/g, 'did not'],
  [/\bisn't\b/g, 'is not'],
  [/\baren't\b/g, 'are not'],
  [/\bwasn't\b/g, 'was not'],
  [/\bweren't\b/g, 'were not'],
  [/\bwon't\b/g, 'will not'],
  [/\bwouldn't\b/g, 'would not'],
  [/\bshouldn't\b/g, 'should not'],
  [/\bcouldn't\b/g, 'could not'],
  [/\bmustn't\b/g, 'must not'],
  [/\bcan't\b/g, 'cannot'],
  [/\bcannot\b/g, 'cannot'],
  [/\bcan not\b/g, 'cannot'],
  [/\bhaven't\b/g, 'have not'],
  [/\bhasn't\b/g, 'has not'],
  [/\bhadn't\b/g, 'had not'],
  [/\bi'll\b/g, 'i will'],
  [/\byou'll\b/g, 'you will'],
  [/\bwe'll\b/g, 'we will'],
  [/\bthey'll\b/g, 'they will'],
  [/\bhe'll\b/g, 'he will'],
  [/\bshe'll\b/g, 'she will'],
  [/\bit'll\b/g, 'it will'],
  [/\bi've\b/g, 'i have'],
  [/\byou've\b/g, 'you have'],
  [/\bwe've\b/g, 'we have'],
  [/\bthey've\b/g, 'they have'],
  [/\blet's\b/g, 'let us'],
];

export function normalizeEnglish(text) {
  if (!text) return '';
  let s = String(text)
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/—|–/g, ' ')
    .replace(/[.,!?;:"()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  for (const [pattern, replacement] of CONTRACTIONS) {
    s = s.replace(pattern, replacement);
  }

  return s.replace(/'s\b/g, ' is').replace(/\s+/g, ' ').trim();
}

function normalizeSoft(text) {
  return normalizeEnglish(text)
    .replace(/\bi'd\b/g, 'i would')
    .replace(/\bhe'd\b/g, 'he would')
    .replace(/\bshe'd\b/g, 'she would')
    .replace(/\bwe'd\b/g, 'we would')
    .replace(/\bthey'd\b/g, 'they would');
}

function normalizeHad(text) {
  return normalizeEnglish(text)
    .replace(/\bi'd\b/g, 'i had')
    .replace(/\bhe'd\b/g, 'he had')
    .replace(/\bshe'd\b/g, 'she had')
    .replace(/\bwe'd\b/g, 'we had')
    .replace(/\bthey'd\b/g, 'they had');
}

export function checkTranslation(userInput, exercise) {
  const raw = String(userInput || '').trim();
  if (!raw) {
    return { isCorrect: false, matched: null, diff: [], empty: true };
  }

  const candidates = [exercise.en, ...(exercise.accept || [])].filter(Boolean);
  const userNorm = normalizeEnglish(raw);
  const userWould = normalizeSoft(raw);
  const userHad = normalizeHad(raw);

  for (const cand of candidates) {
    const cNorm = normalizeEnglish(cand);
    const cWould = normalizeSoft(cand);
    const cHad = normalizeHad(cand);
    if (
      userNorm === cNorm ||
      userWould === cWould ||
      userHad === cHad
    ) {
      return {
        isCorrect: true,
        matched: cand,
        diff: [],
        empty: false,
      };
    }
  }

  const diff = buildWordDiff(raw, exercise.en);
  return {
    isCorrect: false,
    matched: exercise.en,
    diff,
    empty: false,
  };
}

export function buildWordDiff(userRaw, targetRaw) {
  const clean = (str) =>
    String(str || '')
      .replace(/[’‘`]/g, "'")
      .replace(/[.,!?;:"()]/g, '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);

  const userWords = clean(userRaw);
  const targetWords = clean(targetRaw);

  const m = userWords.length;
  const n = targetWords.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (userWords[i - 1].toLowerCase() === targetWords[j - 1].toLowerCase()) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  const result = [];
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && userWords[i - 1].toLowerCase() === targetWords[j - 1].toLowerCase()) {
      result.push({ type: 'ok', word: targetWords[j - 1] });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      result.push({ type: 'miss', word: targetWords[j - 1] });
      j--;
    } else {
      result.push({ type: 'bad', word: userWords[i - 1] });
      i--;
    }
  }

  return result.reverse();
}

const DISTRACTOR_WORDS = [
  'do',
  'does',
  'did',
  'am',
  'is',
  'are',
  'was',
  'will',
  'would',
  'the',
  'a',
  'an',
  'to',
  'in',
  'on',
  'at',
  'not',
  'have',
  'has',
  'been',
];

function seededHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function buildWordBank(exercise) {
  const words = String(exercise.en || '')
    .replace(/[.,!?;:"]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const seed = seededHash(exercise.id || exercise.en);
  const lowerSet = new Set(words.map((w) => w.toLowerCase()));

  // Add 2–3 helpful distractor tokens not already in sentence
  const extras = [];
  for (let i = 0; i < DISTRACTOR_WORDS.length && extras.length < 3; i++) {
    const candidate = DISTRACTOR_WORDS[(seed + i * 7) % DISTRACTOR_WORDS.length];
    if (!lowerSet.has(candidate)) {
      extras.push(candidate);
      lowerSet.add(candidate);
    }
  }

  const tokens = [...words, ...extras].map((text, idx) => ({
    id: `${exercise.id}-w-${idx}`,
    text,
    sortKey: seededHash(`${exercise.id}-${idx}-${text}`),
  }));

  tokens.sort((a, b) => a.sortKey - b.sortKey);
  return tokens;
}

export function buildChoices(exercise) {
  if (Array.isArray(exercise.choices) && exercise.choices.length >= 2) {
    return [...exercise.choices]
      .map((text, idx) => ({
        text,
        sortKey: seededHash(`${exercise.id}-c-${idx}-${text}`),
      }))
      .sort((a, b) => a.sortKey - b.sortKey)
      .map((item) => item.text);
  }

  // Fallback for custom cards without pre-written choices
  const target = exercise.en;
  const words = target.replace(/[.!?]/g, '').split(/\s+/);
  const swapped =
    words.length >= 3
      ? `${words[1]} ${words[0]} ${words.slice(2).join(' ')}.`
      : `Not ${target.toLowerCase()}`;
  const dropped =
    words.length >= 3 ? `${words.slice(0, -1).join(' ')}.` : `Do ${target.toLowerCase()}`;

  return [target, swapped, dropped]
    .filter((v, idx, arr) => arr.indexOf(v) === idx)
    .map((text, idx) => ({
      text,
      sortKey: seededHash(`${exercise.id}-fc-${idx}-${text}`),
    }))
    .sort((a, b) => a.sortKey - b.sortKey)
    .map((item) => item.text);
}
