"use client";

import { useMemo, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Trash2, Edit2, ShieldCheck, Search } from "lucide-react";
import { unbanUser, updateBan } from "@/lib/actions/moderation.actions";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormattedDate } from "@/components/formatted-date";

interface Ban {
  id: number;
  ipAddress: string;
  reason: string | null;
  expiresAt: Date | null;
  createdAt: Date;
}

interface BanListProps {
  initialBans: Ban[];
}

const DURATION_PRESETS = [
  { label: "1 Jam", value: "1" },
  { label: "24 Jam", value: "24" },
  { label: "7 Hari", value: "168" },
  { label: "30 Hari", value: "720" },
  { label: "Permanen", value: "" },
] as const;

export function BanList({ initialBans }: BanListProps) {
  const [query, setQuery] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [editBan, setEditBan] = useState<Ban | null>(null);
  const [banToDelete, setBanToDelete] = useState<Ban | null>(null);
  const [editReason, setEditReason] = useState("");
  const [editDuration, setEditDuration] = useState("");
  const { toast } = useToast();
  const router = useRouter();

  const filteredBans = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return initialBans;
    return initialBans.filter(
      (b) =>
        b.ipAddress.toLowerCase().includes(q) ||
        (b.reason ?? "").toLowerCase().includes(q),
    );
  }, [initialBans, query]);

  async function handleUnban() {
    if (!banToDelete) return;

    setIsProcessing(true);
    try {
      const result = await unbanUser(banToDelete.ipAddress);
      if (result.success) {
        toast({ title: "Berhasil", description: "Blokir telah dihapus." });
        setBanToDelete(null);
        router.refresh();
      } else {
        toast({
          title: "Gagal",
          description: result.error,
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Kesalahan",
        description: "Terjadi kesalahan sistem.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleUpdateBan(e: React.FormEvent) {
    e.preventDefault();
    if (!editBan) return;

    setIsProcessing(true);
    try {
      const parsed = editDuration ? Number.parseInt(editDuration, 10) : null;
      const durationHours = parsed && parsed > 0 ? parsed : null;
      const result = await updateBan(editBan.id, editReason, durationHours);
      if (result.success) {
        toast({ title: "Berhasil", description: "Data blokir diperbarui." });
        setEditBan(null);
        router.refresh();
      } else {
        toast({
          title: "Gagal",
          description: result.error,
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Kesalahan",
        description: "Terjadi kesalahan sistem.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  }

  const openEditDialog = (ban: Ban) => {
    setEditBan(ban);
    setEditReason(ban.reason || "");
    setEditDuration("");
  };

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      {initialBans.length > 0 && (
        <div className="flex items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari IP atau alasan…"
              aria-label="Cari alamat IP atau alasan blokir"
              spellCheck={false}
              autoComplete="off"
              className="h-9 rounded-full border-transparent bg-muted/50 pl-9 text-xs focus-visible:bg-background focus-visible:border-ring"
            />
          </div>
          <Badge
            variant="secondary"
            className="rounded-full border-none bg-muted/60 px-2.5 font-mono text-[11px] tabular-nums text-muted-foreground shrink-0"
          >
            {filteredBans.length} IP
          </Badge>
        </div>
      )}

      {filteredBans.length === 0 ? (
        <div className="py-16 text-center text-muted-foreground rounded-2xl bg-muted/25">
          <ShieldCheck
            className="h-8 w-8 mx-auto mb-3 opacity-30"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-foreground">
            {initialBans.length === 0
              ? "Tidak ada IP yang sedang diblokir"
              : "Tidak ada IP yang cocok dengan pencarian"}
          </p>
        </div>
      ) : (
        <>
          {/* Mobile List */}
          <div className="divide-y divide-border/50 md:hidden">
            {filteredBans.map((ban) => {
              const isExpired =
                ban.expiresAt && new Date(ban.expiresAt) < new Date();
              return (
                <div
                  key={ban.id}
                  style={{ contentVisibility: "auto" }}
                  className={cn("py-3 space-y-2", isExpired && "opacity-55")}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-semibold truncate">
                      {ban.ipAddress}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {isExpired ? (
                        <Badge
                          variant="secondary"
                          className="h-5 rounded-full border-none bg-amber-500/15 px-2 text-[10px] text-amber-700 dark:text-amber-400"
                        >
                          Expired
                        </Badge>
                      ) : !ban.expiresAt ? (
                        <Badge
                          variant="secondary"
                          className="h-5 rounded-full border-none bg-amber-500/15 px-2 text-[10px] text-amber-700 dark:text-amber-400"
                        >
                          Permanen
                        </Badge>
                      ) : null}
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground break-words">
                    {ban.reason || "Tanpa alasan"}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      {ban.expiresAt ? (
                        <span>
                          Selesai: <FormattedDate date={ban.expiresAt} compact />
                        </span>
                      ) : (
                        <span>
                          Dibuat: <FormattedDate date={ban.createdAt} compact />
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="h-8 rounded-full px-3 text-xs touch-manipulation"
                        onClick={() => openEditDialog(ban)}
                        disabled={isProcessing}
                      >
                        <Edit2 className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 rounded-full px-3 text-xs text-destructive hover:text-destructive hover:bg-destructive/10 touch-manipulation"
                        onClick={() => setBanToDelete(ban)}
                        disabled={isProcessing}
                      >
                        <Trash2 className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                        Buka
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Borderless Table */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border/50 hover:bg-transparent">
                  <TableHead className="w-[180px] text-xs">Alamat IP</TableHead>
                  <TableHead className="text-xs">Alasan</TableHead>
                  <TableHead className="w-[180px] text-xs">Berakhir</TableHead>
                  <TableHead className="w-[140px] text-xs">Dibuat</TableHead>
                  <TableHead className="text-right w-[100px] text-xs">
                    Aksi
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredBans.map((ban) => {
                  const isExpired =
                    ban.expiresAt && new Date(ban.expiresAt) < new Date();
                  return (
                    <TableRow
                      key={ban.id}
                      className={cn(
                        "border-b border-border/40 hover:bg-muted/35 transition-colors",
                        isExpired && "opacity-55",
                      )}
                    >
                      <TableCell className="font-mono font-semibold text-sm">
                        <div className="flex items-center gap-1.5">
                          <span>{ban.ipAddress}</span>
                          {isExpired && (
                            <Badge
                              variant="secondary"
                              className="h-4 rounded-full border-none bg-amber-500/15 px-2 text-[10px] text-amber-700 dark:text-amber-400"
                            >
                              Expired
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="max-w-[260px] truncate text-sm">
                        {ban.reason || "—"}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                        {ban.expiresAt ? (
                          <FormattedDate date={ban.expiresAt} compact />
                        ) : (
                          <Badge
                            variant="secondary"
                            className="rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border-none px-2.5 text-[10px]"
                          >
                            Permanen
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                        <FormattedDate date={ban.createdAt} compact />
                      </TableCell>
                      <TableCell className="text-right space-x-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded-full"
                          onClick={() => openEditDialog(ban)}
                          disabled={isProcessing}
                          aria-label={`Edit blokir IP ${ban.ipAddress}`}
                          title="Edit"
                        >
                          <Edit2 className="h-4 w-4" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded-full text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => setBanToDelete(ban)}
                          disabled={isProcessing}
                          aria-label={`Buka blokir IP ${ban.ipAddress}`}
                          title="Buka Blokir"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      {/* Edit Ban Dialog */}
      <Dialog
        open={!!editBan}
        onOpenChange={(open) => !open && setEditBan(null)}
      >
        <DialogContent className="sm:max-w-[425px] overscroll-contain">
          <form onSubmit={handleUpdateBan}>
            <DialogHeader>
              <DialogTitle>Edit Data Blokir</DialogTitle>
              <DialogDescription>
                Perbarui alasan atau atur ulang durasi blokir untuk IP ini.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-1.5">
                <Label htmlFor="edit-ip">Alamat IP</Label>
                <Input
                  id="edit-ip"
                  value={editBan?.ipAddress ?? ""}
                  disabled
                  className="font-mono"
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="edit-reason">Alasan</Label>
                <Input
                  id="edit-reason"
                  name="reason"
                  autoComplete="off"
                  value={editReason}
                  onChange={(e) => setEditReason(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-duration">Atur Durasi Baru (Jam)</Label>
                <div className="flex flex-wrap gap-1.5">
                  {DURATION_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setEditDuration(preset.value)}
                      className={cn(
                        "rounded-full px-2.5 py-1 text-xs font-medium transition-colors touch-manipulation",
                        editDuration === preset.value
                          ? "bg-accent/15 text-accent font-semibold"
                          : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <Input
                  id="edit-duration"
                  name="duration"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  autoComplete="off"
                  value={editDuration}
                  onChange={(e) => setEditDuration(e.target.value)}
                  placeholder="Kosongkan untuk permanen…"
                />
              </div>
            </div>
            <DialogFooter className="gap-2 sm:gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditBan(null)}
                disabled={isProcessing}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isProcessing}>
                {isProcessing ? "Menyimpan…" : "Terapkan Perubahan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirm Unban */}
      <AlertDialog
        open={!!banToDelete}
        onOpenChange={(open) => !open && setBanToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Buka Blokir IP?</AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini akan menghapus IP{" "}
              <strong className="font-mono">{banToDelete?.ipAddress}</strong>{" "}
              dari daftar blokir. Pengguna tersebut akan dapat memposting
              kembali.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessing}>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => {
                e.preventDefault();
                handleUnban();
              }}
              disabled={isProcessing}
            >
              {isProcessing ? "Memproses…" : "Buka Blokir"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
