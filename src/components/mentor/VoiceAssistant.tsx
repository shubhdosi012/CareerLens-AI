import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  MessageSquare,
  Mic,
  MicOff,
  PhoneOff,
  RefreshCw,
  Send,
  Settings2,
  Shield,
  Sparkles,
  Square,
  Volume2,
  X,
} from "lucide-react";
import {
  createElevenLabsSessionApi,
  fetchElevenLabsVoicesApi,
  fetchVoiceStatusApi,
  synthesizeVoiceTtsApi,
  transcribeAudioApi,
} from "@/lib/api";
import { Badge } from "@/components/ui/Badge";
import { AudioWaveform } from "@/components/mentor/AudioWaveform";
import { VoiceSettings } from "@/components/mentor/VoiceSettings";
import type {
  ChatMessage,
  ElevenLabsVoiceOption,
  VoiceOrbState,
  VoiceSettingsState,
  VoiceStatusResponse,
} from "@/types/career";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface VoiceAssistantProps {
  open: boolean;
  onClose: () => void;
  onSwitchToText: () => void;
  messages: ChatMessage[];
  usePersonalContext: boolean;
  onTogglePersonalContext: () => void;
  onSendUserUtterance: (text: string, source: "voice" | "text") => Promise<string | null>;
  onClearTranscript: () => void;
}

export function VoiceAssistant({
  open,
  onClose,
  onSwitchToText,
  messages,
  usePersonalContext,
  onTogglePersonalContext,
  onSendUserUtterance,
  onClearTranscript,
}: VoiceAssistantProps) {
  const prefersReducedMotion = useReducedMotion();

  const [orbState, setOrbState] = useState<VoiceOrbState>("idle");
  const [audioLevel, setAudioLevel] = useState(0.08);
  const [sessionActive, setSessionActive] = useState(false);
  const [muted, setMuted] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [typedFallback, setTypedFallback] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [micPermission, setMicPermission] = useState<
    "prompt" | "granted" | "denied" | "unsupported"
  >("prompt");
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  const [status, setStatus] = useState<VoiceStatusResponse>({
    geminiConfigured: false,
    elevenLabsConfigured: false,
    elevenLabsAgentConfigured: false,
    modeLabel: "Checking voice providers...",
  });
  const [voices, setVoices] = useState<ElevenLabsVoiceOption[]>([]);
  const [voicesLoading, setVoicesLoading] = useState(false);
  const [settings, setSettings] = useState<VoiceSettingsState>({
    voiceEnabled: true,
    selectedVoiceId: "",
    selectedVoiceName: "",
    speechSpeed: 1.0,
    useBrowserDemoFallback: true,
  });

  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const speakAnimRef = useRef<number | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const sessionActiveRef = useRef(false);
  const mutedRef = useRef(false);

  useEffect(() => {
    sessionActiveRef.current = sessionActive;
  }, [sessionActive]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, interimText]);

  // Fetch status & available ElevenLabs voices when Voice Assistant opens
  useEffect(() => {
    if (!open) return;
    let active = true;

    async function loadVoiceConfig() {
      setVoicesLoading(true);
      try {
        const [st, vc] = await Promise.all([fetchVoiceStatusApi(), fetchElevenLabsVoicesApi()]);
        if (!active) return;
        setStatus(st);
        setVoices(vc.voices || []);
        if (vc.voices && vc.voices.length > 0 && !settings.selectedVoiceId) {
          setSettings((prev) => ({
            ...prev,
            selectedVoiceId: vc.voices[0].voice_id,
            selectedVoiceName: vc.voices[0].name,
          }));
        }
      } catch {
        // Keep safe defaults
      } finally {
        if (active) setVoicesLoading(false);
      }
    }

    loadVoiceConfig();

    if (typeof navigator !== "undefined" && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "microphone" as PermissionName })
        .then((res) => {
          if (active) setMicPermission(res.state as "prompt" | "granted" | "denied");
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [open, settings.selectedVoiceId]);

  const stopPlayback = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
      audioElRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (speakAnimRef.current) {
      cancelAnimationFrame(speakAnimRef.current);
      speakAnimRef.current = null;
    }
    setIsPlayingAudio(false);
    setAudioLevel(0.08);
    if (sessionActiveRef.current && !mutedRef.current) {
      setOrbState("listening");
    } else {
      setOrbState("idle");
    }
  }, []);

  const stopMicAndStreams = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
      mediaRecorderRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setInterimText("");
  }, []);

  const stopVoiceSession = useCallback(() => {
    setSessionActive(false);
    stopMicAndStreams();
    stopPlayback();
    setOrbState("idle");
  }, [stopMicAndStreams, stopPlayback]);

  // Ensure mic is cleanly closed when unmounting or hiding
  useEffect(() => {
    if (!open) {
      stopVoiceSession();
    }
    return () => {
      stopMicAndStreams();
      stopPlayback();
    };
  }, [open, stopMicAndStreams, stopPlayback, stopVoiceSession]);

  const speakResponse = useCallback(
    async (text: string) => {
      if (!settings.voiceEnabled || !text.trim()) {
        setOrbState(sessionActiveRef.current && !mutedRef.current ? "listening" : "idle");
        return;
      }

      stopPlayback();
      const plainText = text
        .replace(/```[\s\S]*?```/g, "Code example shown in transcript.")
        .replace(/[#*`_]/g, "")
        .slice(0, 1800);

      // Animate speaking waveform smoothly
      const animateSpeakingWave = () => {
        setAudioLevel(0.35 + Math.random() * 0.52);
        speakAnimRef.current = requestAnimationFrame(() => {
          setTimeout(() => {
            if (audioElRef.current || window.speechSynthesis?.speaking) {
              animateSpeakingWave();
            }
          }, 90);
        });
      };

      // Use ElevenLabs TTS when configured and a voice is selected
      if (status.elevenLabsConfigured && settings.selectedVoiceId) {
        try {
          setOrbState("speaking");
          setIsPlayingAudio(true);
          const { audioBlob, demoMode } = await synthesizeVoiceTtsApi({
            text: plainText,
            voiceId: settings.selectedVoiceId,
            speed: settings.speechSpeed,
          });

          if (!demoMode && audioBlob) {
            const url = URL.createObjectURL(audioBlob);
            const audio = new Audio(url);
            audioElRef.current = audio;
            animateSpeakingWave();

            audio.onended = () => {
              URL.revokeObjectURL(url);
              audioElRef.current = null;
              setIsPlayingAudio(false);
              setAudioLevel(0.08);
              setOrbState(sessionActiveRef.current && !mutedRef.current ? "listening" : "idle");
            };
            audio.onerror = () => {
              URL.revokeObjectURL(url);
              audioElRef.current = null;
              setIsPlayingAudio(false);
              setOrbState("error");
              setErrorMessage("Audio playback failed. Check browser audio permissions.");
            };
            await audio.play();
            return;
          }
        } catch (err) {
          setErrorMessage(err instanceof Error ? err.message : "ElevenLabs TTS failed.");
        }
      }

      // Optional browser speech fallback in Demo Mode (clearly labeled)
      if (
        settings.useBrowserDemoFallback &&
        typeof window !== "undefined" &&
        "speechSynthesis" in window
      ) {
        setOrbState("speaking");
        setIsPlayingAudio(true);
        const utter = new SpeechSynthesisUtterance(plainText);
        utter.rate = settings.speechSpeed;
        animateSpeakingWave();
        utter.onend = () => {
          setIsPlayingAudio(false);
          setAudioLevel(0.08);
          setOrbState(sessionActiveRef.current && !mutedRef.current ? "listening" : "idle");
        };
        utter.onerror = () => {
          setIsPlayingAudio(false);
          setOrbState(sessionActiveRef.current ? "listening" : "idle");
        };
        window.speechSynthesis.speak(utter);
      } else {
        setOrbState(sessionActiveRef.current && !mutedRef.current ? "listening" : "idle");
      }
    },
    [
      settings.selectedVoiceId,
      settings.speechSpeed,
      settings.useBrowserDemoFallback,
      settings.voiceEnabled,
      status.elevenLabsConfigured,
      stopPlayback,
    ]
  );

  const handleUtteranceSubmission = useCallback(
    async (spokenText: string, source: "voice" | "text" = "voice") => {
      const clean = spokenText.trim();
      if (!clean) return;
      setErrorMessage(null);
      setOrbState("thinking");
      setAudioLevel(0.22);

      try {
        const reply = await onSendUserUtterance(clean, source);
        if (reply) {
          await speakResponse(reply);
        } else {
          setOrbState(sessionActiveRef.current ? "listening" : "idle");
        }
      } catch (err) {
        setOrbState("error");
        setErrorMessage(err instanceof Error ? err.message : "Failed to process voice query.");
      }
    },
    [onSendUserUtterance, speakResponse]
  );

  const startVoiceSession = async () => {
    setErrorMessage(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      setMicPermission("unsupported");
      setOrbState("error");
      setErrorMessage("Microphone capture is not supported in this browser. Use the text input below or switch to Text Chat.");
      return;
    }

    try {
      // Optional secure check for ElevenLabs Conversational AI agent session
      if (status.elevenLabsAgentConfigured) {
        await createElevenLabsSessionApi().catch(() => null);
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      setMicPermission("granted");
      setSessionActive(true);
      setMuted(false);
      setOrbState("listening");

      // Web Audio AnalyserNode for live microphone waveform
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const tickMeter = () => {
        if (!mediaStreamRef.current) return;
        analyser.getByteFrequencyData(dataArray);
        const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        if (!mutedRef.current && !audioElRef.current) {
          setAudioLevel(Math.min(1, Math.max(0.08, avg / 95)));
        }
        rafRef.current = requestAnimationFrame(tickMeter);
      };
      rafRef.current = requestAnimationFrame(tickMeter);

      // Browser Web Speech Recognition (live STT) if supported
      const SpeechRec =
        (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike })
          .webkitSpeechRecognition;

      if (SpeechRec) {
        const rec = new SpeechRec();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = "en-US";

        rec.onresult = (event) => {
          if (mutedRef.current) return;
          let interim = "";
          let finalText = "";
          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const chunk = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalText += chunk + " ";
            } else {
              interim += chunk;
            }
          }
          setInterimText(interim);
          if (finalText.trim()) {
            setInterimText("");
            handleUtteranceSubmission(finalText.trim(), "voice");
          }
        };

        rec.onerror = (ev) => {
          if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
            setMicPermission("denied");
            setOrbState("error");
            setErrorMessage("Microphone permission denied. Please allow mic access in your browser.");
          }
        };

        rec.onend = () => {
          if (sessionActiveRef.current && !mutedRef.current) {
            try {
              rec.start();
            } catch {
              // ignore restart race
            }
          }
        };

        rec.start();
        recognitionRef.current = rec;
      } else if (typeof MediaRecorder !== "undefined" && status.elevenLabsConfigured) {
        // Fallback: record audio clip and send to /api/voice/stt on Stop
        const recorder = new MediaRecorder(stream);
        recordedChunksRef.current = [];
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) recordedChunksRef.current.push(e.data);
        };
        recorder.onstop = async () => {
          const blob = new Blob(recordedChunksRef.current, { type: "audio/webm" });
          if (blob.size > 1500) {
            setOrbState("thinking");
            try {
              const transcript = await transcribeAudioApi(blob);
              if (transcript) await handleUtteranceSubmission(transcript, "voice");
            } catch (err) {
              setOrbState("error");
              setErrorMessage(err instanceof Error ? err.message : "STT failed.");
            }
          }
        };
        recorder.start();
        mediaRecorderRef.current = recorder;
      }
    } catch (err) {
      setMicPermission("denied");
      setOrbState("error");
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Microphone access was denied or unavailable. You can still type below or switch to Text Chat."
      );
    }
  };

  const toggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = !nextMuted;
      });
    }
    setOrbState(nextMuted ? "idle" : "listening");
  };

  const handleRequestMicCheck = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setMicPermission("granted");
      setErrorMessage(null);
    } catch {
      setMicPermission("denied");
      setErrorMessage("Microphone permission is currently blocked in browser settings.");
    }
  };

  const handleExportTranscript = () => {
    const lines = messages.map(
      (m) => `[${new Date(m.createdAt).toLocaleTimeString()}] ${m.role === "user" ? "You" : "CareerLens AI Mentor"}: ${m.content}`
    );
    const blob = new Blob([lines.join("\n\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "careerlens-mentor-transcript.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!open) return null;

  const stateLabel =
    orbState === "listening"
      ? muted
        ? "Microphone Muted"
        : "Listening — Speak naturally"
      : orbState === "thinking"
      ? "Thinking — Crafting career guidance..."
      : orbState === "speaking"
      ? "Speaking — CareerLens AI Mentor"
      : orbState === "error"
      ? "Voice Session Error"
      : "Idle — Ready to start voice mentorship";

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[70] flex flex-col overflow-hidden bg-[#080B16] text-slate-100"
      >
        {/* Glowing purple & cyan ambient lighting */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-24 top-1/4 h-96 w-96 rounded-full bg-violet-600/20 blur-[130px]" />
          <div className="absolute -right-24 bottom-1/4 h-96 w-96 rounded-full bg-cyan-500/20 blur-[130px]" />
          <div className="absolute left-1/2 top-1/2 h-[32rem] w-[32rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-600/15 blur-[140px]" />
        </div>

        {/* Top Bar */}
        <header className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#080B16]/75 px-4 py-3.5 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 text-white shadow-[0_0_24px_rgba(99,102,241,0.6)]">
              <Sparkles className="h-4.5 w-4.5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-sm font-bold sm:text-base">
                  CareerLens AI Mentor • Voice Mode
                </span>
                <Badge variant={status.elevenLabsConfigured ? "emerald" : "sky"}>
                  {status.elevenLabsConfigured ? "ElevenLabs Live" : "Demo Mode"}
                </Badge>
              </div>
              <p className="text-[11px] text-slate-400">
                {status.elevenLabsConfigured
                  ? `Voice: ${settings.selectedVoiceName || "Account Default"}`
                  : "Demo Mode active — add ELEVENLABS_API_KEY & GEMINI_API_KEY for full live voice AI"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {sessionActive && !muted && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/15 px-3 py-1 text-[11px] font-semibold text-rose-300">
                <span className="h-2 w-2 animate-pulse rounded-full bg-rose-400" />
                REC • Mic Active
              </span>
            )}

            <button
              type="button"
              onClick={onTogglePersonalContext}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                usePersonalContext
                  ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                  : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]"
              }`}
              title="Toggle whether AI Mentor can reference your resume & dashboard context"
            >
              <Shield className="h-3.5 w-3.5" />
              Context: {usePersonalContext ? "On" : "Off"}
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-medium hover:bg-white/[0.1]"
            >
              <Settings2 className="h-3.5 w-3.5" />
              Voice Settings
            </button>

            <button
              type="button"
              onClick={() => {
                stopVoiceSession();
                onSwitchToText();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-400/40 bg-indigo-500/15 px-3 py-1.5 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/25"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Switch to Text Chat
            </button>

            <button
              type="button"
              onClick={() => {
                stopVoiceSession();
                onClose();
              }}
              aria-label="Close voice assistant"
              className="rounded-xl border border-white/10 bg-white/[0.04] p-2 text-slate-300 hover:bg-white/[0.1]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Main Split Layout: Orb Stage + Live Transcript */}
        <div className="relative z-10 mx-auto grid w-full max-w-7xl flex-1 gap-6 overflow-y-auto px-4 py-6 sm:px-8 lg:grid-cols-12">
          {/* Left / Center: Animated AI Orb & Controls */}
          <div className="flex flex-col items-center justify-center gap-6 lg:col-span-7">
            {/* Orb Stage */}
            <div className="relative flex h-72 w-72 items-center justify-center sm:h-80 sm:w-80">
              <AudioWaveform state={orbState} level={audioLevel} variant="circular" />

              {/* Thinking Processing Rings */}
              {orbState === "thinking" && !prefersReducedMotion && (
                <>
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: "linear" }}
                    className="absolute h-52 w-52 rounded-full border-2 border-dashed border-cyan-400/60"
                  />
                  <motion.div
                    animate={{ rotate: -360 }}
                    transition={{ duration: 3.1, repeat: Infinity, ease: "linear" }}
                    className="absolute h-44 w-44 rounded-full border border-violet-400/60"
                  />
                </>
              )}

              {/* Central Glowing AI Orb */}
              <motion.div
                animate={
                  prefersReducedMotion
                    ? undefined
                    : orbState === "idle"
                    ? { y: [0, -10, 0], scale: [1, 1.03, 1] }
                    : orbState === "listening"
                    ? { scale: 1 + audioLevel * 0.16 }
                    : orbState === "speaking"
                    ? { scale: [1, 1.08, 0.98, 1.06, 1] }
                    : orbState === "thinking"
                    ? { scale: [0.96, 1.04, 0.96] }
                    : { scale: 1 }
                }
                transition={{
                  duration: orbState === "idle" ? 4.5 : orbState === "speaking" ? 0.8 : 0.25,
                  repeat: orbState === "listening" ? 0 : Infinity,
                  ease: "easeInOut",
                }}
                className={`relative flex h-36 w-36 items-center justify-center rounded-full shadow-2xl ${
                  orbState === "error"
                    ? "bg-gradient-to-br from-rose-500 via-pink-600 to-amber-500 shadow-[0_0_60px_rgba(244,63,94,0.55)]"
                    : orbState === "speaking"
                    ? "bg-gradient-to-br from-cyan-400 via-indigo-500 to-violet-500 shadow-[0_0_75px_rgba(56,189,248,0.6)]"
                    : orbState === "listening"
                    ? "bg-gradient-to-br from-indigo-500 via-blue-500 to-cyan-400 shadow-[0_0_70px_rgba(99,102,241,0.65)]"
                    : "bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-500 shadow-[0_0_55px_rgba(139,92,246,0.5)]"
                }`}
              >
                <div className="absolute inset-2 rounded-full bg-white/15 backdrop-blur-md" />
                <Sparkles className="relative z-10 h-11 w-11 text-white" />
              </motion.div>
            </div>

            <div className="text-center">
              <p className="text-base font-semibold text-white">{stateLabel}</p>
              {interimText && (
                <p className="mt-1.5 max-w-md text-xs italic text-cyan-300">“{interimText}”</p>
              )}
              <div className="mt-3">
                <AudioWaveform state={orbState} level={audioLevel} variant="bars" />
              </div>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="flex max-w-lg items-center justify-between gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-xs text-rose-200"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <span>{errorMessage}</span>
                </div>
                <button
                  type="button"
                  onClick={startVoiceSession}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-rose-500/25 px-2.5 py-1 font-semibold hover:bg-rose-500/35"
                >
                  <RefreshCw className="h-3 w-3" />
                  Retry
                </button>
              </div>
            )}

            {/* Primary Voice Controls */}
            <div className="flex flex-wrap items-center justify-center gap-3">
              {!sessionActive ? (
                <button
                  type="button"
                  onClick={startVoiceSession}
                  className="btn-gradient px-6 py-3 text-sm"
                >
                  <Mic className="h-4.5 w-4.5" />
                  Start Voice Conversation
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={toggleMute}
                    className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                      muted
                        ? "border-amber-400/50 bg-amber-500/20 text-amber-200"
                        : "border-white/15 bg-white/[0.07] text-white hover:bg-white/[0.12]"
                    }`}
                  >
                    {muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                    {muted ? "Unmute Mic" : "Mute Mic"}
                  </button>

                  {isPlayingAudio && (
                    <button
                      type="button"
                      onClick={stopPlayback}
                      className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-4 py-2.5 text-sm font-semibold text-cyan-200"
                    >
                      <Square className="h-3.5 w-3.5" />
                      Stop Speaking
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={stopVoiceSession}
                    className="inline-flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/20 px-5 py-2.5 text-sm font-semibold text-rose-200 hover:bg-rose-500/30"
                  >
                    <PhoneOff className="h-4 w-4" />
                    Stop Conversation
                  </button>
                </>
              )}
            </div>

            {/* Optional quick voice-prompt input for environments without mic */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!typedFallback.trim()) return;
                const val = typedFallback.trim();
                setTypedFallback("");
                handleUtteranceSubmission(val, "voice");
              }}
              className="flex w-full max-w-md items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-2 backdrop-blur-md"
            >
              <Volume2 className="ml-2 h-4 w-4 shrink-0 text-slate-400" />
              <input
                type="text"
                value={typedFallback}
                onChange={(e) => setTypedFallback(e.target.value)}
                placeholder="Or type a prompt to hear AI respond aloud..."
                className="flex-1 bg-transparent px-1 py-1 text-xs text-white placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!typedFallback.trim() || orbState === "thinking"}
                aria-label="Send and speak response"
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500 text-white hover:bg-indigo-400 disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>

          {/* Right: Live Transcript Panel */}
          <div className="flex min-h-[20rem] flex-col rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-xl lg:col-span-5">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold text-white">Live Conversation Transcript</h2>
                <p className="text-[11px] text-slate-400">
                  Seamless continuity with Text Chat • Never records audio without consent
                </p>
              </div>
              <Badge variant="outline">{messages.length} msgs</Badge>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                      m.role === "user"
                        ? "bg-indigo-500 text-white"
                        : "border border-white/10 bg-white/[0.05] text-slate-100"
                    }`}
                  >
                    {m.content}
                  </div>
                  <span className="mt-1 text-[10px] text-slate-400">
                    {m.role === "user" ? "You" : "CareerLens AI Mentor"} •{" "}
                    {new Date(m.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    {m.modeLabel ? ` • ${m.modeLabel}` : ""}
                  </span>
                </div>
              ))}
              <div ref={transcriptEndRef} />
            </div>
          </div>
        </div>

        <VoiceSettings
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          status={status}
          voices={voices}
          voicesLoading={voicesLoading}
          settings={settings}
          onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
          onPreviewVoice={() =>
            speakResponse(
              "Hello! I am CareerLens AI Mentor, your personal AI career guide. Let's sharpen your resume and prepare for your next interview."
            )
          }
          onStopPlayback={stopPlayback}
          isPlayingPreview={isPlayingAudio}
          micPermission={micPermission}
          onRequestMicPermission={handleRequestMicCheck}
          onExportTranscript={handleExportTranscript}
          onClearTranscript={onClearTranscript}
        />
      </motion.div>
    </AnimatePresence>
  );
}
