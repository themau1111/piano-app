export type LastLesson = { href: string; title: string };

const storageKey = "musicaula:last-lesson";

export function readLastLesson(): LastLesson | null {
  if (typeof window === "undefined") return null;
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? "null") as Partial<LastLesson> | null;
    // Only lesson pages of this site are valid destinations.
    if (typeof value?.title !== "string" || !value.href?.startsWith("/sections/")) return null;
    return { href: value.href, title: value.title };
  } catch {
    return null;
  }
}

export function writeLastLesson(lesson: LastLesson) {
  localStorage.setItem(storageKey, JSON.stringify(lesson));
}
