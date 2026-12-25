import { StateBadge } from "@/app/components/TopicStateBadge";
import type { VoiceLessonState } from "@/lib/voice/progress";

const badges = {
  not_started: { state: "not_started", label: "Sin empezar" },
  in_progress: { state: "in_progress", label: "En práctica" },
  completed: { state: "mastered", label: "Completada" },
} as const;

export function VoiceStateBadge({ state }: { state: VoiceLessonState }) {
  return <StateBadge {...badges[state]} />;
}
