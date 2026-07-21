import type { Metadata } from "next";
import Portal3D from "@/components/portal/Portal3D";
import { loadPortal } from "@/lib/portal/store";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const data = await loadPortal();
  return { title: data.siteTitle, description: data.siteTagline };
}

export default async function PortalPage() {
  const data = await loadPortal();
  const pillars = [...data.pillars].sort((a, b) => a.order - b.order);
  return (
    <Portal3D
      siteTitle={data.siteTitle}
      siteTagline={data.siteTagline}
      pillars={pillars}
      brand={data.brand}
    />
  );
}
