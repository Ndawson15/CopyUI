"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function Home() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="border-b border-border px-6 py-4">
        <span className="text-sm font-semibold tracking-tight">CopyUI</span>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-balance text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
            Copy UI that actually works
          </h1>
          <p className="mt-4 text-pretty text-lg text-muted-foreground">
            Paste a component or inspect a live website, preview it instantly,
            and copy usable code.
          </p>
          <div className="mt-10">
            <Link
              href="/app"
              className={cn(buttonVariants({ variant: "default", size: "lg" }))}
            >
              Open app
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
