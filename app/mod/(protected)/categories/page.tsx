import { Plus, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getAllCategories } from "@/lib/actions/category.actions";
import { getAdminAuthorizer } from "@/lib/actions/moderation.actions";
import { CategoryFormDialog } from "@/components/mod/category-form-dialog";
import { CategoryDeleteButton } from "@/components/mod/category-delete-button";
import { CategoryReorderButtons } from "@/components/mod/category-reorder-buttons";

export default async function CategoriesPage() {
  await getAdminAuthorizer();
  const categories = await getAllCategories();

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <header className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-balance">
            Manajemen Kategori
          </h1>
          <p className="text-sm text-muted-foreground">
            Kelola pengelompokan board ({categories.length} kategori)
          </p>
        </header>
        <CategoryFormDialog mode="create">
          <Button
            size="sm"
            className="h-9 rounded-md px-3.5 text-xs font-medium self-start sm:self-auto"
          >
            <Plus className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
            Kategori Baru
          </Button>
        </CategoryFormDialog>
      </div>

      {categories.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground rounded-lg border border-border/60 bg-card text-sm">
          Belum ada kategori yang terdaftar.
        </div>
      ) : (
        <>
          {/* Mobile List */}
          <div className="divide-y divide-border/50 md:hidden">
            {categories.map((cat, index) => (
              <div
                key={cat.id}
                className="flex items-center justify-between gap-2 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-sm truncate">{cat.name}</p>
                  <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    Urutan #{cat.displayOrder}
                  </p>
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  <CategoryReorderButtons
                    categoryId={cat.id}
                    isFirst={index === 0}
                    isLast={index === categories.length - 1}
                  />
                  <CategoryFormDialog mode="edit" initialCategory={cat}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 rounded-full touch-manipulation"
                      aria-label={`Edit kategori ${cat.name}`}
                    >
                      <Settings className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </CategoryFormDialog>
                  <CategoryDeleteButton
                    categoryId={cat.id}
                    categoryName={cat.name}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Borderless Table */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border/50 hover:bg-transparent">
                  <TableHead className="text-xs">Nama Kategori</TableHead>
                  <TableHead className="w-[100px] text-xs">Urutan</TableHead>
                  <TableHead className="text-right w-[180px] px-4 text-xs">
                    Kendali
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.map((cat, index) => (
                  <TableRow
                    key={cat.id}
                    className="border-b border-border/40 hover:bg-muted/35 transition-colors"
                  >
                    <TableCell className="font-semibold">{cat.name}</TableCell>
                    <TableCell className="text-xs font-mono tabular-nums text-muted-foreground">
                      {cat.displayOrder}
                    </TableCell>
                    <TableCell className="text-right space-x-1 px-4">
                      <CategoryReorderButtons
                        categoryId={cat.id}
                        isFirst={index === 0}
                        isLast={index === categories.length - 1}
                      />
                      <CategoryFormDialog mode="edit" initialCategory={cat}>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded-full"
                          aria-label={`Edit kategori ${cat.name}`}
                        >
                          <Settings className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </CategoryFormDialog>
                      <CategoryDeleteButton
                        categoryId={cat.id}
                        categoryName={cat.name}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  );
}
