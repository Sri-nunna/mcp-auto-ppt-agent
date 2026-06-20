const DEFAULT_TIMEOUT_MS = 8000;

async function fetchJson(url, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "ppt-generator-agent/1.0"
      }
    });

    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }

    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

function cleanTopic(topic) {
  return String(topic || "").trim();
}

function splitKeywords(topic) {
  return cleanTopic(topic)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((part) => part.length > 2)
    .slice(0, 6);
}

async function fetchWikipediaSummary(topic) {
  const query = encodeURIComponent(cleanTopic(topic));
  const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${query}&format=json&origin=*`;
  const searchData = await fetchJson(searchUrl);
  const bestMatch = searchData?.query?.search?.[0];

  if (!bestMatch?.title) {
    return null;
  }

  const title = encodeURIComponent(bestMatch.title);
  const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${title}`;

  try {
    const summaryData = await fetchJson(summaryUrl);
    return {
      title: summaryData.title || bestMatch.title,
      extract: summaryData.extract || "",
      url: summaryData?.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${title}`
    };
  } catch {
    return {
      title: bestMatch.title,
      extract: bestMatch.snippet ? bestMatch.snippet.replace(/<[^>]+>/g, "") : "",
      url: `https://en.wikipedia.org/wiki/${title}`
    };
  }
}

async function fetchGdeltArticles(topic) {
  const query = encodeURIComponent(cleanTopic(topic));
  const url = `https://api.gdeltproject.org/api/v2/doc/doc?query=${query}&mode=ArtList&format=json&maxrecords=5&sort=HybridRel`;

  try {
    const data = await fetchJson(url);
    const articles = Array.isArray(data?.articles) ? data.articles : [];

    return articles.slice(0, 5).map((article) => ({
      title: article.title || article.seendate || "Recent article",
      source: article.sourceCountry || article.source || "News",
      url: article.url || "",
      publishedAt: article.seendate || "",
      snippet: article.snippet || article.title || ""
    }));
  } catch {
    return [];
  }
}

function deriveLiveSignals(topic, wiki, articles) {
  const keywords = splitKeywords(topic);
  const signals = [];

  if (wiki?.extract) {
    signals.push(wiki.extract.split(".")[0]);
  }

  articles.slice(0, 3).forEach((article) => {
    if (article?.title) signals.push(article.title);
  });

  keywords.forEach((keyword) => {
    signals.push(`Current focus around ${keyword}`);
  });

  return [...new Set(signals)].filter(Boolean).slice(0, 8);
}

export async function fetchLiveTopicBrief(topic) {
  const [wiki, articles] = await Promise.all([
    fetchWikipediaSummary(topic),
    fetchGdeltArticles(topic)
  ]);

  const signals = deriveLiveSignals(topic, wiki, articles);

  return {
    topic: cleanTopic(topic),
    keywords: splitKeywords(topic),
    wiki,
    articles,
    signals,
    fetchedAt: new Date().toISOString(),
    sourceCount: Number(Boolean(wiki)) + articles.length
  };
}