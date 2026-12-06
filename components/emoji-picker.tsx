"use client";

import { useEffect, useMemo, useState } from "react";
import { Smile, Search } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import {
  CUSTOM_EMOJIS,
  SYSTEM_EMOJIS,
  type CustomEmoji,
} from "@/constants/custom-emojis";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

interface EmojiPickerProps {
  /** id of the textarea to edit; edits land at its cursor / around its selection. */
  textareaId: string;
  value: string;
  onChange: (value: string) => void;
}

type Edit =
  | { kind: "insert"; text: string }
  | { kind: "wrap"; before: string; after: string }
  | { kind: "line"; prefix: string };

/** Applies an edit to the textarea's current selection; returns the new value and selection. */
function applyEdit(value: string, start: number, end: number, edit: Edit) {
  const selected = value.slice(start, end);
  if (edit.kind === "insert") {
    // Keep emojis/tags from gluing onto the previous word.
    const pad = start > 0 && !/\s$/.test(value.slice(0, start)) ? " " : "";
    const text = pad + edit.text;
    const pos = start + text.length;
    return { next: value.slice(0, start) + text + value.slice(end), start: pos, end: pos };
  }
  if (edit.kind === "wrap") {
    // Tags only apply within one line, so a multi-line selection is wrapped line by line.
    if (selected.includes("\n")) {
      const wrapped = selected
        .split("\n")
        .map((line) => (line.trim() ? edit.before + line + edit.after : line))
        .join("\n");
      const next = value.slice(0, start) + wrapped + value.slice(end);
      return { next, start, end: start + wrapped.length };
    }
    const next = value.slice(0, start) + edit.before + selected + edit.after + value.slice(end);
    const innerStart = start + edit.before.length;
    return { next, start: innerStart, end: innerStart + selected.length };
  }
  // Line prefix (greentext / pinktext) on every line touched by the selection:
  // swaps the other colour, and clicking the same one again removes it.
  const lineStart = value.lastIndexOf("\n", start - 1) + 1;
  const block = value.slice(lineStart, end);
  const prefixed = block
    .split("\n")
    .map((line) => {
      const current = linePrefixOf(line);
      if (current === edit.prefix) return line.slice(1);
      return edit.prefix + (current ? line.slice(1) : line);
    })
    .join("\n");
  const next = value.slice(0, lineStart) + prefixed + value.slice(end);
  const pos = lineStart + prefixed.length;
  return { next, start: pos, end: pos };
}

/** ">" for greentext, "<" for pinktext; a ">>123" or ">>>/b/" link is neither. */
function linePrefixOf(line: string): ">" | "<" | null {
  if (line.startsWith("<")) return "<";
  if (line.startsWith(">") && !/^>>\d|^>>>\//.test(line)) return ">";
  return null;
}

/** Formatting reference: preview (styled like a post) + syntax. */
const FORMATS: { label: React.ReactNode; syntax: string; edit: Edit }[] = [
  {
    label: <span className="spoiler">Spoiler</span>,
    syntax: "[spoiler]..[/spoiler]",
    edit: { kind: "wrap", before: "[spoiler]", after: "[/spoiler]" },
  },
  { label: <strong>Tebal</strong>, syntax: "[b]..[/b]", edit: { kind: "wrap", before: "[b]", after: "[/b]" } },
  { label: <em>Miring</em>, syntax: "[i]..[/i]", edit: { kind: "wrap", before: "[i]", after: "[/i]" } },
  { label: <u>Garis bawah</u>, syntax: "[u]..[/u]", edit: { kind: "wrap", before: "[u]", after: "[/u]" } },
  { label: <s>Coret</s>, syntax: "[s]..[/s]", edit: { kind: "wrap", before: "[s]", after: "[/s]" } },
  {
    label: <code className="rounded bg-muted px-1 font-mono text-[0.9em]">Kode</code>,
    syntax: "[code]..[/code]",
    edit: { kind: "wrap", before: "[code]", after: "[/code]" },
  },
  { label: <span className="redtext">Redtext</span>, syntax: "==..==", edit: { kind: "wrap", before: "==", after: "==" } },
  { label: <span className="greentext">&gt;Greentext</span>, syntax: ">teks", edit: { kind: "line", prefix: ">" } },
  { label: <span className="pinktext">&lt;Pinktext</span>, syntax: "<teks", edit: { kind: "line", prefix: "<" } },
  { label: <span className="quote-link">&gt;&gt;123</span>, syntax: ">>nomor", edit: { kind: "insert", text: ">>" } },
  { label: <span className="quote-link">&gt;&gt;&gt;/wibu/</span>, syntax: ">>>/kode/", edit: { kind: "insert", text: ">>>/" } },
];

type SystemGroup = { label: string; emojis: [emoji: string, name: string][] };

/** Full Unicode set (~1.8k), fetched as its own small chunk the first time the tab opens. */
let systemGroupsCache: SystemGroup[] | null = null;
function useSystemGroups(enabled: boolean) {
  const [groups, setGroups] = useState<SystemGroup[] | null>(systemGroupsCache);
  useEffect(() => {
    if (!enabled || groups) return;
    let cancelled = false;
    import("@/constants/system-emojis.json").then((mod) => {
      systemGroupsCache = mod.default as SystemGroup[];
      if (!cancelled) setGroups(systemGroupsCache);
    });
    return () => {
      cancelled = true;
    };
  }, [enabled, groups]);
  return groups;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="[content-visibility:auto] [contain-intrinsic-size:auto_160px]">
      <h3 className="sticky top-0 z-10 bg-popover/95 px-1 py-1 font-mono text-[10px] text-muted-foreground backdrop-blur-sm">
        {title}
      </h3>
      {children}
    </section>
  );
}

const tileClass =
  "flex items-center justify-center rounded-md hover:bg-accent/15 active:scale-95 transition-colors cursor-pointer touch-manipulation";

export function EmojiPicker({ textareaId, value, onChange }: EmojiPickerProps) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"custom" | "system" | "format">("custom");
  const isMobile = useIsMobile();
  const systemGroups = useSystemGroups(open && activeTab === "system");
  const query = search.trim().toLowerCase();

  const customEmojis = useMemo(
    () => (query ? CUSTOM_EMOJIS.filter((e) => e.name.includes(query)) : CUSTOM_EMOJIS),
    [query],
  );

  const systemSections = useMemo(() => {
    const frequent = SYSTEM_EMOJIS.filter(
      (e) => !query || e.name.includes(query),
    ).map((e): [string, string] => [e.emoji, e.name]);
    const groups = (systemGroups ?? []).map((g) => ({
      label: g.label,
      emojis: query ? g.emojis.filter(([, name]) => name.includes(query)) : g.emojis,
    }));
    return [{ label: "Sering dipakai", emojis: frequent }, ...groups].filter(
      (g) => g.emojis.length > 0,
    );
  }, [systemGroups, query]);

  const edit = (change: Edit) => {
    const el = document.getElementById(textareaId) as HTMLTextAreaElement | null;
    // Without a cursor yet (never focused), add to the end.
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const result = applyEdit(value, start, end, change);
    onChange(result.next);
    setOpen(false);
    setSearch("");
    // After React writes the new value, put the cursor back where it belongs.
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      el.setSelectionRange(result.start, result.end);
    });
  };

  const handleSelectCustom = (emoji: CustomEmoji) =>
    edit({ kind: "insert", text: `::${emoji.name}:: ` });

  const handleSelectSystem = (emoji: string) => edit({ kind: "insert", text: emoji + " " });

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setSearch("");
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          className="p-1.5 text-muted-foreground hover:text-accent active:scale-95 transition-all rounded-md cursor-pointer flex items-center justify-center touch-manipulation"
          title="Emoji & format"
        >
          <Smile className="h-4 w-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        // We move focus to the textarea ourselves after an edit.
        onCloseAutoFocus={(e) => e.preventDefault()}
        align={isMobile ? "center" : "end"}
        side={isMobile ? "top" : "bottom"}
        sideOffset={6}
        className={cn(
          "p-2.5 space-y-2 z-50 border shadow-xl bg-popover/95 backdrop-blur-sm",
          isMobile ? "w-[92vw] max-w-[340px] rounded-xl" : "w-80 rounded-lg",
        )}
      >
        {/* Tabs */}
        <div className="flex items-center gap-1 p-0.5 bg-muted/40 rounded-lg">
          {(
            [
              ["custom", `Kustom (${CUSTOM_EMOJIS.length})`],
              ["system", "Sistem"],
              ["format", "Format"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={cn(
                "flex-1 py-1 px-2 text-xs font-semibold rounded-md transition-all cursor-pointer text-center",
                activeTab === id
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {activeTab !== "format" && (
          <>
        {/* Search */}
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/60" />
            <Input
              placeholder={activeTab === "custom" ? "Cari emoji kustom..." : "Cari emoji (bahasa Inggris)..."}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 pl-8 pr-2 text-xs bg-muted/20 border-muted/40 focus-visible:ring-accent rounded-md"
            />
          </div>
          </>
        )}

        {/* Body */}
        <div
          className={cn(
            "overflow-y-auto overscroll-contain custom-scrollbar px-1 pb-1 rounded-md bg-muted/10 border border-muted/20",
            isMobile ? "h-64" : "h-56",
          )}
        >
          {activeTab === "format" ? (
            <ul className="divide-y divide-muted/30 py-0.5">
              {FORMATS.map((f) => (
                <li key={f.syntax}>
                  <button
                    type="button"
                    onClick={() => edit(f.edit)}
                    className="flex w-full items-center justify-between gap-3 rounded-sm px-2 py-1.5 text-left text-[13px] hover:bg-accent/10 cursor-pointer touch-manipulation"
                  >
                    <span className="min-w-0 truncate">{f.label}</span>
                    <span className="shrink-0 rounded border border-muted/40 bg-muted/30 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                      {f.syntax}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : activeTab === "custom" ? (
            customEmojis.length > 0 ? (
              <div className="grid grid-cols-6 gap-1 pt-1">
                {customEmojis.map((emoji) => (
                  <button
                    key={emoji.name}
                    type="button"
                    onClick={() => handleSelectCustom(emoji)}
                    className={cn(tileClass, "aspect-square p-1")}
                    title={`::${emoji.name}::`}
                    aria-label={emoji.name}
                  >
                    <img
                      src={emoji.url}
                      alt=""
                      width={32}
                      height={32}
                      className="size-8 object-contain"
                      loading="lazy"
                      decoding="async"
                    />
                  </button>
                ))}
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-muted-foreground italic">
                Emoji kustom tidak ditemukan
              </div>
            )
          ) : systemSections.length > 0 ? (
            <>
              {systemSections.map((section) => (
                <Section key={section.label} title={section.label}>
                  <div className="grid grid-cols-8 gap-0.5">
                    {section.emojis.map(([emoji, name]) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => handleSelectSystem(emoji)}
                        className={cn(tileClass, "aspect-square text-xl leading-none")}
                        title={name}
                        aria-label={name}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </Section>
              ))}
              {!systemGroups && (
                <div className="py-3 text-center font-mono text-[10px] text-muted-foreground animate-pulse">
                  memuat emoji…
                </div>
              )}
            </>
          ) : (
            <div className="py-6 text-center text-xs text-muted-foreground italic">
              {systemGroups ? "Emoji tidak ditemukan" : "memuat emoji…"}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
