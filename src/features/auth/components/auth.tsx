import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthBootstrap } from "../hooks/use-auth";

type AuthBootstrapProps = {
  children: ReactNode;
};

const IS_OPENED_KEY = "is_opened";
const MOBILE_BREAKPOINT = "(max-width: 767px)";
const SPLASH_DURATION_MS = 4000;
const SPLASH_FADE_MS = 800;
const LOGIN_ERROR_REDIRECT_MS = 2500;

function returnToSalokaparkApp() {
  window.location.href = "https://salokapark.app/salokaparkapp";
}

export default function AuthBootstrap({ children }: AuthBootstrapProps) {
  const { status, errorMessage } = useAuthBootstrap();
  const [isMobile, setIsMobile] = useState(
    () => window.matchMedia(MOBILE_BREAKPOINT).matches,
  );
  const [showSplash, setShowSplash] = useState(
    () => sessionStorage.getItem(IS_OPENED_KEY) !== "true",
  );
  const [splashElapsed, setSplashElapsed] = useState(false);
  const fadeOut = showSplash && splashElapsed && status === "authenticated";
  const loginFailed = status === "error";
  const lockScroll = !loginFailed && (showSplash || status === "loading");

  useEffect(() => {
    const mediaQuery = window.matchMedia(MOBILE_BREAKPOINT);
    const handleChange = (event: MediaQueryListEvent) => setIsMobile(event.matches);

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  useEffect(() => {
    if (!showSplash || loginFailed) return;

    if (sessionStorage.getItem(IS_OPENED_KEY) !== "true") {
      sessionStorage.setItem(IS_OPENED_KEY, "false");
    }

    const splashTimer = setTimeout(
      () => setSplashElapsed(true),
      SPLASH_DURATION_MS,
    );

    return () => clearTimeout(splashTimer);
  }, [loginFailed, showSplash]);

  useEffect(() => {
    if (!fadeOut) return;

    const dismissTimer = setTimeout(() => {
      sessionStorage.setItem(IS_OPENED_KEY, "true");
      setShowSplash(false);
    }, SPLASH_FADE_MS);

    return () => clearTimeout(dismissTimer);
  }, [fadeOut]);

  useEffect(() => {
    if (!lockScroll) return;

    const html = document.documentElement;
    const body = document.body;
    const previousHtmlOverflow = html.style.overflow;
    const previousBodyOverflow = body.style.overflow;
    const previousHtmlHeight = html.style.height;
    const previousBodyHeight = body.style.height;
    const previousHtmlOverscroll = html.style.overscrollBehavior;
    const previousBodyOverscroll = body.style.overscrollBehavior;

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    html.style.height = "100%";
    body.style.height = "100%";
    html.style.overscrollBehavior = "none";
    body.style.overscrollBehavior = "none";

    return () => {
      html.style.overflow = previousHtmlOverflow;
      body.style.overflow = previousBodyOverflow;
      html.style.height = previousHtmlHeight;
      body.style.height = previousBodyHeight;
      html.style.overscrollBehavior = previousHtmlOverscroll;
      body.style.overscrollBehavior = previousBodyOverscroll;
    };
  }, [lockScroll]);

  useEffect(() => {
    if (!loginFailed) return;

    const redirectTimer = window.setTimeout(
      returnToSalokaparkApp,
      LOGIN_ERROR_REDIRECT_MS,
    );
    return () => window.clearTimeout(redirectTimer);
  }, [loginFailed]);

  if (loginFailed) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-primer-20/60 px-4 py-8 dark:bg-slate-950">
        <div className="w-full max-w-sm motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-300">
          <img
            src="/img/logo-saloka.png"
            alt="Saloka Park"
            className="mx-auto mb-6 h-auto w-32"
          />

          <section
            aria-labelledby="login-error-title"
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-8"
          >
            <div className="flex size-13 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
              <ShieldAlert aria-hidden="true" className="size-6" />
            </div>

            <div role="alert" className="mt-4">
              <h1 id="login-error-title" className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                Login gagal
              </h1>
              <p className="mt-2 break-words text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {errorMessage || "Silakan masuk kembali melalui Salokapark App."}
              </p>
            </div>

            <Button
              type="button"
              variant="primer"
              className="mt-6 h-auto min-h-11 w-full bg-primer-80 px-3 py-2.5 text-center leading-snug whitespace-normal shadow-none hover:bg-primer-100"
              onClick={returnToSalokaparkApp}
            >
              <ArrowLeft aria-hidden="true" className="size-4" />
              Kembali ke Salokapark App
            </Button>

            <p className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">
              Anda akan kembali secara otomatis.
            </p>
            <div aria-hidden="true" className="mt-3 h-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
              <span
                className="block h-full origin-left rounded-full bg-primer-60 motion-safe:animate-[toast-progress_linear_forwards]"
                style={{ animationDuration: `${LOGIN_ERROR_REDIRECT_MS}ms` }}
              />
            </div>
          </section>
        </div>
      </main>
    );
  }

  const videoSrc = isMobile ? "/img/logo-sro-potrait.webm" : "/img/logo-sro.webm";

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden">
      {status === "authenticated" && children}

      {showSplash && (
        <div
          aria-hidden="true"
          className={`
            fixed inset-0 z-[99999] overflow-hidden bg-black
            motion-safe:transition-opacity motion-safe:duration-[800ms] motion-safe:ease-in-out
            ${fadeOut ? "opacity-0" : "opacity-100"}
          `}
        >
          <video
            key={videoSrc}
            src={videoSrc}
            autoPlay
            muted
            playsInline
            preload="auto"
            onError={(event) => {
              console.error("SRO loading video error:", videoSrc, event.currentTarget.error);
            }}
            className="absolute inset-0 block size-full object-contain object-center md:object-cover"
          />
        </div>
      )}
    </div>
  );
}
