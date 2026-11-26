import React, { useState } from "react";
import { Check, Copy } from "lucide-react";

function renderInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={key++} className="font-semibold text-foreground">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={key++}
          className="rounded-md border border-white/10 bg-white/[0.07] px-1.5 py-0.5 font-mono text-[11px] text-cyan-300"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      parts.push(
        <em key={key++} className="italic text-foreground/90">
          {token.slice(1, -1)}
        </em>
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

function CodeBlock({ code, lang }: { code: string; lang: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="my-2 overflow-hidden rounded-xl border border-white/10 bg-[#050812]">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 text-[10px] text-slate-400">
        <span className="font-mono uppercase tracking-wider">{lang || "text"}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-slate-300 transition hover:bg-white/10"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-[11px] leading-relaxed text-slate-200">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function MarkdownMessage({ content }: { content: string }) {
  const segments = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2 text-xs leading-relaxed">
      {segments.map((segment, segIdx) => {
        if (segment.startsWith("```") && segment.endsWith("```")) {
          const inner = segment.slice(3, -3);
          const firstBreak = inner.indexOf("\n");
          const lang = firstBreak > -1 ? inner.slice(0, firstBreak).trim() : "";
          const code = firstBreak > -1 ? inner.slice(firstBreak + 1).trimEnd() : inner.trim();
          return <CodeBlock key={segIdx} code={code} lang={lang} />;
        }

        const lines = segment.split("\n");
        return (
          <div key={segIdx} className="space-y-1.5">
            {lines.map((rawLine, lineIdx) => {
              const line = rawLine.trim();
              if (!line) return <div key={lineIdx} className="h-1" />;

              if (line.startsWith("### ")) {
                return (
                  <h4 key={lineIdx} className="pt-1 text-xs font-bold text-indigo-300">
                    {renderInline(line.slice(4))}
                  </h4>
                );
              }
              if (line.startsWith("## ") || line.startsWith("# ")) {
                const title = line.replace(/^#{1,3}\s+/, "");
                return (
                  <h3 key={lineIdx} className="pt-1 text-sm font-bold text-foreground">
                    {renderInline(title)}
                  </h3>
                );
              }
              if (/^[-*•]\s+/.test(line)) {
                return (
                  <div key={lineIdx} className="flex items-start gap-2 pl-1">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
                    <span className="flex-1">{renderInline(line.replace(/^[-*•]\s+/, ""))}</span>
                  </div>
                );
              }
              if (/^\d+\.\s+/.test(line)) {
                const match = line.match(/^(\d+\.)\s+(.*)$/);
                if (match) {
                  return (
                    <div key={lineIdx} className="flex items-start gap-2 pl-1">
                      <span className="shrink-0 font-mono text-[11px] font-semibold text-cyan-400">
                        {match[1]}
                      </span>
                      <span className="flex-1">{renderInline(match[2])}</span>
                    </div>
                  );
                }
              }

              return <p key={lineIdx}>{renderInline(line)}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
}
