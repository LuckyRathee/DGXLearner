"use client";

import { Field, Input, Select, cx } from "@/components/ui";
import { PROFESSIONS, STUDY_YEARS, type DetailsErrors, type ProfileDetails } from "@/lib/profile-details";

/** Profession picker plus the follow-up questions for it: where you study, or where you work. */
export function DetailsFields({
  value,
  onChange,
  errors = {},
  idPrefix = "d",
}: {
  value: ProfileDetails;
  onChange: (next: ProfileDetails) => void;
  errors?: DetailsErrors;
  idPrefix?: string;
}) {
  const set = <K extends keyof ProfileDetails>(key: K, v: ProfileDetails[K]) => onChange({ ...value, [key]: v });
  const id = (k: string) => `${idPrefix}-${k}`;
  const p = value.profession;

  return (
    <div className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-small font-medium">What do you do?</legend>
        <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
          {PROFESSIONS.map((o) => (
            <label
              key={o.value}
              className={cx(
                "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[6px] border px-3 py-2.5 text-[14px] transition-colors",
                p === o.value ? "border-accent bg-accent-soft font-medium" : "border-line-strong bg-surface hover:border-ink/40",
              )}
            >
              <input
                type="radio"
                name={id("profession")}
                value={o.value}
                checked={p === o.value}
                onChange={() => set("profession", o.value)}
                className="size-4 accent-[#d9480f]"
              />
              {o.label}
            </label>
          ))}
        </div>
        {errors.profession ? <p className="text-small text-danger">{errors.profession}</p> : null}
      </fieldset>

      {p === "student" ? (
        <>
          <Field label="College or school" htmlFor={id("institution")} error={errors.institution}>
            <Input id={id("institution")} value={value.institution} maxLength={120} placeholder="e.g. Delhi University" autoComplete="organization" onChange={(e) => set("institution", e.target.value)} />
          </Field>
          <div className="grid gap-5 min-[420px]:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] min-[420px]:gap-3">
            <Field label="What you're studying" htmlFor={id("study_program")} error={errors.study_program}>
              <Input id={id("study_program")} value={value.study_program} maxLength={120} placeholder="e.g. B.Tech CSE" onChange={(e) => set("study_program", e.target.value)} />
            </Field>
            <Field label="Year" htmlFor={id("study_year")} error={errors.study_year}>
              <Select id={id("study_year")} value={value.study_year} onChange={(e) => set("study_year", e.target.value)}>
                <option value="">Choose</option>
                {STUDY_YEARS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </Select>
            </Field>
          </div>
        </>
      ) : null}

      {p === "working" || p === "self_employed" ? (
        <div className="grid gap-5 min-[420px]:grid-cols-2 min-[420px]:gap-3">
          <Field label="Role" htmlFor={id("job_title")} error={errors.job_title}>
            <Input id={id("job_title")} value={value.job_title} maxLength={120} placeholder={p === "working" ? "e.g. Data analyst" : "e.g. Founder"} autoComplete="organization-title" onChange={(e) => set("job_title", e.target.value)} />
          </Field>
          <Field label={p === "working" ? "Company" : "Business"} hint={p === "self_employed" ? "optional" : undefined} htmlFor={id("organization")} error={errors.organization}>
            <Input id={id("organization")} value={value.organization} maxLength={120} placeholder={p === "working" ? "e.g. Infosys" : "Business name"} autoComplete="organization" onChange={(e) => set("organization", e.target.value)} />
          </Field>
        </div>
      ) : null}

      {p ? (
        <Field label="City" hint="optional" htmlFor={id("city")} error={errors.city}>
          <Input id={id("city")} value={value.city} maxLength={80} placeholder="e.g. Jaipur" autoComplete="address-level2" onChange={(e) => set("city", e.target.value)} />
        </Field>
      ) : null}
    </div>
  );
}
