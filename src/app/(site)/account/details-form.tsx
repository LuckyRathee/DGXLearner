"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { DetailsFields } from "@/components/details-fields";
import type { DetailsErrors, ProfileDetails } from "@/lib/profile-details";
import { saveDetails } from "@/app/login/actions";

export function DetailsForm({ initial }: { initial: ProfileDetails }) {
  const [details, setDetails] = useState(initial);
  const [errors, setErrors] = useState<DetailsErrors>({});
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function save(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});
    setStatus(null);
    startTransition(async () => {
      const res = await saveDetails(details, null);
      if (res.ok) return setStatus({ ok: true, text: "Saved" });
      setErrors(res.details ?? {});
      if (!res.details) setStatus({ ok: false, text: res.error });
    });
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-5" noValidate>
      <DetailsFields value={details} onChange={setDetails} errors={errors} idPrefix="account" />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="secondary" size="sm" disabled={pending}>{pending ? "Saving…" : "Save details"}</Button>
        {status ? (
          <p role={status.ok ? "status" : "alert"} className={status.ok ? "text-small text-success" : "text-small text-danger"}>{status.text}</p>
        ) : null}
      </div>
    </form>
  );
}
