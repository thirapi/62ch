"use client";

import * as React from "react";
import { Check, ChevronsUpDown, Search, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";

interface Board {
  id: number;
  code: string;
  name: string;
}

interface ModerationBoardFilterProps {
  boards: Board[];
  selectedBoardCode?: string;
  baseUrl: string;
}

export function ModerationBoardFilter({
  boards,
  selectedBoardCode,
  baseUrl,
}: ModerationBoardFilterProps) {
  const [open, setOpen] = React.useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  const selectedBoard = React.useMemo(
    () => boards.find((board) => board.code === selectedBoardCode),
    [boards, selectedBoardCode],
  );

  const onSelect = (code: string | null) => {
    setOpen(false);
    const params = new URLSearchParams(searchParams.toString());
    if (code) {
      params.set("board", code);
    } else {
      params.delete("board");
    }
    params.delete("page");
    const qs = params.toString();
    router.push(qs ? `${baseUrl}?${qs}` : baseUrl);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-medium text-muted-foreground">
        Board:
      </span>

      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={cn(
            "h-8 rounded-full px-3 text-xs font-medium transition-colors touch-manipulation",
            !selectedBoardCode
              ? "bg-accent/15 text-accent font-semibold hover:bg-accent/20"
              : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
          onClick={() => onSelect(null)}
        >
          Semua
        </Button>

        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              role="combobox"
              aria-expanded={open}
              aria-label="Pilih filter board"
              size="sm"
              className={cn(
                "h-8 rounded-full px-3 text-xs font-medium flex items-center gap-1.5 transition-colors touch-manipulation",
                selectedBoardCode
                  ? "border-accent/40 bg-accent/15 text-accent font-semibold hover:bg-accent/20"
                  : "border-border/70 bg-background text-muted-foreground hover:bg-muted/60 hover:text-foreground",
              )}
            >
              <Search className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
              <span>
                {selectedBoard ? `/${selectedBoard.code}/` : "Cari Board…"}
              </span>
              <ChevronsUpDown
                className="h-3.5 w-3.5 shrink-0 opacity-50"
                aria-hidden="true"
              />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[240px] p-0 rounded-lg border-border" align="start">
            <Command>
              <CommandInput placeholder="Ketik kode board (misal: b)…" />
              <CommandList className="overscroll-contain">
                <CommandEmpty>Board tidak ditemukan.</CommandEmpty>
                <CommandGroup heading="Daftar Board">
                  {boards.map((board) => (
                    <CommandItem
                      key={board.id}
                      value={`${board.code} ${board.name}`}
                      onSelect={() => onSelect(board.code)}
                      className="flex items-center justify-between"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <Badge
                          variant="secondary"
                          className="h-5 rounded-full border-none px-2 font-mono text-[10px]"
                        >
                          /{board.code}/
                        </Badge>
                        <span className="truncate text-xs">{board.name}</span>
                      </div>
                      <Check
                        className={cn(
                          "h-3.5 w-3.5 shrink-0",
                          selectedBoardCode === board.code
                            ? "opacity-100 text-accent"
                            : "opacity-0",
                        )}
                        aria-hidden="true"
                      />
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>

        {selectedBoardCode && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onSelect(null)}
            className="h-7 w-7 rounded-full text-muted-foreground hover:text-destructive touch-manipulation"
            aria-label="Hapus filter board"
            title="Hapus filter board"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        )}
      </div>
    </div>
  );
}
