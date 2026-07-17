// TanStack Query hooks — the single source of truth for server state.
"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { api } from "./api";
import type {
  Achievement,
  CheckResponse,
  CompleteResponse,
  Leaderboard,
  Lesson,
  PathData,
  User,
} from "./types";

export const keys = {
  me: ["me"] as const,
  path: ["path"] as const,
  lesson: (id: number) => ["lesson", id] as const,
  leaderboard: ["leaderboard"] as const,
  achievements: ["achievements"] as const,
};

export function useMe() {
  return useQuery({ queryKey: keys.me, queryFn: () => api.get<User>("/api/me") });
}

export function usePath() {
  return useQuery({ queryKey: keys.path, queryFn: () => api.get<PathData>("/api/path") });
}

export function useLesson(id: number) {
  return useQuery({
    queryKey: keys.lesson(id),
    queryFn: () => api.get<Lesson>(`/api/lessons/${id}`),
    enabled: Number.isFinite(id),
    retry: false,
  });
}

export function useLeaderboard() {
  return useQuery({
    queryKey: keys.leaderboard,
    queryFn: () => api.get<Leaderboard>("/api/leaderboard"),
  });
}

export function useAchievements() {
  return useQuery({
    queryKey: keys.achievements,
    queryFn: () => api.get<Achievement[]>("/api/achievements"),
  });
}

export function useCheckAnswer() {
  return useMutation({
    mutationFn: (vars: { exerciseId: number; answer: unknown }) =>
      api.post<CheckResponse>(`/api/exercises/${vars.exerciseId}/check`, {
        answer: vars.answer,
      }),
  });
}

export function useCompleteLesson() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { lessonId: number; correct: number; total: number }) =>
      api.post<CompleteResponse>(`/api/lessons/${vars.lessonId}/complete`, {
        correct_count: vars.correct,
        total_count: vars.total,
      }),
    onSuccess: () => {
      // Progress changed everywhere — refresh the shared server state.
      qc.invalidateQueries({ queryKey: keys.me });
      qc.invalidateQueries({ queryKey: keys.path });
      qc.invalidateQueries({ queryKey: keys.leaderboard });
      qc.invalidateQueries({ queryKey: keys.achievements });
    },
  });
}

export function useRefillHearts() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (useGems: boolean) =>
      api.post<{ hearts: number; gems: number }>(
        `/api/hearts/refill?use_gems=${useGems}`
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.me }),
  });
}

export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<Pick<User, "display_name" | "daily_goal_xp" | "avatar">>) =>
      api.patch<User>("/api/me", body),
    onSuccess: (user) => {
      qc.setQueryData(keys.me, user);
    },
  });
}

// Dev tool: simulate the current date to exercise streak logic.
export function useSetDate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (date: string | null) => api.post<User>("/api/dev/set-date", { date }),
    onSuccess: () => {
      qc.invalidateQueries();
    },
  });
}
