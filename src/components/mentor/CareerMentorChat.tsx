import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AudioLines,
  Check,
  Copy,
  History,
  Maximize2,
  Minimize2,
  Plus,
  RefreshCw,
  Send,
  Shield,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCareerData } from "@/context/CareerDataContext";
import { useToast } from "@/context/ToastContext";
import { sendCareerChatApi } from "@/lib/api";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { createId } from "@/lib/utils";
import { MarkdownMessage } from "@/components/mentor/MarkdownMessage";
import { VoiceAssistant } from "@/components/mentor/VoiceAssistant";
import type {
  ChatMessage,
  MentorConversation,
  MentorPersonalContextPayload,
} from "@/types/career";

const SUGGESTED_PROMPTS = [
  "Analyze my resume.",
  "How can I improve my ATS score?",
  "Help me prepare for an interview.",
  "What skills should I learn?",
  "Create my career roadmap.",
  "Find my skill gaps.",
];

function createWelcomeConversation(): MentorConversation {
  return {
    id: createId("conv"),
    title: "Career Guidance Session",
    updatedAt: new Date().toISOString(),
    messages: [
      {
        id: createId("msg"),
        role: "assistant",
        content:
          "Hi! I am **CareerLens AI Mentor**, *Your Personal AI Career Guide*. Ask me about your resume, ATS score, skill gaps, interview prep, LinkedIn profile, or career roadmap.\n\nYou can also enable **Personalized Context** above to let me reference your uploaded resume and analysis, or switch to **Voice Mode** anytime.",
        createdAt: new Date().toISOString(),
      },
    ],
  };
}

export function CareerMentorChat() {
  const { user } = useAuth();
  const {
    analyses,
    latestResumeText,
    latestResumeFileName,
    skillGap,
    tracks,
    selectedTrackId,
    interviewSession,
  } = useCareerData();
  const { toast } = useToast();
  const prefersReducedMotion = useReducedMotion();

  const storageKey = `careerlens_mentor_threads_${user?.id || "guest"}_v1`;

  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [voiceModeOpen, setVoiceModeOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [usePersonalContext, setUsePersonalContext] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [conversations, setConversations] = useState<MentorConversation[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as MentorConversation[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return [createWelcomeConversation()];
  });

  const [activeId, setActiveId] = useState<string>(() => conversations[0]?.id || "");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Reload conversations if user switches accounts
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as MentorConversation[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setConversations(parsed);
          setActiveId(parsed[0].id);
          return;
        }
      }
    } catch {
      // ignore
    }
    const fresh = createWelcomeConversation();
    setConversations([fresh]);
    setActiveId(fresh.id);
  }, [storageKey]);

  // Persist locally
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(conversations));
    } catch {
      // ignore
    }
  }, [conversations, storageKey]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) || conversations[0],
    [conversations, activeId]
  );

  useEffect(() => {
    if (open) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [activeConversation?.messages.length, sending, open]);

  const buildPersonalContext = useCallback((): MentorPersonalContextPayload | undefined => {
    if (!usePersonalContext) return undefined;
    const latestAnalysis = analyses[0];
    const activeTrack = tracks.find((t) => t.id === selectedTrackId);
    const doneMilestones = activeTrack
      ? activeTrack.milestones.filter((m) => m.completed).length
      : 0;
    const roadmapProgressPct = activeTrack
      ? Math.round((doneMilestones / Math.max(1, activeTrack.milestones.length)) * 100)
      : 0;
    const practicedCount = interviewSession
      ? interviewSession.questions.filter((q) => Boolean(q.feedback)).length
      : 0;

    return {
      targetRole: user?.targetRole || latestAnalysis?.targetRole,
      experienceLevel: user?.experienceLevel || latestAnalysis?.experienceLevel,
      latestResumeFileName: latestAnalysis?.fileName || latestResumeFileName,
      latestResumeExcerpt: latestResumeText.slice(0, 1800),
      latestAtsScore: latestAnalysis?.atsScore,
      scoreExplanation: latestAnalysis?.scoreExplanation,
      detectedSkills: latestAnalysis?.detectedSkills || skillGap.skills.filter((s) => s.status === "Current").map((s) => s.name),
      missingSkills: latestAnalysis?.missingSkills || skillGap.skills.filter((s) => s.status === "Missing").map((s) => s.name),
      activeRoadmapTitle: activeTrack?.title,
      roadmapProgressPct,
      interviewPracticedCount: practicedCount,
    };
  }, [
    analyses,
    interviewSession,
    latestResumeFileName,
    latestResumeText,
    selectedTrackId,
    skillGap.skills,
    tracks,
    usePersonalContext,
    user?.experienceLevel,
    user?.targetRole,
  ]);

  const syncConversationToSupabase = useCallback(
    async (conv: MentorConversation) => {
      if (!isSupabaseConfigured() || !supabase || !user || user.isDemoUser) return;
      try {
        await supabase.from("mentor_conversations").upsert({
          id: conv.id.startsWith("conv_") ? undefined : conv.id,
          user_id: user.id,
          title: conv.title,
          use_personal_context: usePersonalContext,
          messages: conv.messages,
        });
      } catch {
        // Optional sync never blocks UX
      }
    },
    [usePersonalContext, user]
  );

  const sendMessage = useCallback(
    async (
      rawText: string,
      options?: { source?: "text" | "voice"; forVoice?: boolean }
    ): Promise<string | null> => {
      const text = rawText.trim();
      if (!text || sending || !activeConversation) return null;

      const userMsg: ChatMessage = {
        id: createId("msg"),
        role: "user",
        content: text,
        createdAt: new Date().toISOString(),
        source: options?.source || "text",
      };

      const isFirstUserMsg = !activeConversation.messages.some((m) => m.role === "user");
      const nextTitle = isFirstUserMsg
        ? text.slice(0, 42) + (text.length > 42 ? "..." : "")
        : activeConversation.title;

      const updatedMsgs = [...activeConversation.messages, userMsg];
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation.id
            ? { ...c, title: nextTitle, updatedAt: new Date().toISOString(), messages: updatedMsgs }
            : c
        )
      );

      setSending(true);
      try {
        const res = await sendCareerChatApi({
          message: text,
          usePersonalContext,
          personalContext: buildPersonalContext(),
          forVoice: options?.forVoice || false,
          history: updatedMsgs.slice(-10).map((m) => ({ role: m.role, content: m.content })),
        });

        const assistantMsg: ChatMessage = {
          id: createId("msg"),
          role: "assistant",
          content: res.reply,
          modeLabel: res.modeLabel,
          createdAt: new Date().toISOString(),
          source: options?.source || "text",
        };

        const finalConv: MentorConversation = {
          ...activeConversation,
          title: nextTitle,
          updatedAt: new Date().toISOString(),
          messages: [...updatedMsgs, assistantMsg],
        };

        setConversations((prev) =>
          prev.map((c) => (c.id === activeConversation.id ? finalConv : c))
        );
        syncConversationToSupabase(finalConv);
        return res.reply;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Could not reach CareerLens AI Mentor.";
        toast({ title: "Mentor error", description: msg, variant: "error" });
        return null;
      } finally {
        setSending(false);
      }
    },
    [
      activeConversation,
      buildPersonalContext,
      sending,
      syncConversationToSupabase,
      toast,
      usePersonalContext,
    ]
  );

  const handleRegenerateLast = async () => {
    if (!activeConversation || sending) return;
    const msgs = [...activeConversation.messages];
    const lastUserIdx = [...msgs].reverse().findIndex((m) => m.role === "user");
    if (lastUserIdx === -1) return;
    const realIdx = msgs.length - 1 - lastUserIdx;
    const promptText = msgs[realIdx].content;

    // Trim messages after last user message and re-send
    const trimmedHistory = msgs.slice(0, realIdx);
    setConversations((prev) =>
      prev.map((c) => (c.id === activeConversation.id ? { ...c, messages: trimmedHistory } : c))
    );

    setSending(true);
    try {
      const userReplay: ChatMessage = {
        ...msgs[realIdx],
        id: createId("msg"),
        createdAt: new Date().toISOString(),
      };
      const baseMsgs = [...trimmedHistory, userReplay];
      setConversations((prev) =>
        prev.map((c) => (c.id === activeConversation.id ? { ...c, messages: baseMsgs } : c))
      );
      const res = await sendCareerChatApi({
        message: promptText,
        usePersonalContext,
        personalContext: buildPersonalContext(),
        history: baseMsgs.slice(-10).map((m) => ({ role: m.role, content: m.content })),
      });
      const assistantMsg: ChatMessage = {
        id: createId("msg"),
        role: "assistant",
        content: res.reply,
        modeLabel: res.modeLabel,
        createdAt: new Date().toISOString(),
      };
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation.id
            ? { ...c, updatedAt: new Date().toISOString(), messages: [...baseMsgs, assistantMsg] }
            : c
        )
      );
    } catch {
      toast({ title: "Failed to regenerate response", variant: "error" });
    } finally {
      setSending(false);
    }
  };

  const handleNewConversation = () => {
    const fresh = createWelcomeConversation();
    setConversations((prev) => [fresh, ...prev].slice(0, 15));
    setActiveId(fresh.id);
    setHistoryOpen(false);
  };

  const handleClearCurrent = () => {
    if (!activeConversation) return;
    const fresh = createWelcomeConversation();
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? { ...fresh, id: activeConversation.id }
          : c
      )
    );
    toast({ title: "Conversation cleared", variant: "info" });
  };

  const handleTogglePersonalContext = () => {
    const next = !usePersonalContext;
    setUsePersonalContext(next);
    toast({
      title: next ? "Personalized Context Enabled" : "Personalized Context Disabled",
      description: next
        ? "CareerLens AI Mentor can now reference your latest resume analysis, skills, and roadmap."
        : "Private resume & workspace data will not be included in Mentor requests.",
      variant: "info",
    });
  };

  const copyMessage = (id: string, content: string) => {
    navigator.clipboard?.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const lastAssistantId = [...(activeConversation?.messages || [])]
    .reverse()
    .find((m) => m.role === "assistant")?.id;

  return (
    <>
      {/* Floating CareerLens AI Mentor Launcher */}
      <motion.button
        type="button"
        whileHover={prefersReducedMotion ? undefined : { scale: 1.05 }}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
        onClick={() => setOpen((v) => !v)}
        aria-label="Open CareerLens AI Mentor"
        className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-2xl border border-indigo-400/40 bg-gradient-to-r from-indigo-600 via-blue-600 to-violet-600 px-4 py-3 text-white shadow-[0_14px_38px_-8px_rgba(99,102,241,0.75)]"
      >
        <span className="relative flex h-7 w-7 items-center justify-center rounded-xl bg-white/15">
          <Sparkles className="h-4 w-4" />
          <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-cyan-400 ring-2 ring-indigo-700" />
        </span>
        <span className="hidden text-left sm:block">
          <span className="block text-xs font-bold leading-none">CareerLens AI Mentor</span>
          <span className="mt-0.5 block text-[10px] text-indigo-100/85">Text & Voice Guide</span>
        </span>
      </motion.button>

      {/* Expandable Dark Glassmorphism Chat Window */}
      <AnimatePresence>
        {open && !voiceModeOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={{ duration: 0.22 }}
            className={`fixed z-50 flex flex-col overflow-hidden border border-white/[0.12] bg-[#080B16]/95 text-slate-100 shadow-[0_24px_70px_-12px_rgba(0,0,0,0.85)] backdrop-blur-2xl ${
              expanded
                ? "inset-3 rounded-2xl sm:inset-6"
                : "bottom-20 right-3 left-3 h-[34rem] max-h-[82vh] rounded-2xl sm:left-auto sm:right-5 sm:w-[27rem]"
            }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] bg-white/[0.02] px-4 py-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <motion.div
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : { boxShadow: ["0 0 0px rgba(56,189,248,0.3)", "0 0 18px rgba(56,189,248,0.7)", "0 0 0px rgba(56,189,248,0.3)"] }
                  }
                  transition={{ duration: 3, repeat: Infinity }}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 text-white"
                >
                  <Sparkles className="h-4.5 w-4.5" />
                </motion.div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">CareerLens AI Mentor</p>
                  <p className="truncate text-[11px] text-slate-400">Your Personal AI Career Guide</p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setVoiceModeOpen(true)}
                  title="Switch to Voice Mode"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
                >
                  <AudioLines className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Voice</span>
                </button>

                <button
                  type="button"
                  onClick={() => setHistoryOpen((v) => !v)}
                  title="Chat history"
                  aria-label="Toggle chat history"
                  className={`rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 ${
                    historyOpen ? "bg-white/10 text-white" : ""
                  }`}
                >
                  <History className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={handleNewConversation}
                  title="New conversation"
                  aria-label="New conversation"
                  className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10"
                >
                  <Plus className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setExpanded((v) => !v)}
                  title={expanded ? "Restore compact size" : "Expand chat"}
                  aria-label={expanded ? "Restore compact size" : "Expand chat"}
                  className="hidden rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 sm:inline-flex"
                >
                  {expanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close chat"
                  className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Permission-gated Personalized Context Bar */}
            <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] bg-white/[0.02] px-4 py-2 text-[11px]">
              <button
                type="button"
                onClick={handleTogglePersonalContext}
                className="inline-flex items-center gap-1.5 text-left"
              >
                <Shield
                  className={`h-3.5 w-3.5 shrink-0 ${
                    usePersonalContext ? "text-emerald-400" : "text-slate-400"
                  }`}
                />
                <span className={usePersonalContext ? "font-semibold text-emerald-300" : "text-slate-400"}>
                  {usePersonalContext
                    ? "Personalized Context: Permitted (Resume, Skills & Roadmap)"
                    : "Personalized Context: Off (Click to share resume & analysis)"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleClearCurrent}
                title="Clear conversation"
                className="inline-flex shrink-0 items-center gap-1 text-slate-400 hover:text-rose-300"
              >
                <Trash2 className="h-3 w-3" />
                Clear
              </button>
            </div>

            {/* History Drawer */}
            <AnimatePresence>
              {historyOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="max-h-44 overflow-y-auto border-b border-white/[0.08] bg-[#0B1020] px-3 py-2"
                >
                  <div className="mb-1.5 flex items-center justify-between px-1 text-[11px] font-semibold text-slate-400">
                    <span>Recent Conversations</span>
                    <button
                      type="button"
                      onClick={handleNewConversation}
                      className="text-indigo-400 hover:text-indigo-300"
                    >
                      + New Chat
                    </button>
                  </div>
                  <div className="space-y-1">
                    {conversations.map((c) => (
                      <div
                        key={c.id}
                        className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs ${
                          c.id === activeConversation?.id
                            ? "bg-indigo-500/20 text-indigo-200"
                            : "text-slate-300 hover:bg-white/[0.05]"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setActiveId(c.id);
                            setHistoryOpen(false);
                          }}
                          className="flex-1 truncate text-left"
                        >
                          {c.title}
                        </button>
                        {conversations.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextList = conversations.filter((x) => x.id !== c.id);
                              setConversations(nextList);
                              if (activeId === c.id && nextList[0]) {
                                setActiveId(nextList[0].id);
                              }
                            }}
                            aria-label="Delete thread"
                            className="ml-2 text-slate-500 hover:text-rose-400"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Message Feed */}
            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {activeConversation?.messages.map((m) => (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18 }}
                  className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 ${
                      m.role === "user"
                        ? "bg-gradient-to-br from-indigo-500 to-blue-600 text-xs leading-relaxed text-white shadow-md"
                        : "border border-white/10 bg-white/[0.05] text-slate-100"
                    }`}
                  >
                    {m.role === "assistant" ? (
                      <MarkdownMessage content={m.content} />
                    ) : (
                      <span>{m.content}</span>
                    )}
                  </div>

                  <div className="mt-1 flex items-center gap-2 px-1 text-[10px] text-slate-400">
                    {m.source === "voice" && <span>Voice •</span>}
                    {m.modeLabel && <span className="max-w-[200px] truncate">{m.modeLabel}</span>}
                    {m.role === "assistant" && (
                      <>
                        <button
                          type="button"
                          onClick={() => copyMessage(m.id, m.content)}
                          className="inline-flex items-center gap-0.5 text-slate-400 hover:text-white"
                          title="Copy response"
                        >
                          {copiedId === m.id ? (
                            <Check className="h-3 w-3 text-emerald-400" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          <span>{copiedId === m.id ? "Copied" : "Copy"}</span>
                        </button>
                        {m.id === lastAssistantId && (
                          <button
                            type="button"
                            disabled={sending}
                            onClick={handleRegenerateLast}
                            className="inline-flex items-center gap-0.5 text-slate-400 hover:text-indigo-300"
                            title="Regenerate response"
                          >
                            <RefreshCw className="h-3 w-3" />
                            <span>Regenerate</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </motion.div>
              ))}

              {sending && (
                <div className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-xs text-slate-300">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-400" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-400 [animation-delay:0.15s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-violet-400 [animation-delay:0.3s]" />
                  <span className="ml-1 text-[11px] text-slate-400">Thinking...</span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Suggested Prompt Chips */}
            <div className="flex gap-1.5 overflow-x-auto border-t border-white/[0.06] px-3 py-2">
              {SUGGESTED_PROMPTS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={sending}
                  onClick={() => sendMessage(chip)}
                  className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-slate-300 transition hover:border-indigo-400/50 hover:bg-indigo-500/15 hover:text-white"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!input.trim()) return;
                const val = input;
                setInput("");
                sendMessage(val);
              }}
              className="flex items-center gap-2 border-t border-white/[0.08] bg-white/[0.02] p-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about resumes, ATS, skills, interviews..."
                aria-label="Message CareerLens AI Mentor"
                className="flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs text-white placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send message"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 text-white transition hover:brightness-110 disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full-screen Voice Assistant (sharing exact same conversation & state) */}
      <VoiceAssistant
        open={voiceModeOpen}
        onClose={() => setVoiceModeOpen(false)}
        onSwitchToText={() => {
          setVoiceModeOpen(false);
          setOpen(true);
        }}
        messages={activeConversation?.messages || []}
        usePersonalContext={usePersonalContext}
        onTogglePersonalContext={handleTogglePersonalContext}
        onSendUserUtterance={(utterance, src) =>
          sendMessage(utterance, { source: src, forVoice: true })
        }
        onClearTranscript={handleClearCurrent}
      />
    </>
  );
}
