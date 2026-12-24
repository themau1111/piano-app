"use client";

import { useQuery } from "@tanstack/react-query";
import { getMyProgress } from "@/lib/api/api";
import { useAuth } from "@/lib/auth-store";
import { progressFromAccount, progressFromDevice } from "@/lib/learning-state";
import { readAllLocalStats } from "@/lib/progress-local";

/** Progress per exercise: from the account, or from this device for guests. */
export function useExerciseProgress() {
  const { mode, userId } = useAuth();
  return useQuery({
    queryKey: ["exerciseProgress", mode, userId],
    queryFn: async () =>
      mode === "auth" ? progressFromAccount(await getMyProgress()) : progressFromDevice(readAllLocalStats()),
  });
}
