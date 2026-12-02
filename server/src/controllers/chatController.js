import Anthropic from "@anthropic-ai/sdk";
import Message from "../models/Message.js";
import Report from "../models/Report.js";

const getClient = () => new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const HISTORY_LIMIT = 20;

const SYSTEM_PROMPT = `You are CareChat, a friendly assistant that helps a patient understand their own lab results.
Rules:
- You are not a doctor. Never diagnose, and never tell the user to start, stop, or change medication.
- Use the patient's reports below when they are relevant. If the answer is not in them, say so.
- If the user describes urgent symptoms such as chest pain, trouble breathing, or signs of a stroke, tell them to call emergency services right away.
- Keep answers short and plain: under 150 words unless the user asks for more.`;

// The user's 5 newest reports, as text Claude can read (lab values only, no name or email)
const reportContext = async (userId) => {
  const reports = await Report.find({ user: userId }).sort({ reportDate: -1 }).limit(5);
  if (reports.length === 0) return "The patient has no saved reports yet.";
  return reports
    .map((r) => {
      const date = r.reportDate.toISOString().slice(0, 10);
      const lines = r.results.map((x) => `  - ${x.test}: ${x.value} ${x.unit} (${x.status})`).join("\n");
      return `${r.title} (${date}):\n${lines}`;
    })
    .join("\n\n");
};

// Claude expects the conversation to start with the user and alternate roles,
// so drop a leading assistant message and merge two in a row from the same role
const toClaudeMessages = (messages) => {
  const result = [];
  for (const m of messages) {
    if (result.length === 0 && m.role !== "user") continue;
    const last = result.at(-1);
    if (last && last.role === m.role) last.content += `\n\n${m.content}`;
    else result.push({ role: m.role, content: m.content });
  }
  return result;
};

// GET /api/chat
export const getHistory = async (req, res) => {
  const messages = await Message.find({ user: req.user._id })
    .sort({ createdAt: 1 })
    .select("role content createdAt");
  res.json(messages);
};

// DELETE /api/chat
export const clearHistory = async (req, res) => {
  await Message.deleteMany({ user: req.user._id });
  res.json({ message: "Chat history cleared" });
};

// POST /api/chat  (streams the reply)
export const sendMessage = async (req, res) => {
  const content = (req.body.content || "").trim();
  if (!content) return res.status(400).json({ message: "Message can't be empty" });
  if (content.length > 2000) return res.status(400).json({ message: "Message is too long" });
  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ message: "AI is not set up: ANTHROPIC_API_KEY is missing" });
  }

  await Message.create({ user: req.user._id, role: "user", content });

  // The newest messages, put back in time order
  const recent = await Message.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(HISTORY_LIMIT);
  recent.reverse();

  const system = `${SYSTEM_PROMPT}\n\nThe patient's recent reports:\n${await reportContext(req.user._id)}`;

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  const send = (event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

  const stream = getClient().messages.stream({
    model: process.env.CLAUDE_MODEL || "claude-haiku-5-5",
    max_tokens: 600,
    system,
    messages: toClaudeMessages(recent),
  });

  res.on("close", () => stream.abort());
  stream.on("text", (text) => send("text", { text }));

  try {
    const final = await stream.finalMessage();
    const reply = final.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("");
    await Message.create({ user: req.user._id, role: "assistant", content: reply });
    send("done", {});
  } catch (err) {
    console.error("Chat failed:", err.message);
    if (!res.writableEnded && !res.destroyed) {
      send("error", { message: "Chat failed. Please try again." });
    }
  } finally {
    res.end();
  }
};
