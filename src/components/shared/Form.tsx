"use client";

import { Check, ChevronDown } from "lucide-react";
import { useId, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { cn } from "@/lib/format";
import { Tx } from "./Tx";

const control =
  "w-full border border-line-strong bg-paper px-3.5 text-[15px] text-ink placeholder:text-muted/80 focus:border-ink focus:outline-none disabled:opacity-60 aria-[invalid=true]:border-danger";

export function Field({
  label,
  hint,
  error,
  children,
  required,
  className,
  htmlFor,
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
  required?: boolean;
  className?: string;
  htmlFor?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-[13px] font-semibold text-ink">
        <Tx>{label}</Tx>
        {required && <span className="ml-0.5 text-danger" aria-hidden>*</span>}
      </label>
      {children}
      {error ? (
        <p className="text-[12px] font-medium text-danger" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="text-[12px] text-muted">{hint}</p>
      )}
    </div>
  );
}

export function TextInput({
  label,
  hint,
  error,
  required,
  className,
  size = "md",
  ...rest
}: { label: ReactNode; hint?: ReactNode; error?: string; size?: "md" | "lg" } & Omit<ComponentPropsWithoutRef<"input">, "size">) {
  const id = useId();
  return (
    <Field label={label} hint={hint} error={error} required={required} className={className} htmlFor={id}>
      <input
        id={id}
        required={required}
        aria-invalid={error ? true : undefined}
        className={cn(control, size === "md" ? "h-12" : "h-14 text-base")}
        {...rest}
      />
    </Field>
  );
}

export function TextArea({
  label,
  hint,
  error,
  required,
  className,
  rows = 4,
  ...rest
}: { label: ReactNode; hint?: ReactNode; error?: string } & ComponentPropsWithoutRef<"textarea">) {
  const id = useId();
  return (
    <Field label={label} hint={hint} error={error} required={required} className={className} htmlFor={id}>
      <textarea
        id={id}
        rows={rows}
        required={required}
        aria-invalid={error ? true : undefined}
        className={cn(control, "resize-y py-3 leading-relaxed")}
        {...rest}
      />
    </Field>
  );
}

export function SelectField({
  label,
  hint,
  error,
  required,
  className,
  options,
  placeholder,
  ...rest
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  options: { value: string; label: string; disabled?: boolean }[];
  placeholder?: string;
} & ComponentPropsWithoutRef<"select">) {
  const id = useId();
  return (
    <Field label={label} hint={hint} error={error} required={required} className={className} htmlFor={id}>
      <span className="relative block">
        <select
          id={id}
          required={required}
          aria-invalid={error ? true : undefined}
          className={cn(control, "h-12 appearance-none pr-10")}
          {...rest}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2" aria-hidden />
      </span>
    </Field>
  );
}

export function Checkbox({
  label,
  description,
  checked,
  onChange,
  className,
}: {
  label: ReactNode;
  description?: ReactNode;
  checked: boolean;
  onChange: (v: boolean) => void;
  className?: string;
}) {
  return (
    <label className={cn("flex cursor-pointer items-start gap-3", className)}>
      <span className="relative mt-0.5 inline-flex">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span
          className={cn(
            "inline-flex size-5 items-center justify-center border-[1.5px] border-ink transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-navy-deep",
            checked ? "bg-ink text-on-ink" : "bg-paper",
          )}
          aria-hidden
        >
          {checked && <Check className="size-3.5" strokeWidth={3} />}
        </span>
      </span>
      <span className="text-sm text-ink">
        <Tx>{label}</Tx>
        {description && <span className="mt-0.5 block text-[12px] text-muted"><Tx>{description}</Tx></span>}
      </span>
    </label>
  );
}

/** Large choice cards: good for low-literacy flows and outcome selection. */
export function ChoiceGroup<V extends string>({
  legend,
  value,
  onChange,
  options,
  columns = 2,
  className,
}: {
  legend: ReactNode;
  value: V | "";
  onChange: (v: V) => void;
  options: { value: V; label: ReactNode; description?: ReactNode; icon?: ReactNode }[];
  columns?: 2 | 3 | 4;
  className?: string;
}) {
  const name = useId();
  return (
    <fieldset className={className}>
      <legend className="mb-2 text-[13px] font-semibold text-ink">{legend}</legend>
      <div
        className={cn(
          "grid gap-2",
          columns === 2 && "sm:grid-cols-2",
          columns === 3 && "sm:grid-cols-3",
          columns === 4 && "grid-cols-2 sm:grid-cols-4",
        )}
      >
        {options.map((o) => {
          const active = value === o.value;
          return (
            <label
              key={o.value}
              className={cn(
                "flex cursor-pointer items-start gap-3 border p-3.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-navy-deep",
                active ? "border-ink bg-paper shadow-[inset_0_0_0_1px_var(--color-ink)]" : "border-line-strong bg-paper/60 hover:border-ink",
              )}
            >
              <input type="radio" name={name} value={o.value} checked={active} onChange={() => onChange(o.value)} className="sr-only" />
              {o.icon && <span className="mt-0.5 shrink-0">{o.icon}</span>}
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-ink"><Tx>{o.label}</Tx></span>
                {o.description && <span className="mt-0.5 block text-[12px] leading-snug text-muted">{o.description}</span>}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function FormSection({
  step,
  title,
  description,
  children,
  aside,
}: {
  step?: string;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <section className="grid gap-6 border-t border-line py-8 first:border-t-0 first:pt-0 lg:grid-cols-[220px_minmax(0,1fr)]">
      <div>
        {step && <div className="mb-1 text-[13px] font-semibold tabular-nums text-muted">{step}</div>}
        <h2 className="heading text-[20px]"><Tx>{title}</Tx></h2>
        {description && <p className="mt-2 text-[13px] leading-relaxed text-muted"><Tx>{description}</Tx></p>}
        {aside}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
