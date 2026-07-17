import { BottomNav, Sidebar } from "@/components/Nav";
import { TopBar } from "@/components/TopBar";

// Shell shared by every page except the full-screen lesson player: a left rail
// on desktop, a sticky stat top bar, and a bottom tab bar on mobile.
export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 pt-6 lg:pb-10">
          {children}
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
