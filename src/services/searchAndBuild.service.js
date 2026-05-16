import fs from "fs-extra";

async function searchAndBuild(topic, countryCode) {
  const requestOptions = {
    method: "POST",
    signal: AbortSignal.timeout(30000),
    maxBodyLength: Infinity,
    headers: {
      "X-API-KEY": process.env.SERPER_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      q: topic,
      gl: countryCode,
    }),
  };

  const apiRequest = await fetch(
    "https://google.serper.dev/scholar",
    requestOptions,
  );
  if (!apiRequest.ok) {
    console.error(`Failed to connect: ${apiRequest.statusText}`);
    throw new Error(`API request failed with status ${apiRequest.status}`);
  }

  const data = await apiRequest.json();
  const cleanedResults = data?.organic.map((item) => ({
    title: item.title,
    summary: item.snippet,
    year: item.year,
    source: item.publicationInfo,
    citations: item.citedBy || 0,
    url: item.link,
  }));
  const rankedData = cleanedResults
    .sort((a, b) => b.citations - a.citations)
    .slice(0, 5);

  const researchContext = buildResearchContext(topic, rankedData);
  return researchContext;
}

function buildResearchContext(topic, papers) {
  let context = `Research Topic:\n${topic}\n\n`;
  context += `Research Sources:\n\n`;

  papers.forEach((paper, index) => {
    context += `${index + 1}. ${paper.title} (${paper.year})\n`;
    context += `Source: ${paper.source}\n`;
    context += `Summary: ${paper.summary}\n`;
    context += `Citations: ${paper.citations}\n`;
    context += `URL: ${paper.url}\n\n`;
  });

  return context;
}

export default searchAndBuild;
