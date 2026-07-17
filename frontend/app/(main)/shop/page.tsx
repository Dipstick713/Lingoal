"use client";

import { GemIcon, HeartIcon } from "@/components/Icons";
import { useMe, useRefillHearts } from "@/lib/queries";
import { toast } from "@/lib/toast";

export default function ShopPage() {
  const { data: me } = useMe();
  const refill = useRefillHearts();
  const full = me ? me.hearts >= me.max_hearts : false;
  const cost = 350;

  const buyRefill = async () => {
    if (full) return toast.info("Your hearts are already full!");
    if ((me?.gems ?? 0) < cost) return toast.error("Not enough gems");
    await refill.mutateAsync(true);
    toast.success("Hearts refilled!");
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-black">Shop</h1>
        <div className="flex items-center gap-1 font-black text-macaw">
          <GemIcon className="h-6 w-6" /> {me?.gems ?? 0}
        </div>
      </div>

      {/* Hearts */}
      <section className="mb-8">
        <h2 className="mb-3 text-sm font-black uppercase tracking-wide text-muted-c">Hearts</h2>
        <div className="flex items-center gap-4 rounded-2xl border-2 border-themed p-4">
          <HeartIcon className="h-12 w-12 text-cardinal" />
          <div className="flex-1">
            <h3 className="font-black">Refill hearts</h3>
            <p className="text-sm font-bold text-muted-c">
              {full ? "Your hearts are full." : `You have ${me?.hearts ?? 0} of ${me?.max_hearts ?? 5} hearts.`}
            </p>
          </div>
          <button
            onClick={buyRefill}
            disabled={full || refill.isPending}
            className="duo-btn duo-btn-green whitespace-nowrap disabled:opacity-50"
          >
            {full ? "Full" : `💎 ${cost}`}
          </button>
        </div>
      </section>

      {/* Mocked in-app purchases */}
      <section className="mb-8">
        <h2 className="mb-3 text-sm font-black uppercase tracking-wide text-muted-c">Power-ups</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <PlaceholderCard emoji="♾️" title="Unlimited Hearts" subtitle="Never run out — coming soon" />
          <PlaceholderCard emoji="⚡" title="Double or Nothing" subtitle="Wager gems on your streak — coming soon" />
        </div>
      </section>

      {/* Super subscription (mocked) */}
      <section>
        <h2 className="mb-3 text-sm font-black uppercase tracking-wide text-muted-c">Super Lingoal</h2>
        <div className="rounded-2xl border-2 border-beetle bg-beetle/10 p-6 text-center">
          <div className="text-4xl">💜</div>
          <h3 className="mt-2 text-xl font-black text-beetle">Super Lingoal</h3>
          <p className="mb-4 font-bold text-muted-c">
            Unlimited hearts, no ads, and monthly streak repair.
          </p>
          <button
            onClick={() => toast.info("Super is coming soon!")}
            className="duo-btn w-full"
            style={{ background: "var(--color-beetle)", ["--btn-shadow" as string]: "var(--color-humpback)" }}
          >
            Coming soon
          </button>
        </div>
      </section>
    </div>
  );
}

function PlaceholderCard({ emoji, title, subtitle }: { emoji: string; title: string; subtitle: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border-2 border-dashed border-themed p-4 opacity-80">
      <span className="text-3xl">{emoji}</span>
      <div>
        <h3 className="font-black">{title}</h3>
        <p className="text-sm font-bold text-muted-c">{subtitle}</p>
      </div>
    </div>
  );
}
