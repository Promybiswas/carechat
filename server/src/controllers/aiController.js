import Anthropic from "@anthropic-ai/sdk";
import Report from "../models/Report.js";

// Created when needed, after dotenv has loaded the API key
const getClient = () => new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You explain lab test results in plain, friendly language for a patient.
Rules:
- You are not a doctor. Never diagnose, and never suggest starting or stopping medication.
- For each result, say whether it is low, normal, or high, and what the test generally measures.
- End with 2-3 short questions the patient could ask their doctor.
- Keep it under 200 words. No tables.`;

const rangeText = (r) => {
  const hasLow = typeof r.refLow === "number";
  const hasHigh = typeof r.refHigh === "number";
  if (hasLow && hasHigh) return `normal ${r.refLow}-${r.refHigh}`;
  if (hasHigh) return `normal up to ${r.refHigh}`;
  if (hasLow) return `normal at least ${r.refLow}`;
  return "no range given";
};

const buildPrompt = (report) => {
  const lines = report.results.map(
    (r) => `- ${r.test}: ${r.value} ${r.unit} (${rangeText(r)}) -> ${r.status}`
  );
  return `Report: ${report.title}\nResults:\n${lines.join("\n")}\n\nPlease explain these results.`;
};

// POST /api/reports/:id/analyze  (protected, streams text)
export const analyzeReport = async (req, res) => {
  const report = await Report.findOne({ _id: req.params.id, user: req.user._id });
  if (!report) return res.status(404).json({ message: "Report not found" });
  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ message: "AI is not set up: ANTHROPIC_API_KEY is missing" });
  }

  // Switch this response into a live stream (Server-Sent Events)
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  const send = (event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

  const stream = getClient().messages.stream({
    model: process.env.CLAUDE_MODEL || "claude-haiku-5-5",
    max_tokens: 700,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: buildPrompt(report) }],
  });

  // If the user leaves the page, stop paying for words nobody will read
  res.on("close", () => stream.abort());

  // Each new piece of text goes straight to the browser
  stream.on("text", (text) => send("text", { text }));

  try {
    const final = await stream.finalMessage();
    const fullText = final.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("");
    report.aiSummary = fullText;
    report.aiSummaryAt = new Date();
    await report.save();
    send("done", {});
  } catch (err) {
    console.error("AI analysis failed:", err.message);
    if (!res.writableEnded && !res.destroyed) {
      send("error", { message: "AI analysis failed. Please try again." });
    }
  } finally {
    res.end();
  }
};
