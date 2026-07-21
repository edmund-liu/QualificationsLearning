import type { Metadata } from "next";
import PortalAdmin from "@/components/admin/PortalAdmin";

export const metadata: Metadata = {
  title: "Portal Admin — Learning Portal",
};

export default function PortalAdminPage() {
  return (
    <main className="min-h-dvh bg-slate-950">
      <PortalAdmin />
    </main>
  );
}
