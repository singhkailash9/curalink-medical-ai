/**
 * Ranks research publications by relevance + recency + source credibility.
 * No vector DB needed — keyword overlap + scoring is fast and explainable.
 */

function extractKeywords(text) {
  const stopwords = new Set([
    'the', 'and', 'for', 'with', 'from', 'that', 'this', 'are', 'was',
    'were', 'have', 'has', 'been', 'its', 'not', 'but', 'also', 'can',
    'may', 'more', 'than', 'into', 'our', 'their', 'which', 'when', 'used',
  ]);
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 3 && !stopwords.has(w));
}

function scorePublication(pub, keywords) {
  const titleText = (pub.title || '').toLowerCase();
  const abstractText = (pub.abstract || '').toLowerCase();

  let score = 0;

  for (const kw of keywords) {
    // Title matches worth more than abstract
    if (titleText.includes(kw)) score += 3;
    if (abstractText.includes(kw)) score += 1;
  }

  // Recency bonus
  const year = pub.year || 0;
  if (year >= 2023) score += 4;
  else if (year >= 2021) score += 3;
  else if (year >= 2019) score += 2;
  else if (year >= 2017) score += 1;

  // Source credibility bonus (PubMed is peer-reviewed journal index)
  if (pub.platform === 'PubMed') score += 2;

  // Penalise missing data
  if (!pub.abstract || pub.abstract.length < 50) score -= 2;
  if (!pub.title) score -= 5;

  return score;
}

function rankResults(results, queryText, topN = 8) {
  const keywords = extractKeywords(queryText);

  // Deduplicate by title similarity
  const seen = new Set();
  const deduped = results.filter((r) => {
    const key = (r.title || '').toLowerCase().slice(0, 60);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return deduped
    .map((r) => ({ ...r, _score: scorePublication(r, keywords) }))
    .sort((a, b) => b._score - a._score)
    .slice(0, topN);
}

function rankTrials(trials, queryText, topN = 6) {
  const keywords = extractKeywords(queryText);

  return trials
    .map((t) => {
      const text = `${t.title} ${t.eligibility}`.toLowerCase();
      const score =
        keywords.reduce((acc, kw) => acc + (text.includes(kw) ? 1 : 0), 0) +
        (t.status === 'RECRUITING' ? 3 : t.status === 'ACTIVE_NOT_RECRUITING' ? 1 : 0);
      return { ...t, _score: score };
    })
    .sort((a, b) => b._score - a._score)
    .slice(0, topN);
}

module.exports = { rankResults, rankTrials, extractKeywords };