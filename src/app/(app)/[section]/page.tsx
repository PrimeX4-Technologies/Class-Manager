import { notFound } from "next/navigation";
import { ALL_NAV, titleFor } from "@/components/layout/nav";
import { Card } from "@/components/ui/Card";

export function generateStaticParams() {
  return ALL_NAV.map((n) => ({ section: n.href.slice(1) }));
}

/** Placeholder for screens that are not built yet. */
export default async function ComingSoon({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!ALL_NAV.some((n) => n.href === `/${section}`)) notFound();
  return (
    <Card className="p-8 text-center">
      <h2 className="text-base font-semibold">{titleFor(`/${section}`)}</h2>
      <p className="mt-1 text-muted">This screen is not built yet.</p>
    </Card>
  );
}
