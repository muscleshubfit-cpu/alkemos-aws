"use client";
import { AdminFoodImportView } from "@/components/views/AdminFoodImportView";

/**
 * /admin/food-import — F5-د (Wave-5 item 4): the staff food-table
 * import surface (behind the admin gate — AdminShell; the API route
 * itself gates on requireCoach so the coach staff role reaches the
 * same validated channel).
 */
export default function Page() {
  return <AdminFoodImportView />;
}
