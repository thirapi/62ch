import Link from "next/link";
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
import { Badge } from "@/components/ui/badge";
import { getAllBoards } from "@/lib/actions/board.actions";
import { getAdminOrModeratorAuthorizer } from "@/lib/actions/moderation.actions";

export default async function BoardsPage() {
  await getAdminOrModeratorAuthorizer();
  const boards = await getAllBoards();

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <header className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-balance">
            Manajemen Board
          </h1>
          <p className="text-sm text-muted-foreground">
            Kelola daftar board yang tersedia di situs ({boards.length} total)
          </p>
        </header>
        <Button
          asChild
          size="sm"
          className="h-9 rounded-md px-3.5 text-xs font-medium self-start sm:self-auto"
        >
          <Link href="/mod/boards/new">
            <Plus className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
            Board Baru
          </Link>
        </Button>
      </div>

      {boards.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground rounded-lg border border-border/60 bg-card text-sm">
          Belum ada board yang terdaftar.
        </div>
      ) : (
        <>
          {/* Mobile List */}
          <div className="divide-y divide-border/50 md:hidden">
            {boards.map((board) => (
              <div
                key={board.id}
                className="flex items-start justify-between gap-3 py-3"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant="secondary"
                      className="rounded-full border-none font-mono text-xs text-accent bg-accent/15 px-2"
                    >
                      /{board.code}/
                    </Badge>
                    <span className="font-semibold text-sm truncate">
                      {board.name}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2 break-words">
                    {board.description || "Tanpa deskripsi"}
                  </p>
                </div>
                <Button
                  asChild
                  variant="secondary"
                  size="sm"
                  className="h-8 rounded-full shrink-0 px-3 text-xs touch-manipulation"
                >
                  <Link href={`/mod/boards/${board.id}`}>
                    <Settings className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                    Edit
                  </Link>
                </Button>
              </div>
            ))}
          </div>

          {/* Desktop Borderless Table */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border/50 hover:bg-transparent">
                  <TableHead className="w-[110px] text-xs">Kode</TableHead>
                  <TableHead className="w-[220px] text-xs">Nama</TableHead>
                  <TableHead className="text-xs">Deskripsi</TableHead>
                  <TableHead className="text-right w-[90px] px-4 text-xs">
                    Aksi
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {boards.map((board) => (
                  <TableRow
                    key={board.id}
                    className="border-b border-border/40 hover:bg-muted/35 transition-colors"
                  >
                    <TableCell className="font-mono font-semibold text-accent">
                      /{board.code}/
                    </TableCell>
                    <TableCell className="font-medium">{board.name}</TableCell>
                    <TableCell className="max-w-md truncate text-xs text-muted-foreground">
                      {board.description || "—"}
                    </TableCell>
                    <TableCell className="text-right px-4">
                      <Button
                        asChild
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 rounded-full"
                      >
                        <Link
                          href={`/mod/boards/${board.id}`}
                          aria-label={`Edit board /${board.code}/`}
                          title="Edit board"
                        >
                          <Settings className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      </Button>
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
