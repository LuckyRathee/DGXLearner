"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { DetailsFields } from "@/components/details-fields";
import { emptyDetails, type DetailsErrors, type ProfileDetails } from "@/lib/profile-details";
import { saveDetails } from "../login/actions";

export function WelcomeForm({ next, firstName }: { next: string; firstName: string | null }) {
  const [details, setDetails] = useState<ProfileDetails>(emptyDetails);
  const [errors, setErrors] = useState<DetailsErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function save(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});
    setError(null);
    startTransition(async () => {
      const res = await saveDetails(details, next);
      if (!res.ok) {
        setErrors(res.details ?? {});
        if (!res.details) setError(res.error);
      }
    });
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-8" noValidate>
      <div className="flex flex-col gap-2">
        <h1 className="text-display font-semibold tracking-[-0.01em]">{firstName ? `Welcome, ${firstName}` : "One more step"}</h1>
        <p className="text-muted">Tell us a little about yourself. It helps us shape courses for the people taking them.</p>
      </div>
      <div className="flex flex-col gap-5">
        <DetailsFields value={details} onChange={setDetails} errors={errors} idPrefix="welcome" />
        {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Continue"}</Button>
      </div>
    </form>
  );
}
