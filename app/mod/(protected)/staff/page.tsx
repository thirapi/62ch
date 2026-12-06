import { getStaffList } from "@/lib/actions/staff.actions";
import { getAllBoards } from "@/lib/actions/board.actions";
import { getAdminAuthorizer } from "@/lib/actions/moderation.actions";
import { StaffManager } from "./staff-manager";

export default async function StaffPage() {
  await getAdminAuthorizer();
  const [staff, allBoards] = await Promise.all([
    getStaffList(),
    getAllBoards(),
  ]);

  return (
    <div className="space-y-4 sm:space-y-6">
      <header className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-balance">
          Manajemen Staf
        </h1>
        <p className="text-sm text-muted-foreground">
          Kelola akun moderator dan janitor serta atur akses board mereka
        </p>
      </header>

      <StaffManager initialStaff={staff} allBoards={allBoards} />
    </div>
  );
}
