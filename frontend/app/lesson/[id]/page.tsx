"use client";

import { use } from "react";
import Link from "next/link";

import { LessonPlayer } from "@/components/LessonPlayer";
import { Mascot } from "@/components/Mascot";
import { WakingServerNote } from "@/components/WakingServerNote";
import { useLesson, useMe } from "@/lib/queries";

// In Next.js 16 route `params` is a Promise — unwrapped here with React.use().
export default function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const lessonId = Number(id);

  const { data: me } = useMe();
  const { data: lesson, isLoading, isError, error } = useLesson(lessonId);

  if (isLoading || !me)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-2 bg-surface">
        <div className="h-16 w-16 animate-spin rounded-full border-4 border-swan border-t-feather" />
        <WakingServerNote />
      </div>
    );

  if (isError || !lesson)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-surface p-6 text-center">
        <Mascot className="h-24 w-24" mood="sad" />
        <h1 className="text-2xl font-black">
          {String((error as Error)?.message ?? "").includes("locked")
            ? "This lesson is locked"
            : "Lesson not found"}
        </h1>
        <p className="font-bold text-muted-c">Finish earlier skills to unlock it.</p>
        <Link href="/" className="duo-btn duo-btn-green">
          Back to path
        </Link>
      </div>
    );

  return <LessonPlayer lesson={lesson} initialHearts={me.hearts} />;
}
