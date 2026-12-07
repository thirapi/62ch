"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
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
import { DeletePostButton } from "./delete-post-button";
import { ReportButton } from "./report-button";
import { BanDialog } from "./ban-dialog";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useStaffSession } from "@/hooks/use-staff-session";
import { useToast } from "@/hooks/use-toast";
import {
  deleteReply,
  deleteThread,
  getPostIpForMod,
  lockThread,
  markAsNsfw,
  pinThread,
} from "@/lib/actions/moderation.actions";
import { buildPostSharePath } from "@/lib/utils/post-share";

interface PostActionsProps {
  postId: number;
  postNumber: number;
  threadId?: number;
  postType: "thread" | "reply";
  boardCode: string;
  onHide: () => void;
  className?: string;
  isOP?: boolean;
  onQuote?: () => void;
}

export function PostActions({
  postId,
  postNumber,
  threadId,
  postType,
  boardCode,
  onHide,
  className,
  isOP = false,
  onQuote,
}: PostActionsProps) {
  const [showDelete, setShowDelete] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const [modDeleteOpen, setModDeleteOpen] = useState(false);
  const [modBanIp, setModBanIp] = useState<string | null>(null);
  const [modBanAndDelete, setModBanAndDelete] = useState(false);
  const [isModBusy, setIsModBusy] = useState(false);

  const staffSession = useStaffSession();
  const router = useRouter();
  const { toast } = useToast();

  const canModerateBoard =
    staffSession !== null &&
    (staffSession.role !== "janitor" ||
      staffSession.janitorBoardCodes.includes(boardCode));
  const canBan = canModerateBoard && staffSession?.role !== "janitor";

  async function runModAction(
    actionFn: () => Promise<{ success: boolean; error?: string }>,
    successMsg: string,
  ) {
    setIsModBusy(true);
    try {
      const res = await actionFn();
      if (res.success) {
        toast({ title: "Mod", description: successMsg });
        router.refresh();
      } else {
        toast({
          title: "Gagal",
          description: res.error || "Tindakan moderasi gagal",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Kesalahan",
        description: "Terjadi kesalahan saat menjalankan aksi mod",
        variant: "destructive",
      });
    } finally {
      setIsModBusy(false);
    }
  }

  async function handleModBan(andDelete: boolean) {
    setIsModBusy(true);
    try {
      const res = await getPostIpForMod(postType, postId);
      if (res.success && res.ipAddress) {
        setModBanAndDelete(andDelete);
        setModBanIp(res.ipAddress);
      } else {
        toast({
          title: "Gagal",
          description: res.error || "IP tidak ditemukan",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Kesalahan",
        description: "Gagal mengambil IP poster",
        variant: "destructive",
      });
    } finally {
      setIsModBusy(false);
    }
  }

  async function handleCopyLink() {
    const effectiveThreadId = threadId ?? postId;
    const shareUrl = `${window.location.origin}${buildPostSharePath({
      boardCode,
      threadId: effectiveThreadId,
      postType,
      postNumber,
    })}`;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = shareUrl;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        const copied = document.execCommand("copy");
        document.body.removeChild(textarea);
        if (!copied) {
          throw new Error("Copy command failed");
        }
      }
      toast({ title: "Tautan disalin", description: `Post No.${postNumber}` });
    } catch {
      toast({
        title: "Gagal menyalin tautan",
        variant: "destructive",
      });
    }
  }

  return (
    <div className={cn("inline-flex items-center ml-1", className)}>
      <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
        <DropdownMenuTrigger asChild>
          <button 
            className={cn(
              "p-0 transition-all text-xs leading-none text-muted-foreground/60 hover:text-accent font-serif cursor-pointer",
              isOpen && "text-accent rotate-90"
            )}
            title="Opsi Postingan"
          >
            <span className="inline-block transform origin-center translate-y-[-1px]">▶</span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-36 rounded-sm border-muted/30 shadow-sm">
          {onQuote && (
            <>
              <DropdownMenuItem onClick={onQuote} className="cursor-pointer text-xs py-1 text-accent font-semibold focus:text-accent">
                Balas Postingan
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-0.5 opacity-50" />
            </>
          )}

          <DropdownMenuItem onClick={handleCopyLink} className="cursor-pointer text-xs py-1">
            Salin Tautan
          </DropdownMenuItem>

          <DropdownMenuItem onClick={onHide} className="cursor-pointer text-xs py-1">
            Sembunyikan
          </DropdownMenuItem>
           
          <DropdownMenuSeparator className="my-0.5 opacity-50" />
          
          <DropdownMenuItem 
            onClick={() => setShowReport(true)} 
            className="cursor-pointer text-xs py-1"
          >
            Laporkan
          </DropdownMenuItem>
          
          <DropdownMenuItem 
            onClick={() => setShowDelete(true)} 
            className="cursor-pointer text-xs py-1 text-destructive focus:text-destructive"
          >
            Hapus
          </DropdownMenuItem>

          {canModerateBoard && (
            <>
              <DropdownMenuSeparator className="my-0.5 opacity-50" />
              <DropdownMenuLabel className="py-1 px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Moderasi
              </DropdownMenuLabel>
              <DropdownMenuItem
                disabled={isModBusy}
                onClick={() => setModDeleteOpen(true)}
                className="cursor-pointer text-xs py-1.5 text-destructive focus:text-destructive"
              >
                Hapus (Mod)
              </DropdownMenuItem>
              {canBan && (
                <>
                  <DropdownMenuItem
                    disabled={isModBusy}
                    onClick={() => handleModBan(false)}
                    className="cursor-pointer text-xs py-1.5"
                  >
                    Blokir IP
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={isModBusy}
                    onClick={() => handleModBan(true)}
                    className="cursor-pointer text-xs py-1.5 text-destructive focus:text-destructive"
                  >
                    Blokir &amp; Hapus
                  </DropdownMenuItem>
                </>
              )}
              <DropdownMenuItem
                disabled={isModBusy}
                onClick={() =>
                  runModAction(
                    () => markAsNsfw(postType, postId),
                    "Postingan ditandai NSFW",
                  )
                }
                className="cursor-pointer text-xs py-1.5"
              >
                Tandai NSFW
              </DropdownMenuItem>
              {postType === "thread" && (
                <>
                  <DropdownMenuItem
                    disabled={isModBusy}
                    onClick={() =>
                      runModAction(
                        () => lockThread(postId),
                        "Thread dikunci",
                      )
                    }
                    className="cursor-pointer text-xs py-1.5"
                  >
                    Kunci Thread
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={isModBusy}
                    onClick={() =>
                      runModAction(
                        () => pinThread(postId),
                        "Thread disematkan",
                      )
                    }
                    className="cursor-pointer text-xs py-1.5"
                  >
                    Sematkan Thread
                  </DropdownMenuItem>
                </>
              )}
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Dialog Triggers (Hidden) */}
      <div className="hidden">
        {showDelete && (
          <DeletePostButton 
            postId={postId} 
            postType={postType} 
            boardCode={boardCode} 
            open={showDelete}
            onOpenChange={setShowDelete}
            trigger={null}
          />
        )}
        {showReport && (
          <ReportButton 
            contentType={postType} 
            contentId={postId} 
            open={showReport}
            onOpenChange={setShowReport}
            trigger={null}
          />
        )}
      </div>

      {/* Mod Delete Confirmation */}
      {modDeleteOpen && (
        <AlertDialog open={modDeleteOpen} onOpenChange={setModDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                Hapus {postType === "thread" ? "Thread" : "Reply"} #{postId}?
              </AlertDialogTitle>
              <AlertDialogDescription>
                Tindakan moderasi ini akan menghapus konten dari situs publik.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isModBusy}>Batal</AlertDialogCancel>
              <AlertDialogAction
                disabled={isModBusy}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={async (e) => {
                  e.preventDefault();
                  setModDeleteOpen(false);
                  await runModAction(
                    () =>
                      postType === "thread"
                        ? deleteThread(postId)
                        : deleteReply(postId),
                    "Konten berhasil dihapus",
                  );
                }}
              >
                Ya, Hapus
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {/* Mod Ban / Ban & Delete Dialog */}
      {modBanIp && (
        <BanDialog
          ipAddress={modBanIp}
          isOpen={true}
          onOpenChange={(open) => {
            if (!open) {
              setModBanIp(null);
              setModBanAndDelete(false);
            }
          }}
          onSuccess={async () => {
            const shouldDelete = modBanAndDelete;
            setModBanIp(null);
            setModBanAndDelete(false);
            if (shouldDelete) {
              await runModAction(
                () =>
                  postType === "thread"
                    ? deleteThread(postId)
                    : deleteReply(postId),
                "IP diblokir & konten dihapus",
              );
            }
          }}
        />
      )}
    </div>
  );
}
