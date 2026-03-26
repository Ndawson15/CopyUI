import Link from "next/link";
import { Workspace } from "@/components/workspace/workspace";

export default function AppPage() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="text-sm font-semibold tracking-tight text-foreground hover:underline"
          >
            CopyUI
          </Link>
          <span className="text-muted-foreground" aria-hidden>
            /
          </span>
          <span className="text-sm text-muted-foreground">Workspace</span>
        </div>
      </header>
      <Workspace />
    </div>
  );
}
