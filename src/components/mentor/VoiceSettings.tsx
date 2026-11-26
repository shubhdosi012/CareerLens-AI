import { useState } from "react";
import { Download, Mic, Play, Square, Trash2, Volume2, VolumeX, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import type {
  ElevenLabsVoiceOption,
  VoiceSettingsState,
  VoiceStatusResponse,
} from "@/types/career";

interface VoiceSettingsProps {
  open: boolean;
  onClose: () => void;
  status: VoiceStatusResponse;
  voices: ElevenLabsVoiceOption[];
  voicesLoading: boolean;
  settings: VoiceSettingsState;
  onUpdateSettings: (patch: Partial<VoiceSettingsState>) => void;
  onPreviewVoice: () => void;
  onStopPlayback: () => void;
  isPlayingPreview: boolean;
  micPermission: "prompt" | "granted" | "denied" | "unsupported";
  onRequestMicPermission: () => void;
  onExportTranscript: () => void;
  onClearTranscript: () => void;
}

export function VoiceSettings({
  open,
  onClose,
  status,
  voices,
  voicesLoading,
  settings,
  onUpdateSettings,
  onPreviewVoice,
  onStopPlayback,
  isPlayingPreview,
  micPermission,
  onRequestMicPermission,
  onExportTranscript,
  onClearTranscript,
}: VoiceSettingsProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/70 p-4 backdrop-blur-md">
      <div className="glass-card max-h-[90vh] w-full max-w-lg overflow-y-auto p-6">
        <div className="mb-5 flex items-center justify-between border-b border-border/60 pb-3">
          <div>
            <h2 className="text-lg font-bold text-foreground">Voice & Audio Settings</h2>
            <p className="text-xs text-muted-foreground">
              Configure ElevenLabs voices, speech pace, playback, and microphone access.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close voice settings"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-white/10 hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 text-xs">
          {/* Provider Status */}
          <div className="glass-panel space-y-2 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-foreground">Integration Status</span>
              <Badge variant={status.elevenLabsConfigured ? "emerald" : "sky"}>
                {status.elevenLabsConfigured ? "ElevenLabs Connected" : "Demo Mode"}
              </Badge>
            </div>
            {!status.elevenLabsConfigured && (
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Add <code className="text-cyan-300">ELEVENLABS_API_KEY</code> (and optional{" "}
                <code className="text-cyan-300">ELEVENLABS_AGENT_ID</code>) on the backend server to unlock real ElevenLabs neural voices and Conversational AI.
              </p>
            )}
          </div>

          {/* Enable / Disable Voice Responses */}
          <label className="glass-panel flex cursor-pointer items-center justify-between p-3.5">
            <div className="flex items-center gap-2.5">
              {settings.voiceEnabled ? (
                <Volume2 className="h-4 w-4 text-indigo-400" />
              ) : (
                <VolumeX className="h-4 w-4 text-muted-foreground" />
              )}
              <div>
                <p className="font-semibold text-foreground">Enable AI Voice Responses</p>
                <p className="text-[11px] text-muted-foreground">
                  Automatically speak CareerLens AI Mentor replies in Voice Mode
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.voiceEnabled}
              onChange={(e) => onUpdateSettings({ voiceEnabled: e.target.checked })}
              className="h-4 w-4 accent-indigo-500"
            />
          </label>

          {/* Voice Selection (strictly from configured ElevenLabs account) */}
          <div className="space-y-2">
            <label htmlFor="el-voice-select" className="block font-semibold text-foreground">
              Available ElevenLabs Account Voices
            </label>
            {voicesLoading ? (
              <div className="h-9 animate-pulse rounded-xl bg-white/[0.06]" />
            ) : status.elevenLabsConfigured && voices.length > 0 ? (
              <select
                id="el-voice-select"
                value={settings.selectedVoiceId}
                onChange={(e) => {
                  const chosen = voices.find((v) => v.voice_id === e.target.value);
                  onUpdateSettings({
                    selectedVoiceId: e.target.value,
                    selectedVoiceName: chosen?.name || "Selected Voice",
                  });
                }}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
              >
                {voices.map((v) => (
                  <option key={v.voice_id} value={v.voice_id}>
                    {v.name} {v.category ? `(${v.category})` : ""}
                  </option>
                ))}
              </select>
            ) : (
              <div className="glass-panel space-y-2 p-3 text-[11px] text-muted-foreground">
                <p>
                  No ElevenLabs account voices available until{" "}
                  <code className="text-cyan-300">ELEVENLABS_API_KEY</code> is configured.
                </p>
                <label className="flex cursor-pointer items-center justify-between pt-1 text-foreground">
                  <span>Use Browser Demo Speech Fallback (clearly labeled Demo)</span>
                  <input
                    type="checkbox"
                    checked={settings.useBrowserDemoFallback}
                    onChange={(e) => onUpdateSettings({ useBrowserDemoFallback: e.target.checked })}
                    className="h-4 w-4 accent-indigo-500"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Speech Speed */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="voice-speed" className="font-semibold text-foreground">
                Speech Speed
              </label>
              <span className="font-mono text-indigo-300">{settings.speechSpeed.toFixed(2)}x</span>
            </div>
            <input
              id="voice-speed"
              type="range"
              min={0.75}
              max={1.15}
              step={0.05}
              value={settings.speechSpeed}
              onChange={(e) => onUpdateSettings({ speechSpeed: Number(e.target.value) })}
              className="w-full accent-indigo-500"
            />
          </div>

          {/* Voice Preview & Audio Playback Controls */}
          <div className="glass-panel flex flex-wrap items-center justify-between gap-2 p-3.5">
            <div>
              <p className="font-semibold text-foreground">Voice Preview & Playback</p>
              <p className="text-[11px] text-muted-foreground">
                Test audio clarity and speed before starting a session
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onPreviewVoice}
                disabled={isPlayingPreview}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500/20 px-3 py-1.5 font-semibold text-indigo-300 hover:bg-indigo-500/30 disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5" />
                Preview
              </button>
              <button
                type="button"
                onClick={onStopPlayback}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 font-medium text-foreground hover:bg-white/[0.06]"
              >
                <Square className="h-3 w-3" />
                Stop
              </button>
            </div>
          </div>

          {/* Microphone Permissions */}
          <div className="glass-panel flex flex-wrap items-center justify-between gap-2 p-3.5">
            <div className="flex items-center gap-2.5">
              <Mic className="h-4 w-4 text-cyan-400" />
              <div>
                <p className="font-semibold text-foreground">Microphone Permission</p>
                <p className="text-[11px] text-muted-foreground">
                  Requested only when you start Voice Mode • Status:{" "}
                  <span className="font-semibold text-foreground">{micPermission}</span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRequestMicPermission}
              className="rounded-xl border border-border bg-white/[0.04] px-3 py-1.5 font-medium text-foreground hover:bg-white/[0.08]"
            >
              Check Mic
            </button>
          </div>

          {/* Transcript Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-4">
            <button
              type="button"
              onClick={onExportTranscript}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 font-medium text-foreground hover:bg-white/[0.05]"
            >
              <Download className="h-3.5 w-3.5" />
              Download Transcript
            </button>

            {confirmClear ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearTranscript();
                    setConfirmClear(false);
                  }}
                  className="rounded-xl bg-rose-500/20 px-3 py-2 font-semibold text-rose-300"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-xl border border-border px-2.5 py-2 text-muted-foreground"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 px-3 py-2 font-medium text-rose-300 hover:bg-rose-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Transcript
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
