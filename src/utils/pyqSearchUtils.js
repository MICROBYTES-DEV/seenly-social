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

const SEARCH_SYNONYMS = {
  bcom: 'b com commerce',
  ba: 'b a',
  hons: 'honours',
  honours: 'hons',
  pol: 'political',
  eco: 'economics',
  hist: 'history',
  eng: 'english',
  comm: 'commerce',
  prog: 'programme',
  sem: 'semester',
  aihc: 'archaeology ancient indian history',
  vyavharik: 'vyavaharik',
  bhartya: 'bhartiya',
  bharatiya: 'bhartiya',
  sahit: 'sahitya'
};

export function normalizeSearchText(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[._\-/|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function expandQuerySynonyms(terms) {
  const expanded = [];
  for (const t of terms) {
    expanded.push(t);
    if (SEARCH_SYNONYMS[t]) {
      expanded.push(...SEARCH_SYNONYMS[t].split(' '));
    }
  }
  return Array.from(new Set(expanded));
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

const INTEREST_STORAGE_KEY = 'seenly_pyq_interest_v1';

export function getPyqInterestProfile() {
  try {
    if (typeof localStorage === 'undefined') return { depts: {}, sems: {}, terms: {} };
    const raw = JSON.parse(localStorage.getItem(INTEREST_STORAGE_KEY) || '{}');
    return {
      depts: raw?.depts && typeof raw.depts === 'object' ? raw.depts : {},
      sems: raw?.sems && typeof raw.sems === 'object' ? raw.sems : {},
      terms: raw?.terms && typeof raw.terms === 'object' ? raw.terms : {}
    };
  } catch {
    return { depts: {}, sems: {}, terms: {} };
  }
}

export function recordPyqInterest(type, payload = {}) {
  try {
    if (typeof localStorage === 'undefined') return;
    const weight = type === 'download' ? 5 : type === 'save' ? 4 : type === 'view' ? 3 : 2;
    const profile = getPyqInterestProfile();

    const bump = (map, key, amt) => {
      const k = String(key || '').trim().toLowerCase();
      if (!k || k === 'all' || k.length < 2) return;
      map[k] = Math.min(100, (Number(map[k]) || 0) + amt);
    };

    if (payload.dept) bump(profile.depts, payload.dept, weight);
    if (payload.semNumber) bump(profile.sems, `sem_${payload.semNumber}`, weight);

    const text = normalizeSearchText(`${payload.subject || ''} ${payload.query || ''}`);
    for (const tok of text.split(' ')) {
      if (tok.length >= 3 && !STOP_WORDS.has(tok)) {
        bump(profile.terms, tok, Math.max(1, Math.floor(weight / 2)));
      }
    }

    // Keep top 40 terms to stay ultra-lightweight
    const termEntries = Object.entries(profile.terms)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 40);
    profile.terms = Object.fromEntries(termEntries);

    localStorage.setItem(INTEREST_STORAGE_KEY, JSON.stringify(profile));
  } catch {}
}

function computeInterestScore(entry, profile) {
  if (!profile) return 0;
  let score = 0;
  const deptKey = String(entry.item.dept || '').trim().toLowerCase();
  if (deptKey && profile.depts[deptKey]) score += Math.min(30, profile.depts[deptKey] * 1.5);
  if (entry.meta.semNumber && profile.sems[`sem_${entry.meta.semNumber}`]) {
    score += Math.min(35, profile.sems[`sem_${entry.meta.semNumber}`] * 2);
  }
  for (const tok of entry.tokens) {
    if (profile.terms[tok]) score += Math.min(15, profile.terms[tok]);
  }
  return score;
}

/**
 * Filters and relevance-ranks PYQ items with:
 * 1) Pinned shared papers (#1, #2, ...) + related same-semester papers right below them
 * 2) Logical search sequence (exact -> all-words -> fuzzy/similar)
 * 3) Personalized user interest & popularity ordering during normal browsing
 */
export function searchAndFilterPyqIndex(indexedItems, {
  searchQuery = '',
  selectedDept = 'ALL',
  selectedYear = 'ALL',
  selectedSem = 'ALL',
  savedPyqIds = [],
  showSavedOnly = false,
  sharedSessionIds = [],
  interestProfile = null
}) {
  const queryNorm = normalizeSearchText(searchQuery);
  const queryCompact = queryNorm.replace(/\s+/g, '');
  const rawTerms = queryNorm ? queryNorm.split(' ').filter(Boolean) : [];
  const queryTerms = expandQuerySynonyms(rawTerms);
  const savedSet = showSavedOnly ? new Set(savedPyqIds) : null;
  const sharedOrderMap = new Map((sharedSessionIds || []).map((id, idx) => [String(id), idx]));

  const sharedEntries = [];
  const otherMatched = [];

  for (let i = 0; i < indexedItems.length; i++) {
    const entry = indexedItems[i];
    const { item, meta, subjectNorm, fullText, compactText, tokens } = entry;
    const itemId = String(item.id || item.$id);

    if (savedSet && !savedSet.has(itemId)) continue;
    if (selectedDept !== 'ALL' && item.dept !== selectedDept) continue;
    if (selectedYear !== 'ALL' && meta.year !== selectedYear) continue;
    if (selectedSem !== 'ALL' && meta.sem !== selectedSem) continue;

    if (queryTerms.length === 0) {
      if (sharedOrderMap.has(itemId)) {
        sharedEntries.push({ item, entry, order: sharedOrderMap.get(itemId) });
      } else {
        const popBoost = (Number(item.downloads_count) || 0) * 2 + (Number(item.shares_count) || 0) * 3;
        const intBoost = computeInterestScore(entry, interestProfile);
        otherMatched.push({ item, entry, score: intBoost + popBoost });
      }
      continue;
    }

    let score = 0;
    let strongTermHits = 0;

    // Tier 1: Exact phrase / compact match
    if (subjectNorm === queryNorm) score += 250;
    else if (subjectNorm.startsWith(queryNorm)) score += 170;
    else if (subjectNorm.includes(queryNorm)) score += 130;
    else if (fullText.includes(queryNorm)) score += 90;
    else if (queryCompact.length >= 3 && compactText.includes(queryCompact)) score += 75;

    for (let t = 0; t < queryTerms.length; t++) {
      const term = queryTerms[t];
      if (subjectNorm.includes(term)) {
        score += 38;
        strongTermHits += 1;
        continue;
      }
      if (fullText.includes(term)) {
        score += 22;
        strongTermHits += 1;
        continue;
      }

      // Tier 3: Fuzzy / similar ("halka sa idhar udhar") token matching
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

    const minHitsRequired = queryTerms.length <= 2 ? queryTerms.length : Math.ceil(queryTerms.length * 0.5);
    if (strongTermHits >= minHitsRequired && score > 0) {
      const intBoost = computeInterestScore(entry, interestProfile) * 0.25;
      otherMatched.push({ item, entry, score: score + intBoost });
    }
  }

  // If shared papers are active (and no search query), place shared #1..#N first,
  // then immediately rank related same-semester/dept papers right below them!
  if (queryTerms.length === 0 && sharedEntries.length > 0) {
    sharedEntries.sort((a, b) => a.order - b.order);
    const sharedTargets = sharedEntries.map((s) => s.item);
    const similarIds = new Map(
      getSimilarPyqPapers(sharedTargets, otherMatched.map((m) => m.item), 12)
        .map((p, idx) => [String(p.id || p.$id), 1000 - idx * 20])
    );

    otherMatched.sort((a, b) => {
      const aid = String(a.item.id || a.item.$id);
      const bid = String(b.item.id || b.item.$id);
      const simA = similarIds.get(aid) || 0;
      const simB = similarIds.get(bid) || 0;
      if (simA !== simB) return simB - simA;
      return b.score - a.score;
    });

    return [...sharedTargets, ...otherMatched.map((m) => m.item)];
  }

  otherMatched.sort((a, b) => b.score - a.score);
  return otherMatched.map((m) => m.item);
}

const STOP_WORDS = new Set([
  'and', 'the', 'of', 'in', 'to', 'for', 'with', 'a', 'an', 'ka', 'ke', 'ki',
  'evam', 'aur', 'paper', 'question', 'du', 'semester', 'sem', 'pdf', 'old', 'course'
]);

/**
 * Suggests closest similar PYQ papers (prioritizing same Semester, Dept, Course & Subject overlap).
 */
export function getSimilarPyqPapers(targetPapers, allItems, limit = 6) {
  const targets = Array.isArray(targetPapers) ? targetPapers.filter(Boolean) : [targetPapers].filter(Boolean);
  if (targets.length === 0 || !Array.isArray(allItems) || allItems.length === 0) return [];

  const targetIds = new Set(targets.map((p) => String(p.id || p.$id)));
  const targetMetas = targets.map((p) => ({
    semNumber: extractDuMeta(p).semNumber,
    dept: String(p.dept || '').toUpperCase(),
    course: String(p.course || '').toUpperCase(),
    words: new Set(
      normalizeSearchText(String(p.subject || '').split('//SEO//')[0])
        .split(' ')
        .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
    )
  }));

  const scored = [];

  for (let i = 0; i < allItems.length; i++) {
    const candidate = allItems[i];
    const cid = String(candidate.id || candidate.$id);
    if (targetIds.has(cid)) continue;

    const cMeta = extractDuMeta(candidate);
    const cDept = String(candidate.dept || '').toUpperCase();
    const cCourse = String(candidate.course || '').toUpperCase();
    const cWords = normalizeSearchText(String(candidate.subject || '').split('//SEO//')[0])
      .split(' ')
      .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));

    let bestScore = 0;
    for (const tm of targetMetas) {
      let score = 0;
      if (tm.semNumber && cMeta.semNumber === tm.semNumber) score += 100;
      if (tm.dept && cDept === tm.dept) score += 45;
      if (tm.course && cCourse === tm.course) score += 30;
      for (const w of cWords) {
        if (tm.words.has(w)) score += 18;
      }
      if (score > bestScore) bestScore = score;
    }

    if (bestScore >= 45) {
      scored.push({ candidate, score: bestScore });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.candidate);
}
