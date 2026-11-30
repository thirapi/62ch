"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Ban } from "lucide-react";
import { banUser } from "@/lib/actions/moderation.actions";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

interface BanDialogProps {
  ipAddress: string;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const DURATION_PRESETS = [
  { label: "1 Jam", value: "1" },
  { label: "24 Jam", value: "24" },
  { label: "7 Hari", value: "168" },
  { label: "30 Hari", value: "720" },
  { label: "Permanen", value: "" },
] as const;

export function BanDialog({
  ipAddress,
  isOpen,
  onOpenChange,
  onSuccess,
}: BanDialogProps) {
  const [reason, setReason] = useState("Spam / Melanggar Aturan");
  const [duration, setDuration] = useState("24");
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  async function handleBan(e: React.FormEvent) {
    e.preventDefault();
    setIsProcessing(true);
    try {
      const parsed = duration ? Number.parseInt(duration, 10) : undefined;
      const durationHours = parsed && parsed > 0 ? parsed : undefined;
      const result = await banUser(ipAddress, reason, durationHours);

      if (result.success) {
        toast({
          title: "Berhasil",
          description: `IP ${ipAddress} telah diblokir.`,
        });
        onOpenChange(false);
        onSuccess?.();
        router.refresh();
      } else {
        toast({
          title: "Gagal",
          description: result.error || "Gagal memblokir IP",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Kesalahan",
        description: "Terjadi kesalahan saat mencoba memblokir IP",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px] overscroll-contain">
        <form onSubmit={handleBan}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Ban className="h-4 w-4" aria-hidden="true" />
              Blokir Alamat IP
            </DialogTitle>
            <DialogDescription>
              Mencegah pengguna dengan IP{" "}
              <strong className="font-mono text-foreground">{ipAddress}</strong>{" "}
              untuk memposting konten baru.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-1.5">
              <Label htmlFor="ban-reason" className="text-xs font-medium">
                Alasan Pemblokiran
              </Label>
              <Input
                id="ban-reason"
                name="reason"
                autoComplete="off"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Contoh: Spam berulang…"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="ban-duration" className="text-xs font-medium">
                Durasi (Jam)
              </Label>
              <div className="flex flex-wrap gap-1.5">
                {DURATION_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setDuration(preset.value)}
                    className={cn(
                      "rounded-full px-2.5 py-1 text-xs font-medium transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      duration === preset.value
                        ? "bg-accent/15 text-accent font-semibold"
                        : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <Input
                id="ban-duration"
                name="duration"
                type="number"
                inputMode="numeric"
                min={0}
                autoComplete="off"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="Kosongkan untuk permanen…"
              />
              <p className="text-[11px] text-muted-foreground">
                Kosongkan atau isi 0 untuk pemblokiran permanen.
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isProcessing}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={isProcessing}
            >
              {isProcessing ? "Memproses…" : "Konfirmasi Blokir"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
