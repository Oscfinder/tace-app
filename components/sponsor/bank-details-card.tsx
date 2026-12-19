"use client";

import { useState } from "react";
import { Check, Copy, Landmark } from "lucide-react";
import type { BankAccounts, BankDetails } from "@/lib/site-settings";

// Bank-transfer giving only (no card or Paystack flow yet). The details are
// read from Admin > Settings by the page and passed in.
export function BankDetailsCard({
  details,
  eyebrow = "Give again",
  heading = "Bank transfer details",
}: {
  details: BankDetails;
  eyebrow?: string;
  heading?: string;
}) {
  const number = details.accountNumber;
  const bank = details.bank;
  const accountName = details.accountName;
  const [copied, setCopied] = useState(false);

  async function copy() {
    if (!number) return;
    try {
      await navigator.clipboard.writeText(number);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the number is still on screen to copy by hand */
    }
  }

  return (
    <div className="relative overflow-hidden rounded-[18px] bg-gradient-to-br from-[#087dbd] to-[#05a9e6] p-5 text-white shadow-[0_12px_25px_#068dd51c]">
      <span
        className="pointer-events-none absolute -top-4 right-4 text-[100px] leading-none text-white/10"
        aria-hidden
      >
        ✦
      </span>
      <div className="relative flex items-center gap-2.5">
        <span className="flex size-10 items-center justify-center rounded-xl bg-white/20">
          <Landmark className="size-5" />
        </span>
        <div>
          <p className="text-[11px] font-bold tracking-[1.3px] text-[#bdeaff] uppercase">
            {eyebrow}
          </p>
          <h2 className="m-head text-lg font-extrabold">{heading}</h2>
        </div>
      </div>

      {number ? (
        <dl className="relative mt-4 grid gap-2.5 text-sm">
          {bank ? (
            <div>
              <dt className="text-xs text-[#d9f3ff]">Bank</dt>
              <dd className="font-semibold">{bank}</dd>
            </div>
          ) : null}
          <div>
            <dt className="text-xs text-[#d9f3ff]">Account name</dt>
            <dd className="font-semibold">{accountName}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#d9f3ff]">Account number</dt>
            <dd className="flex items-center gap-3">
              <span className="m-head text-2xl font-extrabold tracking-wider">
                {number}
              </span>
              <button
                type="button"
                onClick={copy}
                className="flex min-h-11 items-center gap-1.5 rounded-lg bg-white/20 px-3 text-sm font-bold hover:bg-white/30"
              >
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </dd>
          </div>
          {details.swiftCode ? (
            <div>
              <dt className="text-xs text-[#d9f3ff]">SWIFT code</dt>
              <dd className="m-head font-extrabold tracking-wider">{details.swiftCode}</dd>
            </div>
          ) : null}
        </dl>
      ) : (
        <p className="relative mt-4 text-sm text-[#eaf8ff]">
          Bank details will be shown here soon. Please contact the TACE team and
          they will share them with you.
        </p>
      )}

      <p className="relative mt-4 text-xs leading-relaxed text-[#d9f3ff]">
        After you transfer, an admin records your gift and sends a receipt. It
        can take a little while to appear on this page.
      </p>
    </div>
  );
}

/**
 * The Naira account, and the USD account beside it when one has been entered in
 * Admin > Settings. With no USD account number the second card is not rendered.
 */
export function BankAccountCards({ accounts }: { accounts: BankAccounts }) {
  return (
    <div className="grid gap-6">
      <BankDetailsCard details={accounts.ngn} />
      {accounts.usd ? (
        <BankDetailsCard
          details={accounts.usd}
          eyebrow="International"
          heading="Giving from outside Nigeria (USD)"
        />
      ) : null}
    </div>
  );
}
