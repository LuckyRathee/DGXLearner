"use client";

import { useActionState } from "react";
import { Button, Field, FormMessage, Input } from "@/components/ui";
import { updateName } from "./actions";

export function NameForm({ initial }: { initial: string }) {
  const [state, action, pending] = useActionState(updateName, null);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <div className="min-w-[240px] flex-1">
        <Field label="Name" htmlFor="full_name">
          <Input id="full_name" name="full_name" defaultValue={initial} maxLength={80} placeholder="Your name" />
        </Field>
      </div>
      <Button type="submit" variant="secondary" size="sm" className="h-[42px]" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </Button>
      <div className="basis-full"><FormMessage state={state} /></div>
    </form>
  );
}
