import { Logo } from "@/components/ui/logo";

export function Footer() {
  return (
    <footer className="border-t border-white/[0.06] px-6 py-8 sm:px-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
        <div className="flex items-center gap-6">
          <Logo size="sm" showText={false} />
          <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-white/20">
            EARLY ACCESS · v0.1
          </span>
        </div>
        <p className="font-mono text-[10px] text-white/15">
          © {new Date().getFullYear()} CineCouch
        </p>
      </div>
    </footer>
  );
}
