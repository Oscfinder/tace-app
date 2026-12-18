import { VETTING_LABELS } from "@/lib/mentoring/constants";

const VETTING_STYLE = {
  pending: "bg-[#fff5d9] text-[#7a5300]",
  cleared: "bg-[#ddf8ef] text-[#067050]",
  rejected: "bg-[#ffecef] text-[#b72b39]",
} as const;

export function VettingBadge({
  status,
}: {
  status: keyof typeof VETTING_LABELS;
}) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${VETTING_STYLE[status]}`}
    >
      {VETTING_LABELS[status]}
    </span>
  );
}

const MATCH_STYLE: Record<string, string> = {
  pending_consent: "bg-[#fff5d9] text-[#7a5300]",
  active: "bg-[#ddf8ef] text-[#067050]",
  paused: "bg-[#eee8ff] text-[#5b3fd0]",
  completed: "bg-[#e4f5ff] text-[#0a6c9c]",
  terminated: "bg-[#ffecef] text-[#b72b39]",
};
const MATCH_LABEL: Record<string, string> = {
  pending_consent: "Awaiting consent",
  active: "Active",
  paused: "Paused",
  completed: "Completed",
  terminated: "Ended",
};

export function MatchStatusBadge({ status }: { status: string | null }) {
  const key = status ?? "pending_consent";
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${MATCH_STYLE[key] ?? ""}`}
    >
      {MATCH_LABEL[key] ?? key}
    </span>
  );
}
