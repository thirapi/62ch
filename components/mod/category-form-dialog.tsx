"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createCategory,
  updateCategory,
} from "@/lib/actions/category.actions";
import { BoardCategoryEntity } from "@/lib/entities/board.entity";
import { Save } from "lucide-react";

interface CategoryFormDialogProps {
  initialCategory?: BoardCategoryEntity;
  mode: "create" | "edit";
  children: React.ReactNode;
}

export function CategoryFormDialog({
  initialCategory,
  mode,
  children,
}: CategoryFormDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const result =
      mode === "create"
        ? await createCategory(formData)
        : await updateCategory(formData);

    if (result.success) {
      setOpen(false);
      setLoading(false);
    } else {
      setError(
        result.error ||
          `Gagal ${mode === "create" ? "membuat" : "memperbarui"} kategori`,
      );
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[425px] overscroll-contain">
        <form onSubmit={handleSubmit}>
          {initialCategory && (
            <input type="hidden" name="id" value={initialCategory.id} />
          )}
          <DialogHeader>
            <DialogTitle>
              {mode === "create" ? "Kategori Baru" : "Edit Kategori"}
            </DialogTitle>
            <DialogDescription>
              {mode === "create"
                ? "Tambahkan kategori baru untuk mengelompokkan board."
                : "Perbarui nama kategori lalu simpan perubahan."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-1.5">
              <Label htmlFor="cat-name" className="text-xs font-medium">
                Nama Kategori
              </Label>
              <Input
                id="cat-name"
                name="name"
                defaultValue={initialCategory?.name}
                placeholder="Contoh: Budaya Pop…"
                autoComplete="off"
                required
              />
            </div>
            {error && (
              <p role="alert" aria-live="polite" className="text-xs text-destructive">
                {error}
              </p>
            )}
          </div>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Batal
            </Button>
            <Button type="submit" disabled={loading}>
              <Save className="h-4 w-4 mr-1.5" aria-hidden="true" />
              {loading ? "Menyimpan…" : "Simpan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
