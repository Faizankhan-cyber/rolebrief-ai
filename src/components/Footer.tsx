import { Logo } from "@/components/Logo";

export function Footer() {
  return (
    <footer className="border-t border-zinc-800/80 bg-zinc-950">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5 text-xs text-zinc-500">
        <Logo size="sm" className="opacity-85" />

        <a
          href="https://github.com/Faizankhan-cyber/rolebrief-ai"
          target="_blank"
          rel="noopener noreferrer"
          className="text-zinc-400 transition-colors hover:text-zinc-200"
        >
          GitHub
        </a>
      </div>
    </footer>
  );
}
