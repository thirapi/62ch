"use client";

import { useState, useTransition } from "react";
import {
  Plus,
  UserCog,
  Shield,
  LayoutGrid,
  Check,
  Loader2,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  createStaffMember,
  assignBoardToStaff,
  unassignBoardFromStaff,
  deleteStaffMember,
} from "@/lib/actions/staff.actions";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface StaffMember {
  id: string;
  email: string;
  role: string;
  assignedBoardIds: number[];
}

interface Board {
  id: number;
  code: string;
  name: string;
}

export function StaffManager({
  initialStaff,
  allBoards,
}: {
  initialStaff: StaffMember[];
  allBoards: Board[];
}) {
  const [isPending, startTransition] = useTransition();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState("janitor");
  const [staffToDelete, setStaffToDelete] = useState<StaffMember | null>(null);
  const [boardAccessMember, setBoardAccessMember] =
    useState<StaffMember | null>(null);

  const liveBoardAccessMember = boardAccessMember
    ? (initialStaff.find((s) => s.id === boardAccessMember.id) ??
      boardAccessMember)
    : null;

  async function handleCreate(formData: FormData) {
    formData.set("role", selectedRole);
    const email = formData.get("email") as string;

    startTransition(async () => {
      const res = await createStaffMember(formData);
      if (res.success) {
        setIsCreateOpen(false);
        setSelectedRole("janitor");
        toast.success(`Anggota staf ${email} berhasil dibuat`);
      } else {
        toast.error(res.error || "Gagal membuat anggota staf");
      }
    });
  }

  async function handleToggleAssignment(
    userId: string,
    boardId: number,
    currentlyAssigned: boolean,
  ) {
    startTransition(async () => {
      const res = currentlyAssigned
        ? await unassignBoardFromStaff(userId, boardId)
        : await assignBoardToStaff(userId, boardId);

      if (res.success) {
        toast.success("Penugasan diperbarui");
      } else {
        toast.error(res.error || "Gagal memperbarui penugasan");
      }
    });
  }

  async function confirmDelete() {
    if (!staffToDelete) return;
    const id = staffToDelete.id;
    startTransition(async () => {
      const res = await deleteStaffMember(id);
      if (res.success) {
        toast.success("Anggota staf berhasil dihapus");
        setStaffToDelete(null);
      } else {
        toast.error(res.error || "Gagal menghapus anggota staf");
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {initialStaff.length} akun aktif
        </span>

        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="h-9 rounded-full px-4">
              <Plus className="h-4 w-4 mr-1.5" aria-hidden="true" />
              Tambah Staf
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px] overscroll-contain">
            <form action={handleCreate}>
              <DialogHeader>
                <DialogTitle>Buat Anggota Staf Baru</DialogTitle>
                <DialogDescription className="text-xs">
                  Moderator memiliki akses global, sedangkan Janitor terbatas
                  pada board tertentu.
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-4 py-4">
                <div className="grid gap-1.5">
                  <Label htmlFor="staff-email" className="text-xs font-medium">
                    Email Pengguna
                  </Label>
                  <Input
                    id="staff-email"
                    name="email"
                    type="email"
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="staff@example.com…"
                    required
                  />
                </div>

                <div className="grid gap-1.5">
                  <Label htmlFor="role-select" className="text-xs font-medium">
                    Role Staf
                  </Label>
                  <Select value={selectedRole} onValueChange={setSelectedRole}>
                    <SelectTrigger id="role-select">
                      <SelectValue placeholder="Pilih Role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="moderator">
                        Moderator (Global)
                      </SelectItem>
                      <SelectItem value="janitor">
                        Janitor (Per-Board)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-1.5">
                  <Label
                    htmlFor="staff-password"
                    className="text-xs font-medium"
                  >
                    Password Akun
                  </Label>
                  <Input
                    id="staff-password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Kosongkan untuk default staff123…"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Kosongkan jika ingin menggunakan password default
                    ‘staff123’.
                  </p>
                </div>
              </div>

              <DialogFooter className="gap-2 sm:gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCreateOpen(false)}
                  disabled={isPending}
                >
                  Batal
                </Button>
                <Button type="submit" disabled={isPending}>
                  {isPending && (
                    <Loader2
                      className="mr-1.5 h-3.5 w-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  )}
                  {isPending ? "Menyimpan…" : "Simpan Staf"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {initialStaff.length === 0 ? (
        <div className="py-16 text-center text-muted-foreground rounded-2xl bg-muted/25">
          <UserCog
            className="h-8 w-8 mx-auto mb-3 opacity-30"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-foreground">
            Belum ada anggota staf yang terdaftar.
          </p>
          <p className="text-xs mt-1">Klik “Tambah Staf” untuk memulai.</p>
        </div>
      ) : (
        <>
          {/* Mobile List */}
          <div className="divide-y divide-border/50 md:hidden">
            {initialStaff.map((member) => (
              <div key={member.id} className="py-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">
                      {member.email}
                    </p>
                    <p className="font-mono text-[10px] text-muted-foreground">
                      ID: {member.id.split("-")[0]}
                    </p>
                  </div>
                  <Badge
                    variant="secondary"
                    className={cn(
                      "rounded-full border-none font-mono text-[10px] uppercase shrink-0 px-2.5",
                      member.role === "moderator"
                        ? "bg-purple-500/15 text-purple-700 dark:text-purple-400"
                        : "bg-blue-500/15 text-blue-700 dark:text-blue-400",
                    )}
                  >
                    {member.role}
                  </Badge>
                </div>

                <div className="flex flex-wrap gap-1">
                  {member.role === "moderator" ? (
                    <span className="text-xs text-muted-foreground">
                      Akses Global (Semua Board)
                    </span>
                  ) : member.assignedBoardIds.length > 0 ? (
                    member.assignedBoardIds.map((bid) => {
                      const board = allBoards.find((b) => b.id === bid);
                      return (
                        <Badge
                          key={bid}
                          variant="secondary"
                          className="rounded-full border-none font-mono text-[10px] text-accent bg-accent/15 px-2"
                        >
                          /{board?.code || bid}/
                        </Badge>
                      );
                    })
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      Belum ada board ditugaskan
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-end gap-1.5 pt-1">
                  {member.role === "janitor" && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="h-8 rounded-full px-3 text-xs touch-manipulation"
                      onClick={() => setBoardAccessMember(member)}
                    >
                      <LayoutGrid
                        className="h-3.5 w-3.5 mr-1"
                        aria-hidden="true"
                      />
                      Atur Board
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setStaffToDelete(member)}
                    disabled={isPending}
                    className="h-8 rounded-full px-3 text-xs text-destructive hover:text-destructive hover:bg-destructive/10 touch-manipulation"
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                    Hapus
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Borderless Table */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border/50 hover:bg-transparent">
                  <TableHead className="w-[240px] text-xs">
                    Informasi Akun
                  </TableHead>
                  <TableHead className="w-[110px] text-xs">Role</TableHead>
                  <TableHead className="text-xs">
                    Board yang Ditugaskan
                  </TableHead>
                  <TableHead className="text-right w-[170px] px-4 text-xs">
                    Aksi
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {initialStaff.map((member) => (
                  <TableRow
                    key={member.id}
                    className="border-b border-border/40 hover:bg-muted/35 transition-colors"
                  >
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-semibold text-sm">
                          {member.email}
                        </span>
                        <span className="font-mono text-[10px] text-muted-foreground">
                          ID: {member.id.split("-")[0]}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className={cn(
                          "rounded-full border-none font-mono text-[10px] uppercase px-2.5",
                          member.role === "moderator"
                            ? "bg-purple-500/15 text-purple-700 dark:text-purple-400"
                            : "bg-blue-500/15 text-blue-700 dark:text-blue-400",
                        )}
                      >
                        {member.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1 items-center">
                        {member.role === "moderator" ? (
                          <span className="text-xs text-muted-foreground">
                            Akses Global (Semua Board)
                          </span>
                        ) : member.assignedBoardIds.length > 0 ? (
                          member.assignedBoardIds.map((bid) => {
                            const board = allBoards.find((b) => b.id === bid);
                            return (
                              <Badge
                                key={bid}
                                variant="secondary"
                                className="rounded-full border-none font-mono text-[10px] text-accent bg-accent/15 px-2"
                              >
                                /{board?.code || bid}/
                              </Badge>
                            );
                          })
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Tidak ada board
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right px-4">
                      <div className="inline-flex items-center gap-1">
                        {member.role === "janitor" && (
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            className="h-8 rounded-full px-3 text-xs"
                            onClick={() => setBoardAccessMember(member)}
                          >
                            <LayoutGrid
                              className="h-3.5 w-3.5 mr-1.5"
                              aria-hidden="true"
                            />
                            Atur Board
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setStaffToDelete(member)}
                          disabled={isPending}
                          className="h-8 w-8 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          aria-label={`Hapus staf ${member.email}`}
                          title="Hapus staf"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      {/* Security Note */}
      <div className="flex items-start gap-2.5 p-3.5 bg-muted/35 rounded-xl max-w-2xl">
        <Shield
          className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0"
          aria-hidden="true"
        />
        <p className="text-xs text-muted-foreground leading-relaxed">
          <strong className="text-foreground">Catatan Keamanan:</strong>{" "}
          Moderator memiliki akses global dan dapat melakukan Blokir IP. Janitor
          hanya mengelola board yang ditugaskan dan tidak dapat memblokir IP.
        </p>
      </div>

      {/* Board Access Control Dialog */}
      <Dialog
        open={!!liveBoardAccessMember}
        onOpenChange={(open) => !open && setBoardAccessMember(null)}
      >
        <DialogContent className="max-w-xl max-h-[82dvh] overflow-y-auto overscroll-contain rounded-2xl">
          {liveBoardAccessMember && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-base">
                  <Shield className="h-4 w-4 text-accent" aria-hidden="true" />
                  Akses Board Janitor
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Pilih board yang dapat dikelola oleh{" "}
                  <strong className="text-foreground">
                    {liveBoardAccessMember.email}
                  </strong>
                  . Perubahan tersimpan langsung saat diklik.
                </DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 py-2">
                {allBoards.map((board) => {
                  const isAssigned =
                    liveBoardAccessMember.assignedBoardIds.includes(board.id);
                  return (
                    <button
                      key={board.id}
                      type="button"
                      onClick={() =>
                        handleToggleAssignment(
                          liveBoardAccessMember.id,
                          board.id,
                          isAssigned,
                        )
                      }
                      disabled={isPending}
                      aria-pressed={isAssigned}
                      className={cn(
                        "flex flex-col items-start p-3 rounded-xl text-left transition-colors relative touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        isAssigned
                          ? "bg-accent/15 text-foreground"
                          : "bg-muted/35 hover:bg-muted/60",
                      )}
                    >
                      <div className="flex items-center justify-between w-full mb-0.5">
                        <span className="font-mono font-bold text-xs text-accent">
                          /{board.code}/
                        </span>
                        {isAssigned && (
                          <Check
                            className="h-3.5 w-3.5 text-accent shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <span className="text-xs truncate w-full text-foreground">
                        {board.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Confirm Delete Staff */}
      <AlertDialog
        open={!!staffToDelete}
        onOpenChange={(open) => !open && setStaffToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Anggota Staf?</AlertDialogTitle>
            <AlertDialogDescription>
              Akun{" "}
              <strong className="font-mono text-foreground">
                {staffToDelete?.email}
              </strong>{" "}
              akan dihapus secara permanen dan kehilangan akses moderasi.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                confirmDelete();
              }}
              disabled={isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isPending ? "Menghapus…" : "Ya, Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
