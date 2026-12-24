import { Suspense, lazy, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import { Figures } from "../ui";
import { track } from "../../lib/analytics";

const ChatPanel = lazy(() => import("./ChatPanel"));

// Op de pagina met het aanmeldformulier zelf tonen we de knop niet.
const HIDE_ON = ["/aanmelden/"];

export function ChatLauncher() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const hidden = HIDE_ON.some((p) => pathname.startsWith(p));

  useEffect(() => {
    const h = () => {
      setLoaded(true);
      setOpen(true);
    };
    window.addEventListener("fp:open-chat", h);
    return () => window.removeEventListener("fp:open-chat", h);
  }, []);

  const toggle = () => {
    if (!open) track("chat_open");
    setLoaded(true);
    setOpen((o) => !o);
  };

  return (
    <>
      {!hidden && !open && (
        <button
          type="button"
          onClick={toggle}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label="Chat met de digitale assistent van FundamentPlus"
          className="fixed bottom-[92px] right-4 z-30 flex items-center gap-2 chat-gradient chat-glow rounded-full py-2 pl-2 pr-2 text-white transition duration-300 hover:-translate-y-0.5 sm:pr-5 lg:bottom-6 lg:right-6"
        >
          <span className="grid h-11 w-11 place-items-center rounded-full bg-white">
            <Figures className="h-auto w-6" />
          </span>
          <span className="hidden font-display text-[15px] font-bold sm:inline">Stel je vraag</span>
          <MessageCircle size={18} className="hidden text-white sm:block" aria-hidden="true" />
        </button>
      )}
      {loaded && (
        <Suspense fallback={null}>
          <ChatPanel open={open} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
