"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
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
import {
  Ban,
  CheckCircle,
  Lock,
  LockKeyholeOpen,
  Pin,
  PinOff,
  ShieldAlert,
  Trash2,
  XCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  lockThread,
  unlockThread,
  pinThread,
  unpinThread,
  deleteThread,
  deleteReply,
  resolveReport,
  dismissReport,
  markAsNsfw,
} from "@/lib/actions/moderation.actions";
import { useToast } from "@/hooks/use-toast";
import { BanDialog } from "@/components/ban-dialog";

interface ModActionsProps {
  reportId: number;
  contentType: string;
  contentId: number;
  ipAddress?: string | null;
  isLocked?: boolean;
  isPinned?: boolean;
  isBanned?: boolean;
  userRole?: string | null;
  onSuccess?: () => void;
}

export function ModActions({
  reportId,
  contentType,
  contentId,
  ipAddress,
  isLocked,
  isPinned,
  isBanned,
  userRole,
  onSuccess,
}: ModActionsProps) {
  const [processingAction, setProcessingAction] = useState<string | null>(null);
  const [isBanDialogOpen, setIsBanDialogOpen] = useState(false);
  const [banAndDeleteMode, setBanAndDeleteMode] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  const isProcessing = processingAction !== null;

  async function executeAction(action: string) {
    setProcessingAction(action);
    try {
      let result;

      switch (action) {
        case "lock":
          if (contentType === "thread") {
            result = isLocked
              ? await unlockThread(contentId)
              : await lockThread(contentId);
          }
          break;
        case "pin":
          if (contentType === "thread") {
            result = isPinned
              ? await unpinThread(contentId)
              : await pinThread(contentId);
          }
          break;
        case "delete":
          result =
            contentType === "thread"
              ? await deleteThread(contentId)
              : await deleteReply(contentId);
          break;
        case "resolve":
          result = await resolveReport(reportId);
          break;
        case "dismiss":
          result = await dismissReport(reportId);
          break;
        case "markNsfw":
          result = await markAsNsfw(
            contentType as "thread" | "reply",
            contentId,
          );
          break;
      }

      if (result?.success) {
        toast({
          title: "Sukses",
          description: "Tindakan berhasil diselesaikan",
        });
        setIsDeleteConfirmOpen(false);
        onSuccess?.();
        router.refresh();
      } else {
        toast({
          title: "Kesalahan",
          description: result?.error || "Gagal melakukan tindakan",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error performing action:", error);
      toast({
        title: "Kesalahan",
        description: "Terjadi kesalahan tak terduga",
        variant: "destructive",
      });
    } finally {
      setProcessingAction(null);
    }
  }

  function handleBanClick(andDelete = false) {
    if (userRole === "janitor") {
      toast({
        title: "Izin Ditolak",
        description: "Janitor tidak diizinkan melakukan blokir IP",
        variant: "destructive",
      });
      return;
    }
    if (!ipAddress) {
      toast({
        title: "Kesalahan",
        description: "IP Address tidak ditemukan",
        variant: "destructive",
      });
      return;
    }
    if (isBanned && !andDelete) {
      toast({
        title: "Informasi",
        description: "IP ini sudah dalam daftar blokir",
      });
      return;
    }
    setBanAndDeleteMode(andDelete);
    setIsBanDialogOpen(true);
  }

  return (
    <div className="space-y-2">
      {/* Primary Report Decision */}
      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          size="sm"
          onClick={() => executeAction("resolve")}
          disabled={isProcessing}
          className="h-8 rounded-md bg-accent text-accent-foreground hover:bg-accent/90 text-xs font-medium touch-manipulation"
        >
          <CheckCircle className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
          {processingAction === "resolve" ? "Memproses…" : "Selesaikan"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => executeAction("dismiss")}
          disabled={isProcessing}
          className="h-8 rounded-md text-xs font-medium touch-manipulation"
        >
          <XCircle className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
          {processingAction === "dismiss" ? "Memproses…" : "Abaikan"}
        </Button>
      </div>

      {/* Content Actions */}
      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant="destructive"
          size="sm"
          onClick={() => setIsDeleteConfirmOpen(true)}
          disabled={isProcessing}
          className="h-8 rounded-md text-xs font-medium touch-manipulation"
        >
          <Trash2 className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
          {processingAction === "delete" ? "Menghapus…" : "Hapus"}
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => executeAction("markNsfw")}
          disabled={isProcessing}
          className="h-8 rounded-md text-xs font-medium touch-manipulation"
        >
          <ShieldAlert
            className="h-3.5 w-3.5 mr-1.5 text-destructive"
            aria-hidden="true"
          />
          {processingAction === "markNsfw" ? "Memproses…" : "Tandai NSFW"}
        </Button>

        {contentType === "thread" && (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => executeAction("lock")}
              disabled={isProcessing}
              className="h-8 rounded-md text-xs font-medium touch-manipulation"
            >
              {isLocked ? (
                <>
                  <LockKeyholeOpen
                    className="h-3.5 w-3.5 mr-1.5"
                    aria-hidden="true"
                  />
                  Buka Kunci
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                  Kunci
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => executeAction("pin")}
              disabled={isProcessing}
              className="h-8 rounded-md text-xs font-medium touch-manipulation"
            >
              {isPinned ? (
                <>
                  <PinOff className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                  Lepas Sematan
                </>
              ) : (
                <>
                  <Pin className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                  Sematkan
                </>
              )}
            </Button>
          </>
        )}
      </div>

      {/* User IP Action */}
      {ipAddress && userRole !== "janitor" && (
        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleBanClick(false)}
            disabled={isProcessing || isBanned}
            className="h-8 rounded-md text-xs font-medium touch-manipulation"
          >
            <Ban className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
            {isBanned ? "Sudah Diblokir" : "Blokir IP"}
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => handleBanClick(true)}
            disabled={isProcessing}
            className="h-8 rounded-md text-xs font-medium touch-manipulation"
          >
            <Ban className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
            Blokir &amp; Hapus
          </Button>
        </div>
      )}

      {/* Confirm Delete Content */}
      <AlertDialog
        open={isDeleteConfirmOpen}
        onOpenChange={setIsDeleteConfirmOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Hapus {contentType === "thread" ? "Thread" : "Reply"} #{contentId}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Konten yang dihapus tidak akan tampil lagi di situs publik.
              Pastikan Anda sudah meninjau konteksnya terlebih dahulu.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessing}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                executeAction("delete");
              }}
              disabled={isProcessing}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {processingAction === "delete" ? "Menghapus…" : "Ya, Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {ipAddress && (
        <BanDialog
          ipAddress={ipAddress}
          isOpen={isBanDialogOpen}
          onOpenChange={(open) => {
            setIsBanDialogOpen(open);
            if (!open) setBanAndDeleteMode(false);
          }}
          onSuccess={() => {
            if (banAndDeleteMode) {
              setBanAndDeleteMode(false);
              executeAction("delete");
            }
          }}
        />
      )}
    </div>
  );
}
