"use client";

import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { StudentQrCard } from "@/features/students/StudentQrCard";
import { useMe } from "./useMe";

/** The student's own QR card, to show at the door or save to their phone. */
export function StudentQrPage() {
  const me = useMe();

  if (me.isPending)
    return (
      <div
        aria-busy="true"
        className="h-64 animate-pulse rounded-xl border border-line bg-surface"
      />
    );
  if (me.isError)
    return (
      <Card className="p-8 text-center" role="alert">
        <p className="font-semibold">Could not load your QR card.</p>
        <Button className="mt-3" onClick={() => me.refetch()}>
          Retry
        </Button>
      </Card>
    );

  return (
    <div className="space-y-4">
      <p className="text-[13px] text-muted">
        Show this card when you arrive. Your teacher scans it to mark you
        present. Save the image to your phone so you always have it.
      </p>
      <Card>
        <CardHeader
          title="My QR card"
          hint={`${me.data.name} · ${me.data.id}`}
        />
        <StudentQrCard student={me.data} primary />
      </Card>
    </div>
  );
}
