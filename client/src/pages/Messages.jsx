import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../AuthContext.jsx";

function timeShort(value) {
  if (!value) return "";
  const d = new Date(value);
  const sameDay = d.toDateString() === new Date().toDateString();
  return sameDay
    ? d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function timeFull(value) {
  if (!value) return "";
  return new Date(value).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

function threadSubtitle(t) {
  if (t.claimStatus === "sighting") {
    return t.iAmReporter ? `Sighting from ${t.other.name}` : `Owner: ${t.other.name}`;
  }
  return t.iAmReporter ? `Claim by ${t.other.name}` : `Finder: ${t.other.name}`;
}

export default function Messages() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [threads, setThreads] = useState([]);
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [error, setError] = useState("");
  const [activeKey, setActiveKey] = useState("");
  const [messages, setMessages] = useState([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState("");
  const bodyRef = useRef(null);
  const threadsRef = useRef(threads);
  const initialised = useRef(false);

  threadsRef.current = threads;

  const loadThreads = useCallback(() => {
    return api("/messages/threads")
      .then((data) => {
        const list = data.threads || [];
        setThreads(list);
        threadsRef.current = list;
        setError("");
        return list;
      })
      .catch((err) => {
        setError(err.message);
        return [];
      });
  }, []);

  useEffect(() => {
    loadThreads().then((list) => {
      if (!initialised.current) {
        initialised.current = true;
        const item = searchParams.get("item");
        const withId = searchParams.get("with");
        let chosen = "";
        if (item && withId) {
          const match =
            list.find((t) => String(t.item._id) === item && String(t.other._id) === withId) ||
            list.find((t) => String(t.item._id) === item);
          if (match) chosen = match.key;
        }
        if (!chosen && list.length) chosen = list[0].key;
        setActiveKey(chosen);
      }
      setLoadingThreads(false);
    });
    // Run once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const active = threads.find((t) => t.key === activeKey) || null;

  useEffect(() => {
    if (!activeKey) {
      setMessages([]);
      setChatError("");
      return;
    }
    const thread = threadsRef.current.find((t) => t.key === activeKey);
    if (!thread) return;

    let alive = true;
    setLoadingMsgs(true);
    setChatError("");
    api(`/messages/thread/${thread.item._id}/${thread.other._id}`)
      .then((data) => {
        if (!alive) return;
        setMessages(data.messages || []);
        setThreads((list) => list.map((t) => (t.key === activeKey ? { ...t, unread: 0 } : t)));
        window.dispatchEvent(new Event("lnf:refresh"));
      })
      .catch((err) => alive && setChatError(err.message))
      .finally(() => alive && setLoadingMsgs(false));

    return () => {
      alive = false;
    };
  }, [activeKey]);

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [messages]);

  async function send(e) {
    e.preventDefault();
    const body = text.trim();
    if (!body || !active) return;
    setSending(true);
    setChatError("");
    try {
      const data = await api(`/messages/thread/${active.item._id}/${active.other._id}`, {
        method: "POST",
        body: { text: body },
      });
      setMessages((list) => [...list, data.message]);
      setText("");
      window.dispatchEvent(new Event("lnf:refresh"));
      loadThreads();
    } catch (err) {
      setChatError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="messages-page">
      <div className="report-head">
        <span className="eyebrow">Inbox</span>
        <h1>Messages</h1>
        <p className="muted">
          Chat with the finder or owner to plan the handover. Be clear about the time and place.
        </p>
      </div>

      {error && <p className="error">{error}</p>}

      {loadingThreads ? (
        <div className="page-loading" role="status">
          <span className="loader" aria-hidden="true" />
          <span className="muted">Loading conversations...</span>
        </div>
      ) : threads.length === 0 ? (
        <div className="empty">
          <span className="empty-emoji" aria-hidden="true">
            💬
          </span>
          <p>
            No conversations yet. Claim a found item, or send a sighting on a lost item. Then
            you can chat here.
          </p>
          <Link to="/" className="btn btn-small">
            Browse items
          </Link>
        </div>
      ) : (
        <div className={`messages-layout ${activeKey ? "chat-open" : ""}`}>
          <aside className="thread-list">
            {threads.map((t) => (
              <button
                key={t.key}
                type="button"
                className={`thread-item ${t.key === activeKey ? "active" : ""} ${t.unread ? "unread" : ""}`}
                onClick={() => setActiveKey(t.key)}
              >
                <span className="thread-thumb">
                  {t.item.photo ? (
                    <img src={t.item.photo} alt="" />
                  ) : (
                    <span aria-hidden="true">{t.item.kind === "lost" ? "🔎" : "🎁"}</span>
                  )}
                </span>
                <span className="thread-info">
                  <span className="thread-top">
                    <strong>{t.item.title}</strong>
                    {t.lastMessage && (
                      <span className="thread-time">{timeShort(t.lastMessage.createdAt)}</span>
                    )}
                  </span>
                  <span className="thread-sub">{threadSubtitle(t)}</span>
                  <span className="thread-last">
                    {t.lastMessage
                      ? `${t.lastMessage.isMine ? "You: " : ""}${t.lastMessage.text}`
                      : "No messages yet. Say hello!"}
                  </span>
                </span>
                {t.unread > 0 && <span className="nav-badge">{t.unread}</span>}
              </button>
            ))}
          </aside>

          <section className="chat-panel">
            {!active ? (
              <div className="chat-placeholder">
                <span aria-hidden="true">💬</span>
                <p>Pick a conversation to read messages.</p>
              </div>
            ) : (
              <>
                <header className="chat-head">
                  <button
                    type="button"
                    className="chat-back"
                    onClick={() => setActiveKey("")}
                    aria-label="Back to conversations"
                  >
                    ←
                  </button>
                  <span className="thread-thumb">
                    {active.item.photo ? (
                      <img src={active.item.photo} alt="" />
                    ) : (
                      <span aria-hidden="true">{active.item.kind === "lost" ? "🔎" : "🎁"}</span>
                    )}
                  </span>
                  <div className="chat-title">
                    <strong>{active.item.title}</strong>
                    <span className="muted small">
                      {threadSubtitle(active)} &middot;{" "}
                      <Link to={`/items/${active.item._id}`}>View item</Link>
                    </span>
                  </div>
                </header>

                <div className="chat-body" ref={bodyRef}>
                  {loadingMsgs ? (
                    <div className="page-loading" role="status">
                      <span className="loader" aria-hidden="true" />
                    </div>
                  ) : messages.length === 0 ? (
                    <p className="chat-empty muted">
                      No messages yet. Say hello and plan a safe pickup at the admin office.
                    </p>
                  ) : (
                    messages.map((m) => {
                      const senderId = m.sender?._id || m.sender;
                      const mine = String(senderId) === String(user?.id || user?._id);
                      return (
                        <div key={m._id} className={`bubble ${mine ? "mine" : "theirs"}`}>
                          <p>{m.text}</p>
                          <span className="bubble-time">{timeFull(m.createdAt)}</span>
                        </div>
                      );
                    })
                  )}
                </div>

                {chatError && <p className="error chat-error">{chatError}</p>}

                <form className="chat-form" onSubmit={send}>
                  <input
                    className="input"
                    placeholder="Write a message..."
                    value={text}
                    maxLength={1000}
                    onChange={(e) => setText(e.target.value)}
                    aria-label="Message"
                  />
                  <button className="btn" disabled={sending || !text.trim()}>
                    {sending ? "..." : "Send"}
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
