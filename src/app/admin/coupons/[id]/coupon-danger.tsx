"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { deleteCoupon, setCouponActive } from "../actions";

export function CouponDanger({ id, used, active }: { id: string; used: number; active: boolean }) {
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <section className="flex flex-col gap-3 border-t border-line pt-4">
      <Button type="button" variant="secondary" size="sm" disabled={pending} onClick={() => start(() => setCouponActive(id, !active))}>
        {active ? "Pause coupon" : "Resume coupon"}
      </Button>
      {used > 0 ? (
        <p className="text-small text-muted">Used coupons can&apos;t be deleted, so past orders keep their record. Pause it instead.</p>
      ) : confirm ? (
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" className="bg-danger hover:bg-[#8a1622]" disabled={pending} onClick={() => start(async () => { const r = await deleteCoupon(id); if (r?.error) setError(r.error); })}>
            Delete permanently
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setConfirm(false)}>Cancel</Button>
        </div>
      ) : (
        <Button type="button" variant="danger" size="sm" onClick={() => setConfirm(true)}>Delete coupon…</Button>
      )}
      {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
    </section>
  );
}
