const { fetchPubMed, fetchOpenAlex, fetchTrials } = require('./research');
const { rankResults, rankTrials, extractKeywords } = require('./ranker');
const { callLLM } = require('./llm');

/**
 * Build an expanded query by merging disease context with user query.
 * This ensures "deep brain stimulation" becomes "deep brain stimulation Parkinson's disease".
 */
function expandQuery(query, context) {
  const { disease = '', location = '' } = context || {};
  const parts = [query];
  if (disease && !query.toLowerCase().includes(disease.toLowerCase())) {
    parts.push(disease);
  }
  return parts.join(' ');
}

/**
 * Build the LLM prompt with full context.
 */
function buildPrompt(query, context, history, topPubs, topTrials) {
  const { disease = '', patientName = '', location = '' } = context || {};

  const patientLine = patientName ? `Patient: ${patientName}` : '';
  const diseaseLine = disease ? `Disease focus: ${disease}` : '';
  const locationLine = location ? `Location: ${location}` : '';
  const contextBlock = [patientLine, diseaseLine, locationLine].filter(Boolean).join('\n');

  const historyBlock = history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'User' : 'Curalink'}: ${m.content.slice(0, 300)}`)
    .join('\n');

  const pubsBlock = topPubs
    .map(
      (p, i) =>
        `[${i + 1}] "${p.title}" — ${p.authors?.slice(0, 2).join(', ') || 'Unknown'} (${p.year || 'n/a'}, ${p.platform})\n    ${p.abstract?.slice(0, 250) || 'No abstract available.'}`
    )
    .join('\n\n');

  const trialsBlock = topTrials.length
    ? topTrials
        .map(
          (t, i) =>
            `[T${i + 1}] "${t.title}" — Status: ${t.status} — Location: ${t.location}`
        )
        .join('\n')
    : 'No relevant clinical trials found.';

  return `You are Curalink, an expert AI medical research assistant. Your responses are evidence-based, structured, and cite sources precisely. You never fabricate studies or statistics. When unsure, say so.

${contextBlock ? `PATIENT CONTEXT:\n${contextBlock}\n` : ''}
CONVERSATION HISTORY:
${historyBlock || 'This is the start of the conversation.'}

CURRENT USER QUERY:
${query}

RETRIEVED RESEARCH PUBLICATIONS (use these as your primary source):
${pubsBlock || 'No publications retrieved.'}

RETRIEVED CLINICAL TRIALS:
${trialsBlock}

INSTRUCTIONS:
Respond with the following structure. Be concise but substantive. Cite publications as [1], [2], etc.

## Condition Overview
2–3 sentences summarising the condition or topic in context of the query.

## Research Insights
Key findings from the retrieved publications. Cite every claim with [n]. 3–5 bullet points.

## Clinical Relevance
What the research means for treatment or management. Practical takeaways.

## Important Caveats
Limitations of current evidence, or advice to consult a specialist.

Do not invent any study, statistic, or author not listed above. If publications are insufficient, say so honestly.`;
}

/**
 * Main pipeline function called by the chat route.
 */
async function runPipeline(query, context, history, model) {
  const expandedQuery = expandQuery(query, context);
  const { disease = '' } = context || {};

  console.log(`\n[Pipeline] Query: "${query}"`);
  console.log(`[Pipeline] Expanded: "${expandedQuery}"`);
  console.log(`[Pipeline] Fetching from PubMed, OpenAlex, ClinicalTrials...`);

  // Fetch all sources in parallel — broad pool first
  const [pubmedRaw, openalexRaw, trialsRaw] = await Promise.all([
    fetchPubMed(expandedQuery, 80),
    fetchOpenAlex(expandedQuery, 80),
    fetchTrials(disease || query, query, 40),
  ]);

  console.log(
    `[Pipeline] Raw results — PubMed: ${pubmedRaw.length}, OpenAlex: ${openalexRaw.length}, Trials: ${trialsRaw.length}`
  );

  // Merge and rank publications
  const allPubs = [...pubmedRaw, ...openalexRaw];
  const topPubs = rankResults(allPubs, expandedQuery, 8);
  const topTrials = rankTrials(trialsRaw, expandedQuery, 6);

  console.log(`[Pipeline] After ranking — Top pubs: ${topPubs.length}, Top trials: ${topTrials.length}`);

  // Build prompt and call LLM
  const prompt = buildPrompt(query, context, history, topPubs, topTrials);
  const answer = await callLLM(prompt, model);

  // Prepare clean source objects for the frontend
  const sources = topPubs.map((p) => ({
    title: p.title,
    url: p.url,
    authors: p.authors || [],
    year: p.year,
    platform: p.platform,
    snippet: p.abstract?.slice(0, 200) || '',
  }));

  const trials = topTrials.map(({ _score, ...t }) => t);

  return { answer, sources, trials };
}

module.exports = { runPipeline };