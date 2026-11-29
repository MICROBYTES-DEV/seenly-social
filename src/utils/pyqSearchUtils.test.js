import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatSemesterLabel,
  replaceRomanSemestersInText,
  extractDuMeta,
  buildPyqSearchIndex,
  searchAndFilterPyqIndex,
  getSimilarPyqPapers
} from './pyqSearchUtils.js';

test('converts Roman and numeric semesters to ordinal full Semester labels', () => {
  assert.equal(formatSemesterLabel('I'), '1st Semester');
  assert.equal(formatSemesterLabel('II'), '2nd Semester');
  assert.equal(formatSemesterLabel('III'), '3rd Semester');
  assert.equal(formatSemesterLabel('IV'), '4th Semester');
  assert.equal(formatSemesterLabel('VIII'), '8th Semester');
  assert.equal(formatSemesterLabel('3'), '3rd Semester');
  assert.equal(formatSemesterLabel('III-IV'), '3rd-4th Semester');
});

test('replaces Roman semesters inside filename/subtitle text', () => {
  assert.equal(
    replaceRomanSemestersInText('2053100026 - Raat Ka Reporter - Sem VIII (2026)'),
    '2053100026 - Raat Ka Reporter - 8th Semester (2026)'
  );
  assert.equal(
    replaceRomanSemestersInText('Bhartiya Sahitya SEM-III'),
    'Bhartiya Sahitya 3rd Semester'
  );
});

test('extractDuMeta parses Roman and numeric semesters consistently', () => {
  const metaRoman = extractDuMeta({
    subject: 'Raat Ka Reporter',
    keywords: 'UPC:2053100026 | Sem VIII | 2026',
    file_name: '2053100026 - Raat Ka Reporter - Sem VIII.pdf'
  });
  assert.equal(metaRoman.upc, '2053100026');
  assert.equal(metaRoman.year, '2026');
  assert.equal(metaRoman.semNumber, 8);
  assert.equal(metaRoman.sem, '8th Semester');

  const metaSuffix = extractDuMeta({
    subject: 'Bhartiya sahitya 3rd sem',
    keywords: '',
    file_name: 'bhartiya_sahitya_3rd_sem.pdf'
  });
  assert.equal(metaSuffix.semNumber, 3);
  assert.equal(metaSuffix.sem, '3rd Semester');
});

test('smart search handles exact, typo/fuzzy, and Roman/numeric semester queries', () => {
  const samplePapers = [
    {
      id: '1',
      dept: 'HINDI HONS',
      course: 'BA',
      subject: 'Bhartiya Sahitya',
      keywords: 'UPC:2053100026 | Sem III | 2025',
      file_name: 'bhartiya_sahitya_sem_iii.pdf'
    },
    {
      id: '2',
      dept: 'COMMERCE',
      course: 'B.COM',
      subject: 'Business and Macroeconomic Policy',
      keywords: 'Sem VI | 2024',
      file_name: 'macroeconomic_policy.pdf'
    },
    {
      id: '3',
      dept: 'POLITICAL SCIENCE',
      course: 'B.A',
      subject: 'Politics of Globalisation',
      keywords: 'Sem V | 2023',
      file_name: 'politics_globalisation.pdf'
    }
  ];

  const index = buildPyqSearchIndex(samplePapers);

  // Typo / similar match ("bhartya sahit" -> "Bhartiya Sahitya")
  const fuzzyRes = searchAndFilterPyqIndex(index, { searchQuery: 'bhartya sahit' });
  assert.equal(fuzzyRes[0].id, '1');

  // Compact / split-word match ("macro economic" -> "Macroeconomic")
  const compactRes = searchAndFilterPyqIndex(index, { searchQuery: 'macro economic' });
  assert.equal(compactRes[0].id, '2');

  // Roman vs numeric semester cross-match ("3rd semester" finds "Sem III")
  const semRes = searchAndFilterPyqIndex(index, { searchQuery: '3rd semester' });
  assert.equal(semRes[0].id, '1');

  // Abbreviation / synonym match ("bcom" finds "B.COM / COMMERCE")
  const synRes = searchAndFilterPyqIndex(index, { searchQuery: 'bcom' });
  assert.equal(synRes[0].id, '2');
});

test('getSimilarPyqPapers prioritizes same semester and department/course', () => {
  const papers = [
    { id: '1', dept: 'HINDI HONS', course: 'BA', subject: 'Bhartiya Sahitya', keywords: 'Sem III | 2025' },
    { id: '2', dept: 'HINDI HONS', course: 'BA', subject: 'Hindi Natak Evam Ekanki', keywords: 'Sem III | 2024' },
    { id: '3', dept: 'COMMERCE', course: 'B.COM', subject: 'Corporate Accounting', keywords: 'Sem III | 2025' },
    { id: '4', dept: 'HINDI HONS', course: 'BA', subject: 'Raat Ka Reporter', keywords: 'Sem VIII | 2026' }
  ];

  const similar = getSimilarPyqPapers([papers[0]], papers, 3);
  // Same semester + same dept ('2') must rank #1, ahead of same-semester different-dept ('3') and different-semester ('4')
  assert.equal(similar[0].id, '2');
  assert.equal(similar[1].id, '3');
});

test('pins sharedSessionIds #1..#N at top of list followed by related same-semester papers', () => {
  const papers = [
    { id: '10', dept: 'COMMERCE', course: 'B.COM', subject: 'Other Paper', keywords: 'Sem I | 2026' },
    { id: '20', dept: 'HINDI HONS', course: 'BA', subject: 'Shared Paper A', keywords: 'Sem III | 2025' },
    { id: '30', dept: 'HINDI HONS', course: 'BA', subject: 'Related Sem III Paper', keywords: 'Sem III | 2024' },
    { id: '40', dept: 'HINDI HONS', course: 'BA', subject: 'Shared Paper B', keywords: 'Sem III | 2023' }
  ];

  const index = buildPyqSearchIndex(papers);
  const ranked = searchAndFilterPyqIndex(index, {
    sharedSessionIds: ['40', '20']
  });

  // Exact shared order first (#1: '40', #2: '20'), then related same-sem ('30'), then rest ('10')
  assert.deepEqual(ranked.map((p) => p.id), ['40', '20', '30', '10']);
});
