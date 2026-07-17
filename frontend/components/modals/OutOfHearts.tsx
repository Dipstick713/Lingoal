"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";

import { Mascot } from "@/components/Mascot";
import { HeartIcon } from "@/components/Icons";
import { useMe, useRefillHearts } from "@/lib/queries";
import { toast } from "@/lib/toast";

// Shown mid-lesson when the learner runs out of hearts. They can spend gems to
// refill and keep going, or quit back to the path.
export function OutOfHearts({ onRefill }: { onRefill: () => void }) {
  const router = useRouter();
  const { data: me } = useMe();
  const refill = useRefillHearts();
  const cost = 350;
  const canAfford = (me?.gems ?? 0) >= cost;

  const handleRefill = async () => {
    if (!canAfford) {
      toast.error("Not enough gems");
      return;
    }
    await refill.mutateAsync(true);
    toast.success("Hearts refilled!");
    onRefill();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-md rounded-3xl bg-surface p-8 text-center"
      >
        <div className="mx-auto mb-2 flex justify-center">
          <Mascot className="h-24 w-24" mood="sad" />
        </div>
        <div className="mb-2 flex items-center justify-center gap-2 text-cardinal">
          <HeartIcon className="h-8 w-8" />
          <h2 className="text-2xl font-black">You ran out of hearts!</h2>
        </div>
        <p className="mb-6 font-bold text-muted-c">
          Refill to keep learning, or come back once your hearts regenerate.
        </p>
        <div className="flex flex-col gap-3">
          <button
            onClick={handleRefill}
            disabled={refill.isPending}
            className="duo-btn duo-btn-green w-full disabled:opacity-60"
          >
            Refill for 💎 {cost}
          </button>
          <button
            onClick={() => router.push("/")}
            className="duo-btn duo-btn-ghost w-full"
          >
            No thanks, quit
          </button>
        </div>
      </motion.div>
    </div>
  );
}
