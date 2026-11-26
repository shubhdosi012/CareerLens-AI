import dotenv from "dotenv";

export function isElevenLabsConfigured(): boolean {
  return Boolean(process.env.ELEVENLABS_API_KEY && process.env.ELEVENLABS_API_KEY.trim().length > 10);
}

export function isElevenLabsAgentConfigured(): boolean {
  return Boolean(
    isElevenLabsConfigured() &&
      process.env.ELEVENLABS_AGENT_ID &&
      process.env.ELEVENLABS_AGENT_ID.trim().length > 4
  );
}

export interface ElevenLabsVoice {
  voice_id: string;
  name: string;
  category?: string;
  labels?: Record<string, string>;
  preview_url?: string;
}

export async function fetchElevenLabsVoices(): Promise<ElevenLabsVoice[]> {
  dotenv.config();
  if (!isElevenLabsConfigured()) {
    return [];
  }

  const res = await fetch("https://api.elevenlabs.io/v1/voices", {
    headers: {
      "xi-api-key": process.env.ELEVENLABS_API_KEY!.trim(),
    },
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`ElevenLabs voices error (${res.status}): ${errText || res.statusText}`);
  }

  const data = (await res.json()) as { voices?: ElevenLabsVoice[] };
  return (data.voices || []).map((v) => ({
    voice_id: v.voice_id,
    name: v.name,
    category: v.category,
    labels: v.labels,
    preview_url: v.preview_url,
  }));
}

export async function synthesizeElevenLabsSpeech(params: {
  text: string;
  voiceId: string;
  speed?: number;
}): Promise<Buffer> {
  if (!isElevenLabsConfigured()) {
    throw new Error("ELEVENLABS_API_KEY is not configured.");
  }

  const cleanVoiceId = params.voiceId.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!cleanVoiceId) {
    throw new Error("A valid ElevenLabs voiceId is required.");
  }

  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${cleanVoiceId}?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: {
        "xi-api-key": process.env.ELEVENLABS_API_KEY!.trim(),
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text: params.text.slice(0, 2500),
        model_id: "eleven_multilingual_v2",
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.78,
          style: 0.15,
          use_speaker_boost: true,
          speed: typeof params.speed === "number" ? Math.min(1.2, Math.max(0.7, params.speed)) : 1.0,
        },
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`ElevenLabs TTS failed (${res.status}): ${errText || res.statusText}`);
  }

  const arr = await res.arrayBuffer();
  return Buffer.from(arr);
}

export async function getElevenLabsSignedConversationUrl(): Promise<string> {
  if (!isElevenLabsAgentConfigured()) {
    throw new Error("ELEVENLABS_API_KEY and ELEVENLABS_AGENT_ID are required for Conversational AI.");
  }

  const agentId = encodeURIComponent(process.env.ELEVENLABS_AGENT_ID!.trim());
  const res = await fetch(
    `https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${agentId}`,
    {
      headers: {
        "xi-api-key": process.env.ELEVENLABS_API_KEY!.trim(),
      },
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`ElevenLabs signed URL failed (${res.status}): ${errText || res.statusText}`);
  }

  const data = (await res.json()) as { signed_url?: string };
  if (!data.signed_url) {
    throw new Error("ElevenLabs did not return a signed conversation URL.");
  }
  return data.signed_url;
}

export async function transcribeWithElevenLabs(params: {
  audioBuffer: Buffer;
  mimeType: string;
  fileName: string;
}): Promise<string> {
  if (!isElevenLabsConfigured()) {
    throw new Error("ELEVENLABS_API_KEY is not configured.");
  }

  const form = new FormData();
  const blob = new Blob([new Uint8Array(params.audioBuffer)], {
    type: params.mimeType || "audio/webm",
  });
  form.append("file", blob, params.fileName || "speech.webm");
  form.append("model_id", "scribe_v1");

  const res = await fetch("https://api.elevenlabs.io/v1/speech-to-text", {
    method: "POST",
    headers: {
      "xi-api-key": process.env.ELEVENLABS_API_KEY!.trim(),
    },
    body: form,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`ElevenLabs STT failed (${res.status}): ${errText || res.statusText}`);
  }

  const data = (await res.json()) as { text?: string };
  return (data.text || "").trim();
}
