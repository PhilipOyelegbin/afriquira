import OpenAI from "openai";
import SYSTEM_PROMPT from "../helpers/sysPrompt.js";
import generateResearchPDF from "./generatePdf.service.js";
import os from "os";

const client = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

const getServerUrl = () => {
  return os.networkInterfaces().lo?.find((i) => {
    return i.family === "IPv4" && i.internal;
  })?.address;
};

const messages = [];
messages.push({
  role: "system",
  content: SYSTEM_PROMPT,
});

async function agent(query, topic) {
  const prompt = `
  You are an academic research assistant.

  Analyze the following research sources and generate a structured report.

  Include:
  - Executive Summary
  - Key Findings
  - Challenges
  - Recommendations
  - Conclusion

  ${query}
  `;

  messages.push({
    role: "user",
    content: prompt,
  });

  const response = await client.responses.create({
    model: "openai/gpt-oss-20b",
    input: messages,
  });

  const formatedTitle = topic.replace(/[^a-z0-9]/gi, "_").toLowerCase();
  await generateResearchPDF(
    response.output_text,
    formatedTitle || "research_paper",
  );

  return {
    message: "PDF generated",
    docLink: `http://${getServerUrl()}/outputs/${formatedTitle || "research_paper"}.pdf`,
  };
}

export default agent;
