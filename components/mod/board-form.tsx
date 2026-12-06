"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, Save, AlertCircle, Trash2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  createBoard,
  updateBoard,
  deleteBoard,
} from "@/lib/actions/board.actions";
import {
  BoardEntity,
  BoardCategoryEntity,
} from "@/lib/entities/board.entity";

interface BoardFormProps {
  initialBoard?: BoardEntity;
  categories: BoardCategoryEntity[];
  mode: "create" | "edit";
}

export function BoardForm({ initialBoard, categories, mode }: BoardFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const result =
      mode === "create"
        ? await createBoard(formData)
        : await updateBoard(formData);

    if (result.success) {
      router.push("/mod/boards");
    } else {
      setError(
        result.error ||
          `Gagal ${mode === "create" ? "membuat" : "memperbarui"} board`,
      );
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!initialBoard) return;
    setLoading(true);
    const result = await deleteBoard(initialBoard.id);
    if (result.success) {
      router.push("/mod/boards");
    } else {
      setError(result.error || "Gagal menghapus board");
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4 sm:space-y-6">
      <div className="flex items-center gap-3">
        <Button
          asChild
          variant="outline"
          size="icon"
          className="h-9 w-9 shrink-0"
        >
          <Link href="/mod/boards" aria-label="Kembali ke daftar board">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight truncate">
          {mode === "create" ? "Board Baru" : `Edit /${initialBoard?.code}/`}
        </h1>

        {mode === "edit" && initialBoard && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="ml-auto h-9 shrink-0"
              >
                <Trash2 className="h-4 w-4 mr-1.5" aria-hidden="true" />
                Hapus
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  Hapus Board /{initialBoard.code}/?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  Tindakan ini permanen. Semua thread dan post akan dihapus.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Batal</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDelete}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Ya, Hapus
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>

      <form onSubmit={handleSubmit}>
        {initialBoard && (
          <input type="hidden" name="id" value={initialBoard.id} />
        )}
        <Card className="rounded-2xl border-none bg-muted/25 shadow-none">
          <CardHeader>
            <CardTitle className="text-base">Rincian Board</CardTitle>
            <CardDescription className="text-xs">
              {mode === "create"
                ? "Tentukan identitas unik untuk board baru ini."
                : "Perbarui identitas board. Berhati-hatilah saat mengubah kode slug."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="code" className="text-xs font-medium">
                Kode Slug (misal: b, tech, art)
              </Label>
              <Input
                id="code"
                name="code"
                defaultValue={initialBoard?.code}
                placeholder="Hanya huruf kecil dan angka…"
                spellCheck={false}
                autoComplete="off"
                className="font-mono"
                required
                maxLength={10}
              />
              <p className="text-[11px] text-muted-foreground">
                Maksimal 10 karakter. Hanya huruf kecil (a–z) dan angka (0–9).
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-xs font-medium">
                Nama Board
              </Label>
              <Input
                id="name"
                name="name"
                defaultValue={initialBoard?.name}
                placeholder="Nama lengkap board…"
                autoComplete="off"
                required
                maxLength={100}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="categoryId" className="text-xs font-medium">
                Kategori
              </Label>
              <Select
                name="categoryId"
                defaultValue={initialBoard?.categoryId?.toString() || "none"}
              >
                <SelectTrigger id="categoryId">
                  <SelectValue placeholder="Pilih Kategori" />
                </SelectTrigger>
                <SelectContent>
                  {categories && categories.length > 0
                    ? categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id.toString()}>
                          {cat.name}
                        </SelectItem>
                      ))
                    : null}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description" className="text-xs font-medium">
                Deskripsi (Opsional)
              </Label>
              <Textarea
                id="description"
                name="description"
                defaultValue={initialBoard?.description || ""}
                placeholder="Berikan gambaran isi board ini…"
                className="resize-none"
                rows={4}
              />
            </div>

            {error && (
              <div
                role="alert"
                aria-live="polite"
                className="bg-destructive/10 border border-destructive/20 text-destructive text-xs p-3 rounded-md flex items-center gap-2"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
          </CardContent>
          <CardFooter className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 border-t pt-4 bg-muted/20">
            <Button
              asChild
              variant="outline"
              disabled={loading}
              className="w-full sm:w-auto"
            >
              <Link href="/mod/boards">Batal</Link>
            </Button>
            <Button
              type="submit"
              className="w-full sm:w-auto"
              disabled={loading}
            >
              <Save className="h-4 w-4 mr-1.5" aria-hidden="true" />
              {loading
                ? "Menyimpan…"
                : mode === "create"
                  ? "Simpan Board"
                  : "Simpan Perubahan"}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
