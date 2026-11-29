const ROMAN_TO_NUM = {
  I: 1,
  II: 2,
  III: 3,
  IV: 4,
  V: 5,
  VI: 6,
  VII: 7,
  VIII: 8,
  IX: 9,
  X: 10,
  XI: 11,
  XII: 12
};

const NUM_TO_ROMAN = Object.fromEntries(
  Object.entries(ROMAN_TO_NUM).map(([roman, num]) => [num, roman])
);

export function toOrdinal(num) {
  const n = Number(num);
  if (!Number.isFinite(n) || n <= 0) return '';
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  const mod10 = n % 10;
  if (mod10 === 1) return `${n}st`;
  if (mod10 === 2) return `${n}nd`;
  if (mod10 === 3) return `${n}rd`;
  return `${n}th`;
}

export function parseSemesterToken(token) {
  const clean = String(token || '').trim().toUpperCase().replace(/(ST|ND|RD|TH)$/i, '');
  if (!clean) return null;
  if (/^\d+$/.test(clean)) {
    const n = parseInt(clean, 10);
    return n >= 1 && n <= 12 ? n : null;
  }
  return ROMAN_TO_NUM[clean] || null;
}

export function formatSemesterLabel(tokenOrNumber) {
  const raw = String(tokenOrNumber || '').trim();
  if (!raw) return '';

  // Handle combined semesters like "III-IV" or "3-4"
  const rangeMatch = raw.match(/^(XII|XI|X|IX|VIII|VII|VI|IV|V|III|II|I|\d{1,2})\s*[-/]\s*(XII|XI|X|IX|VIII|VII|VI|IV|V|III|II|I|\d{1,2})$/i);
  if (rangeMatch) {
    const first = parseSemesterToken(rangeMatch[1]);
    const second = parseSemesterToken(rangeMatch[2]);
    if (first && second) {
      return `${toOrdinal(first)}-${toOrdinal(second)} Semester`;
    }
  }

  const num = parseSemesterToken(raw);
  if (num) return `${toOrdinal(num)} Semester`;
  return raw;
}

/**
 * Replaces Roman or numeric "Sem III" / "Semester IV" / "Sem 2" occurrences in display text
 * with readable ordinal labels like "3rd Semester", "4th Semester", "2nd Semester".
 */
export function replaceRomanSemestersInText(text) {
  if (!text) return '';
  return String(text).replace(
    /\bSem(?:ester)?[\s._-]*(XII|XI|X|IX|VIII|VII|VI|IV|V|III\s*[-/]\s*IV|III|II|I|\d{1,2}(?:st|nd|rd|th)?)\b/gi,
    (_, token) => formatSemesterLabel(token) || _
  );
}

/**
 * Extracts UPC Code, Exam Year, and normalized Semester ("1st Semester", "8th Semester", etc.)
 */
export function extractDuMeta(item) {
  const raw = `${item?.keywords || ''} ${item?.file_name || item?.fileName || ''} ${item?.subject || ''}`;
  const upcMatch = raw.match(/\b(\d{7,12})\b/);
  const yearMatch = raw.match(/\b(202[0-9]|201[5-9])\b/);

  // Match "Sem III", "Semester 4", "SEM-VIII", or "3rd Sem" / "3rd Semester"
  const semPrefixMatch = raw.match(
    /\bSem(?:ester)?[\s._-]*(XII|XI|X|IX|VIII|VII|VI|IV|V|III\s*[-/]\s*IV|III|II|I|\d{1,2}(?:st|nd|rd|th)?)\b/i
  );
  const semSuffixMatch = !semPrefixMatch
    ? raw.match(/\b(\d{1,2}(?:st|nd|rd|th)|XII|XI|X|IX|VIII|VII|VI|IV|V|III|II|I)[\s._-]*Sem(?:ester)?\b/i)
    : null;

  const rawToken = semPrefixMatch ? semPrefixMatch[1] : (semSuffixMatch ? semSuffixMatch[1] : '');
  const semNumber = parseSemesterToken(rawToken);
  const sem = rawToken ? formatSemesterLabel(rawToken) : '';

  return {
    upc: upcMatch ? upcMatch[1] : '',
    year: yearMatch ? yearMatch[1] : '',
    semNumber: semNumber || 0,
    sem
  };
}

export function normalizeSearchText(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[._\-/|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function boundedLevenshtein(a, b, maxDist) {
  const lenA = a.length;
  const lenB = b.length;
  if (Math.abs(lenA - lenB) > maxDist) return maxDist + 1;
  if (a === b) return 0;

  let prev = new Array(lenB + 1);
  let curr = new Array(lenB + 1);
  for (let j = 0; j <= lenB; j++) prev[j] = j;

  for (let i = 1; i <= lenA; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    const chA = a.charCodeAt(i - 1);
    for (let j = 1; j <= lenB; j++) {
      const cost = chA === b.charCodeAt(j - 1) ? 0 : 1;
      const val = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
    [prev, curr] = [curr, prev];
  }
  return prev[lenB];
}

function diceSimilarity(a, b) {
  if (a.length < 2 || b.length < 2) return 0;
  const bigramsA = new Map();
  for (let i = 0; i < a.length - 1; i++) {
    const bg = a.slice(i, i + 2);
    bigramsA.set(bg, (bigramsA.get(bg) || 0) + 1);
  }
  let matches = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const bg = b.slice(i, i + 2);
    const count = bigramsA.get(bg) || 0;
    if (count > 0) {
      matches += 1;
      bigramsA.set(bg, count - 1);
    }
  }
  return (2 * matches) / (a.length - 1 + (b.length - 1));
}

/**
 * Pre-indexes PYQ items once so searching thousands of papers stays < 5ms.
 */
export function buildPyqSearchIndex(items) {
  return (items || []).map((item) => {
    const meta = extractDuMeta(item);
    const cleanSubject = String(item?.subject || '').split('//SEO//')[0].trim();
    const semAliases = meta.semNumber
      ? `${meta.sem} sem ${meta.semNumber} semester ${meta.semNumber} ${NUM_TO_ROMAN[meta.semNumber] || ''} sem ${NUM_TO_ROMAN[meta.semNumber] || ''}`
      : '';
    const fullText = normalizeSearchText(
      `${cleanSubject} ${item?.course || ''} ${item?.dept || ''} ${item?.file_name || item?.fileName || ''} ${item?.keywords || ''} ${meta.upc} ${meta.year} ${semAliases}`
    );
    const subjectNorm = normalizeSearchText(cleanSubject);
    const tokens = Array.from(new Set(fullText.split(' ').filter(Boolean)));

    return {
      item,
      meta,
      subjectNorm,
      fullText,
      compactText: fullText.replace(/\s+/g, ''),
      tokens
    };
  });
}

/**
 * Filters and relevance-ranks PYQ items with exact, prefix, and fuzzy ("milte julte") matching.
 */
export function searchAndFilterPyqIndex(indexedItems, {
  searchQuery = '',
  selectedDept = 'ALL',
  selectedYear = 'ALL',
  selectedSem = 'ALL',
  savedPyqIds = [],
  showSavedOnly = false,
  bundleFilterIds = []
}) {
  const queryNorm = normalizeSearchText(searchQuery);
  const queryCompact = queryNorm.replace(/\s+/g, '');
  const queryTerms = queryNorm ? queryNorm.split(' ').filter(Boolean) : [];
  const bundleSet = bundleFilterIds.length > 0 ? new Set(bundleFilterIds) : null;
  const savedSet = showSavedOnly ? new Set(savedPyqIds) : null;

  const matched = [];

  for (let i = 0; i < indexedItems.length; i++) {
    const entry = indexedItems[i];
    const { item, meta, subjectNorm, fullText, compactText, tokens } = entry;
    const itemId = String(item.id || item.$id);

    if (bundleSet && !bundleSet.has(itemId)) continue;
    if (savedSet && !savedSet.has(itemId)) continue;
    if (selectedDept !== 'ALL' && item.dept !== selectedDept) continue;
    if (selectedYear !== 'ALL' && meta.year !== selectedYear) continue;
    if (selectedSem !== 'ALL' && meta.sem !== selectedSem) continue;

    if (queryTerms.length === 0) {
      matched.push({ item, score: 0 });
      continue;
    }

    let score = 0;
    let strongTermHits = 0;

    // Bonus for full-phrase or compact match
    if (subjectNorm.includes(queryNorm)) score += 120;
    else if (fullText.includes(queryNorm)) score += 80;
    else if (queryCompact.length >= 3 && compactText.includes(queryCompact)) score += 70;

    for (let t = 0; t < queryTerms.length; t++) {
      const term = queryTerms[t];
      if (subjectNorm.includes(term)) {
        score += 35;
        strongTermHits += 1;
        continue;
      }
      if (fullText.includes(term)) {
        score += 22;
        strongTermHits += 1;
        continue;
      }

      // Fuzzy / similar ("milte julte") token matching
      if (term.length >= 3) {
        const maxDist = term.length >= 6 ? 2 : 1;
        let bestTokenScore = 0;
        for (let k = 0; k < tokens.length; k++) {
          const tok = tokens[k];
          if (tok.startsWith(term) || term.startsWith(tok)) {
            bestTokenScore = Math.max(bestTokenScore, 18);
            break;
          }
          const dist = boundedLevenshtein(term, tok, maxDist);
          if (dist <= maxDist) {
            bestTokenScore = Math.max(bestTokenScore, dist === 1 ? 14 : 10);
            break;
          }
          const sim = diceSimilarity(term, tok);
          if (sim >= 0.65) {
            bestTokenScore = Math.max(bestTokenScore, Math.round(sim * 12));
          }
        }
        if (bestTokenScore > 0) {
          score += bestTokenScore;
          strongTermHits += 1;
        }
      }
    }

    // Require all terms for short queries, or >= 50% of terms for multi-word similar queries
    const minHitsRequired = queryTerms.length <= 2 ? queryTerms.length : Math.ceil(queryTerms.length * 0.5);
    if (strongTermHits >= minHitsRequired && score > 0) {
      matched.push({ item, score });
    }
  }

  if (queryTerms.length > 0) {
    matched.sort((a, b) => b.score - a.score);
  }

  return matched.map((m) => m.item);
}
