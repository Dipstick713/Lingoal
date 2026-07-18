"use client";

import { DailyGoal } from "@/components/DailyGoal";
import { Mascot } from "@/components/Mascot";
import { PathNode } from "@/components/PathNode";
import { WakingServerNote } from "@/components/WakingServerNote";
import { usePath } from "@/lib/queries";

// A gentle left/right zig-zag so the path winds like Duolingo's.
const OFFSETS = [0, 44, 70, 44, 0, -44, -70, -44];

export default function LearnPage() {
  const { data, isLoading, isError } = usePath();

  if (isLoading) return <PathSkeleton />;
  if (isError || !data)
    return (
      <p className="mt-20 text-center font-bold text-muted-c">
        Couldn’t load the course. Is the backend running?
      </p>
    );

  // The "current" skill is the first playable, unfinished one in the tree.
  let currentId: number | null = null;
  for (const u of data.units) {
    for (const s of u.skills) {
      if (currentId === null && (s.state === "available" || s.state === "started")) {
        currentId = s.id;
      }
    }
  }

  let nodeIndex = 0;
  return (
    <div className="flex gap-8">
      <div className="min-w-0 flex-1">
        {data.units.map((unit) => (
          <section key={unit.id} className="mb-4">
            <div
              className="mb-10 flex items-center justify-between rounded-2xl px-5 py-4 text-white shadow"
              style={{ background: unit.color }}
            >
              <div>
                <p className="text-xs font-black uppercase tracking-widest opacity-80">
                  {unit.title}
                </p>
                <h2 className="text-xl font-black">{unit.description}</h2>
              </div>
              <span className="text-3xl">{data.course.flag_emoji}</span>
            </div>

            <div className="flex flex-col items-center gap-8">
              {unit.skills.map((skill) => {
                const offset = OFFSETS[nodeIndex % OFFSETS.length];
                nodeIndex += 1;
                return (
                  <PathNode
                    key={skill.id}
                    skill={skill}
                    offset={offset}
                    isCurrent={skill.id === currentId}
                  />
                );
              })}
            </div>
          </section>
        ))}

        <div className="mt-8 flex flex-col items-center">
          <Mascot className="h-28 w-28" mood="cheer" />
          <p className="mt-2 text-center font-bold text-muted-c">
            More lessons coming soon!
          </p>
        </div>
      </div>

      {/* Right rail (desktop): daily goal + course info */}
      <aside className="hidden w-72 shrink-0 xl:block">
        <div className="sticky top-24 flex flex-col gap-4">
          <DailyGoal />
          <div className="card">
            <h3 className="mb-1 font-black">
              {data.course.flag_emoji} {data.course.title} course
            </h3>
            <p className="text-sm text-muted-c">
              {data.course.from_language} → {data.course.to_language}
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}

function PathSkeleton() {
  return (
    <div className="flex flex-col items-center gap-8">
      <div className="h-20 w-full max-w-lg animate-pulse rounded-2xl bg-surface-alt" />
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="h-22 w-22 animate-pulse rounded-full bg-surface-alt" />
      ))}
      <WakingServerNote />
    </div>
  );
}
