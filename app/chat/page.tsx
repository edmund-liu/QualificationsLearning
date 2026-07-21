import Link from "next/link";
import ChatExperience from "@/components/ChatExperience";

export default function ChatPage() {
  return (
    <main className="flex h-dvh flex-col">
      <header className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
        <Link href="/" className="font-semibold tracking-tight">
          AI Employee
        </Link>
        <nav className="flex gap-4 text-sm text-slate-400">
          <Link href="/kiosk" className="hover:text-white">
            Kiosk mode
          </Link>
          <Link href="/admin" className="hover:text-white">
            Admin panel
          </Link>
        </nav>
      </header>
      <div className="min-h-0 flex-1">
        <ChatExperience />
      </div>
    </main>
  );
}
