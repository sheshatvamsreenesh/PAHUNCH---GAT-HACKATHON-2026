"use client";

import Link from "next/link";
import { Check, Clock3, AlertCircle, HelpCircle, MinusCircle } from "lucide-react";
import { Button, ButtonLink } from "@/components/shared/Button";
import { Signal, StatusBadge } from "@/components/shared/Badge";
import { TrustScoreTile } from "@/components/shared/Misc";
import { useToast } from "@/components/shared/Toast";
import type { CentreResult } from "@/lib/api";
import { cn, formatDate, formatMoney, formatTime, relativePast } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { getAvailabilityMeta, verificationStatus } from "@/lib/status";
import { Tx } from "@/components/shared/Tx";

function closesAt(hours: string) {
  const end = hours.split("–")[1]?.trim();
  return end ? `Open till ${end}` : hours;
}

/** One centre in search results. Availability is shown as the centre or team last reported it, never assumed. */
export function CentreCard({
  c,
  testCode,
  selected,
  onSelect,
  bookHref,
  hiddenReason,
}: {
  c: CentreResult;
  testCode?: string;
  selected?: boolean;
  onSelect?: () => void;
  bookHref?: string;
  hiddenReason?: string;
}) {
  const toast = useToast();
  const { t } = useT();
  const o = c.offering;
  const price = o ? ` · ${formatMoney(o.price)}` : "";
  const muted = Boolean(hiddenReason);
  const availMeta = o ? getAvailabilityMeta(o.availability) : testCode ? getAvailabilityMeta(null) : undefined;

  let signal = null;
  if (o?.availability === "confirmed") {
    signal = (
      <Signal tone="teal" icon={<Check className="size-4" strokeWidth={2.5} />}>
        {t(availMeta!.labelKey)} · {o.updatedBy === "verification-team" ? "checked by our team" : "centre updated"} {formatTime(o.updatedAt)}
      </Signal>
    );
  } else if (o?.availability === "awaiting") {
    signal = (
      <Signal tone="amber" icon={<Clock3 className="size-4" />}>
        {t(availMeta!.labelKey)} · last updated {relativePast(o.updatedAt)}
      </Signal>
    );
  } else if (o?.availability === "unavailable") {
    signal = (
      <Signal tone="danger" icon={<AlertCircle className="size-4" />}>
        {t(availMeta!.labelKey)} · reported {relativePast(o.updatedAt)}
      </Signal>
    );
  } else if (o?.availability === "outdated") {
    signal = (
      <Signal tone="neutral" icon={<HelpCircle className="size-4" />}>
        {t(availMeta!.labelKey)} · last update {relativePast(o.updatedAt)}
      </Signal>
    );
  } else if (testCode) {
    signal = (
      <Signal tone="neutral" icon={<MinusCircle className="size-4" />}>
        {t(availMeta!.labelKey)}
      </Signal>
    );
  } else {
    const availableCount = c.offerings.filter((x) => x.availability === "confirmed").length;
    if (availableCount > 0) {
      signal = (
        <Signal tone="teal" icon={<Check className="size-4" strokeWidth={2.5} />}>
          {availableCount} of {c.offerings.length} tests {t("avail.confirmed").toLowerCase()}
        </Signal>
      );
    } else if (c.offerings.length > 0) {
      signal = (
        <Signal tone="amber" icon={<Clock3 className="size-4" />}>
          {c.offerings.length} tests listed · {t("avail.awaiting")}
        </Signal>
      );
    } else {
      signal = (
        <Signal tone="neutral" icon={<MinusCircle className="size-4" />}>
          {t("avail.notListed")}
        </Signal>
      );
    }
  }

  return (
    <article
      id={`centre-${c.id}`}
      onClick={onSelect}
      className={cn(
        "grid cursor-pointer gap-4 p-4 transition-colors sm:grid-cols-[102px_minmax(0,1fr)_auto] sm:gap-5 sm:p-5",
        muted ? "border border-dashed border-line-strong bg-transparent" : "border bg-paper",
        !muted && (selected ? "border-ink shadow-[inset_0_0_0_0.5px_var(--color-ink)]" : "border-line hover:border-line-strong"),
      )}
    >
      <div className={cn("flex gap-4 sm:block", muted && "opacity-80")}>
        <TrustScoreTile score={c.trustScore} />
        <div className="min-w-0 sm:hidden">
          <h3 className="heading text-[21px]">
            <Link href={`/patient/centres/${c.id}`} onClick={(e) => e.stopPropagation()} className="hover:underline hover:underline-offset-4">
              {c.name}
            </Link>
          </h3>
          <div className="mt-1 text-[13px] text-ink-2">
            {c.distanceKm} km · {c.ownership === "government" ? "Government" : "Private"}
            {price}
          </div>
        </div>
      </div>
      <div className="min-w-0">
        <div className="hidden flex-wrap items-center gap-2 sm:flex">
          <h3 className={cn("heading text-[22px]", muted && "text-ink-2")}>
            <Link href={`/patient/centres/${c.id}`} onClick={(e) => e.stopPropagation()} className="hover:underline hover:underline-offset-4">
              {c.name}
            </Link>
          </h3>
          <StatusBadge meta={verificationStatus[c.verificationStatus]} />
        </div>
        <div className="mt-1 hidden text-[13px] text-ink-2 sm:block">
          {c.distanceKm} km · {c.ownership === "government" ? "Government" : "Private"}
          {price}
          {!muted && ` · ${closesAt(c.hours)}`}
        </div>
        {muted && <p className="mt-2 text-[13px] font-semibold leading-snug text-danger">{hiddenReason}</p>}
        <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5">
          {signal}
          {!muted && (
            <span className="text-[13px] text-muted">{c.lastVisit ? `Team visit ${formatDate(c.lastVisit)}` : "Not visited by our team yet"}</span>
          )}
        </div>
      </div>
      <div className="flex flex-row flex-wrap items-start gap-2 sm:w-[150px] sm:flex-col sm:items-stretch" onClick={(e) => e.stopPropagation()}>
        {muted ? (
          <span className="text-[12px] leading-snug text-muted sm:pt-6">Hidden from “Available today”</span>
        ) : o?.availability === "confirmed" ? (
          <>
            {bookHref && (
              <ButtonLink href={bookHref} arrow size="md" className="sm:w-full">
                <Tx>Request booking</Tx>
              </ButtonLink>
            )}
            <a
              href={`tel:${c.phone.replace(/\s/g, "")}`}
              className="inline-flex h-11 items-center justify-center border border-ink px-4 text-sm font-semibold hover:bg-ink hover:text-on-ink sm:w-full"
            >
              <Tx>Call centre</Tx>
            </a>
          </>
        ) : !testCode ? (
          <ButtonLink href={`/patient/centres/${c.id}`} variant="secondary" arrow size="md" className="sm:w-full">
            View tests
          </ButtonLink>
        ) : !o ? (
          <ButtonLink href={`/patient/centres/${c.id}`} variant="secondary" size="md" className="sm:w-full">
            View centre
          </ButtonLink>
        ) : (
          <Button
            variant="secondary"
            className="sm:w-full"
            onClick={() =>
              toast.show({
                title: `Asked ${c.name} to confirm`,
                body: "You will get an SMS when they reply. Until then, call before you travel.",
                demo: true,
              })
            }
          >
            Ask to confirm
          </Button>
        )}
      </div>
    </article>
  );
}
