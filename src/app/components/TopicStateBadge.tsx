import { cn } from "@/lib/cn";
import { topicStateLabels, type TopicState } from "@/lib/learning-state";

const styles: Record<TopicState, string> = {
  not_started: "border-white/15 text-white/65",
  in_progress: "border-amber-200/40 bg-amber-200/10 text-amber-100",
  mastered: "border-emerald-300/40 bg-emerald-300/10 text-emerald-100",
};

export function StateBadge({ state, label }: { state: TopicState; label: string }) {
  return (
    <span className={cn("inline-flex rounded-full border px-2.5 py-1 text-xs font-medium", styles[state])}>
      {state === "mastered" && <span aria-hidden className="mr-1">✓</span>}
      {label}
    </span>
  );
}

export function TopicStateBadge({ state }: { state: TopicState }) {
  return <StateBadge state={state} label={topicStateLabels[state]} />;
}
