const axios = require('axios');
const { parseStringPromise } = require('xml2js');

// ─── PubMed ──────────────────────────────────────────────────────────────────

async function fetchPubMed(query, count = 80) {
  try {
    const searchRes = await axios.get(
      'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi',
      {
        params: {
          db: 'pubmed',
          term: query,
          retmax: Math.min(count, 100),
          sort: 'pub date',
          retmode: 'json',
        },
        timeout: 10000,
      }
    );

    const ids = searchRes.data.esearchresult?.idlist || [];
    if (ids.length === 0) return [];

    // Batch into chunks of 50 to stay within NCBI soft limits
    const BATCH = 50;
    const batches = [];
    for (let i = 0; i < ids.length; i += BATCH) {
      batches.push(ids.slice(i, i + BATCH));
    }

    const allArticles = [];
    for (const batch of batches) {
      try {
        const fetchRes = await axios.get(
          'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi',
          {
            params: { db: 'pubmed', id: batch.join(','), retmode: 'xml' },
            timeout: 15000,
          }
        );
        const parsed = await parseStringPromise(fetchRes.data, { explicitArray: true });
        const articles = parsed.PubmedArticleSet?.PubmedArticle || [];
        allArticles.push(...articles);
      } catch (batchErr) {
        console.warn('PubMed batch fetch error:', batchErr.message);
      }
    }

    return allArticles.map((a) => {
      try {
        const med = a.MedlineCitation[0];
        const art = med.Article[0];
        const pmid = med.PMID?.[0]?._ || med.PMID?.[0] || '';
        const abstractTexts = art.Abstract?.[0]?.AbstractText || [];
        const abstract = abstractTexts
          .map((t) => (typeof t === 'string' ? t : t._ || ''))
          .join(' ');

        const authors = (art.AuthorList?.[0]?.Author || [])
          .slice(0, 3)
          .map((au) => [au.ForeName?.[0], au.LastName?.[0]].filter(Boolean).join(' '));

        return {
          title: typeof art.ArticleTitle?.[0] === 'string'
            ? art.ArticleTitle[0]
            : art.ArticleTitle?.[0]?._ || 'Untitled',
          abstract: abstract.trim(),
          authors,
          year: parseInt(art.Journal?.[0]?.JournalIssue?.[0]?.PubDate?.[0]?.Year?.[0]) || null,
          url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
          platform: 'PubMed',
        };
      } catch {
        return null;
      }
    }).filter(Boolean);
  } catch (err) {
    console.error('PubMed fetch error:', err.message);
    return [];
  }
}

// ─── OpenAlex ─────────────────────────────────────────────────────────────────

async function fetchOpenAlex(query, count = 100) {
  try {
    const res = await axios.get('https://api.openalex.org/works', {
      params: {
        search: query,
        'per-page': Math.min(count, 200),
        sort: 'relevance_score:desc',
        filter: 'from_publication_date:2018-01-01',
      },
      headers: { 'User-Agent': 'Curalink/1.0 (research assistant)' },
      timeout: 10000,
    });

    return (res.data.results || []).map((w) => {
      // Reconstruct abstract from inverted index
      let abstract = '';
      if (w.abstract_inverted_index) {
        const words = {};
        for (const [word, positions] of Object.entries(w.abstract_inverted_index)) {
          for (const pos of positions) words[pos] = word;
        }
        abstract = Object.keys(words)
          .sort((a, b) => a - b)
          .map((k) => words[k])
          .join(' ')
          .slice(0, 500);
      }

      return {
        title: w.title || 'Untitled',
        abstract,
        authors: (w.authorships || []).slice(0, 3).map((a) => a.author?.display_name).filter(Boolean),
        year: w.publication_year || null,
        url: w.doi ? `https://doi.org/${w.doi}` : (w.id || '#'),
        platform: 'OpenAlex',
      };
    });
  } catch (err) {
    console.error('OpenAlex fetch error:', err.message);
    return [];
  }
}

// ─── ClinicalTrials ───────────────────────────────────────────────────────────

async function fetchTrials(disease, query, count = 50) {
  try {
    const res = await axios.get('https://clinicaltrials.gov/api/v2/studies', {
      params: {
        'query.cond': disease || query,
        'query.term': query,
        pageSize: count,
        format: 'json',
      },
      timeout: 10000,
    });

    return (res.data.studies || []).map((s) => {
      try {
        const p = s.protocolSection;
        const contacts = p.contactsLocationsModule?.centralContacts || [];
        const locs = p.contactsLocationsModule?.locations || [];
        return {
          title: p.identificationModule?.briefTitle || 'Untitled Trial',
          status: p.statusModule?.overallStatus || 'Unknown',
          eligibility: p.eligibilityModule?.eligibilityCriteria?.slice(0, 400) || '',
          location: locs.length > 0
            ? [locs[0].city, locs[0].country].filter(Boolean).join(', ')
            : 'Location not specified',
          contact: contacts.length > 0
            ? `${contacts[0].name || ''} ${contacts[0].phone ? '· ' + contacts[0].phone : ''}`.trim()
            : 'Contact not listed',
          nctId: p.identificationModule?.nctId || '',
        };
      } catch {
        return null;
      }
    }).filter(Boolean);
  } catch (err) {
    console.error('ClinicalTrials fetch error:', err.message);
    return [];
  }
}

module.exports = { fetchPubMed, fetchOpenAlex, fetchTrials };