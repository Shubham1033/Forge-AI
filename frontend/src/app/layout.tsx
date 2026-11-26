import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "ForgeAI. — The Agent That Builds Agents",
  description: "Autonomous AI Agent Factory powered by Google Gemini API & strict evaluation critic loops.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-[var(--paper-2)] text-[var(--ink)] antialiased flex min-h-screen flex-col font-sans">
        {/* Sticky Editorial Navigation */}
        <header className="sticky top-0 z-50 w-full bg-[color-mix(in_srgb,white_85%,transparent)] backdrop-blur-md transition-all">
          <div className="wrap h-[72px] mt-2 sm:mt-4 grid grid-cols-[1fr_auto_1fr] items-center">
            {/* Left: Tiny 2x2 Logo + Brand */}
            <div className="flex items-center">
              <Link href="/" className="flex items-center gap-3 group text-decoration-none">
                {/* 2x2 Rounded Squares on Black Tile */}
                <div className="w-10 h-10 rounded-xl bg-[var(--ink)] p-1.5 flex items-center justify-center shadow-[2px_2px_0_var(--ink)] transition-transform group-hover:scale-105">
                  <div className="grid grid-cols-2 gap-1 w-full h-full">
                    <span className="rounded-sm bg-[var(--red)] block" />
                    <span className="rounded-sm bg-[var(--yellow)] block" />
                    <span className="rounded-sm bg-[var(--blue)] block" />
                    <span className="rounded-sm bg-[var(--white)] block" />
                  </div>
                </div>
                <span className="font-serif text-3xl font-normal text-[var(--ink)] tracking-tight">
                  ForgeAI<span className="text-[var(--red)]">.</span>
                </span>
              </Link>
            </div>

            {/* Centre: Pill Navigation Container */}
            <nav className="hidden lg:flex items-center gap-1 p-1 bg-[#F6F6F4] border-[1.5px] border-[#E4E4E0] rounded-full shadow-inner">
              <Link
                href="/"
                className="px-4 py-1.5 text-[13px] font-medium text-[var(--ink)] rounded-full hover:bg-white hover:shadow-sm transition-all"
              >
                Factory
              </Link>
              <Link
                href="/create"
                className="px-4 py-1.5 text-[13px] font-medium text-[var(--ink)] rounded-full hover:bg-white hover:shadow-sm transition-all"
              >
                Create Agent
              </Link>
              <Link
                href="/agents"
                className="px-4 py-1.5 text-[13px] font-medium text-[var(--ink)] rounded-full hover:bg-white hover:shadow-sm transition-all"
              >
                My Agents
              </Link>
              <Link
                href="/settings"
                className="px-4 py-1.5 text-[13px] font-medium text-[var(--ink)] rounded-full hover:bg-white hover:shadow-sm transition-all"
              >
                Settings
              </Link>
            </nav>

            {/* Right: Engine Status + Black Pill Action */}
            <div className="flex items-center justify-end gap-3">
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full border border-[var(--ink)] bg-white text-[11px] font-bold text-[var(--ink)] shadow-[2px_2px_0_var(--ink)]">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--green)] animate-pulse" />
                <span>Gemini 3.5 Active</span>
              </div>
              <Link
                href="/create"
                className="btn-rubik btn-rubik-black text-xs !py-2.5 !px-4 !rounded-full shadow-[3px_3px_0_var(--ink)]"
              >
                Build Agent →
              </Link>
            </div>
          </div>
        </header>

        {/* Main Content Wrap */}
        <main className="flex-1 w-full wrap py-6 md:py-10">
          {children}
        </main>

        {/* Editorial Footer */}
        <footer className="w-full border-t-2 border-[var(--ink)] bg-[var(--paper)] py-6 text-center text-xs text-[var(--ink-soft)] font-medium">
          <div className="wrap flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="font-serif text-lg font-bold text-[var(--ink)]">ForgeAI.</span>
              <span>— The Agent That Builds Agents</span>
            </div>
            <div>
              Built for OceanAI Jr. GenAI Engineer Assignment • Rubik Editorial System
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
