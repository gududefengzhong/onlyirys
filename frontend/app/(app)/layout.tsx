import type { ReactNode } from "react";
import { TopNav } from "../../components/top-nav";
import { SyncDaemon } from "../../components/sync-daemon";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-10">
      <TopNav />
      {children}
      <SyncDaemon />
    </div>
  );
}
