import { getAdmin } from "@/features/admin/auth";
import { db } from "@/lib/db";

// The mailing list as a spreadsheet, for whatever newsletter tool the owner
// picks. Owner only; never cached.
export async function GET() {
  if (!(await getAdmin())) return new Response("Not found", { status: 404 });
  const rows = await db.newsletterSubscriber.findMany({ where: { unsubscribedAt: null }, orderBy: { createdAt: "asc" }, select: { email: true, createdAt: true } });
  // A leading = + - @ would run as a formula in a spreadsheet; quote it out.
  const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
  const csv = ["email,joined", ...rows.map((r) => `${cell(r.email)},${r.createdAt.toISOString().slice(0, 10)}`)].join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ach-subscribers-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
