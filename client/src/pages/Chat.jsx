import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { useAuth } from "../context/AuthContext.jsx";
import { api, streamApi } from "../api.js";

const SUGGESTIONS = ["Is my LDL high?", "Explain my latest report simply", "What should I ask my doctor?"];

export default function Chat() {
  const { token } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  // Load saved history once
  useEffect(() => {
    api("/chat", { token })
      .then(setMessages)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  // Keep the newest message in view
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Add streamed text to the last (assistant) message
  const appendToLast = (text) =>
    setMessages((prev) => {
      const copy = [...prev];
      const last = copy[copy.length - 1];
      copy[copy.length - 1] = { ...last, content: last.content + text };
      return copy;
    });

  const send = async (text) => {
    const content = text.trim();
    if (!content || sending) return;
    setInput("");
    setError("");
    setSending(true);
    // Show your message and an empty reply bubble right away
    setMessages((prev) => [...prev, { role: "user", content }, { role: "assistant", content: "" }]);

    try {
      await streamApi("/chat", {
        token,
        body: { content },
        onEvent: (event, data) => {
          if (event === "text") appendToLast(data.text);
          if (event === "error") setError(data.message);
        },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
      // Remove the reply bubble if nothing arrived (an error)
      setMessages((prev) =>
        prev.filter((m, i) => !(i === prev.length - 1 && m.role === "assistant" && m.content === ""))
      );
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    send(input);
  };

  const handleClear = async () => {
    if (!window.confirm("Clear your whole chat history?")) return;
    try {
      await api("/chat", { method: "DELETE", token });
      setMessages([]);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="page">
      <header className="topbar">
        <Link to="/dashboard">← Dashboard</Link>
        <button className="secondary small" onClick={handleClear} disabled={sending || messages.length === 0}>
          Clear history
        </button>
      </header>
      <h1>Ask CareChat</h1>

      <div className="chat-box">
        {loading && <p className="muted">Loading...</p>}
        {!loading && messages.length === 0 && (
          <div>
            <p className="muted">Ask about your reports. Try one of these:</p>
            <div className="chips">
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" className="secondary small" onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={m._id || i} className={`bubble ${m.role}`}>
            {m.role === "assistant" ? <ReactMarkdown>{m.content}</ReactMarkdown> : m.content}
            {sending && i === messages.length - 1 && m.role === "assistant" && <span className="cursor" />}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {error && <p className="error">{error}</p>}

      <form className="chat-form" onSubmit={handleSubmit}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about your reports..."
          maxLength={2000}
          disabled={sending}
        />
        <button type="submit" disabled={sending || !input.trim()}>
          {sending ? "..." : "Send"}
        </button>
      </form>
      <div className="note">AI answers are not medical advice. In an emergency, call 911.</div>
    </div>
  );
}
