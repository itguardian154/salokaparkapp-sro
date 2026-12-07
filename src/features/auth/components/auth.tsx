import { useEffect, useState, type ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import Swal from "sweetalert2";
import { useAuthBootstrap } from "../hooks/use-auth";

type AuthBootstrapProps = {
  children: ReactNode;
};

const LOGIN_LOADING_KEY = "sro_login_loading_shown";
const MOBILE_BREAKPOINT = "(max-width: 767px)";
const SPLASH_DURATION_MS = 4000;
const SPLASH_FADE_MS = 800;

export default function AuthBootstrap({ children }: AuthBootstrapProps) {
  const { status, errorMessage } = useAuthBootstrap();
  const [isMobile, setIsMobile] = useState(
    () => window.matchMedia(MOBILE_BREAKPOINT).matches,
  );
  const [showSplash, setShowSplash] = useState(
    () => !sessionStorage.getItem(LOGIN_LOADING_KEY),
  );
  const [fadeOut, setFadeOut] = useState(false);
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

    sessionStorage.setItem(LOGIN_LOADING_KEY, "true");
    const fadeTimer = setTimeout(() => setFadeOut(true), SPLASH_DURATION_MS);
    const dismissTimer = setTimeout(
      () => setShowSplash(false),
      SPLASH_DURATION_MS + SPLASH_FADE_MS,
    );

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(dismissTimer);
    };
  }, [loginFailed, showSplash]);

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

    Swal.fire({
      icon: "error",
      title: "Login gagal",
      text: errorMessage,
      allowOutsideClick: false,
      allowEscapeKey: false,
      confirmButtonText: "Kembali",
      timer: 2500,
      timerProgressBar: true,
    }).then(() => {
      window.location.href = "https://salokapark.app/salokaparkapp";
    });
  }, [loginFailed, errorMessage]);

  if (loginFailed) return null;

  const videoSrc = isMobile ? "/img/logo-sro-potrait.webm" : "/img/logo-sro.webm";

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden">
      {status === "authenticated" && children}

      {status === "loading" && (
        <div
          role="status"
          className="flex min-h-[100dvh] items-center justify-center gap-2 text-sm text-muted-foreground"
        >
          <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />
          Menghubungkan ke SRO…
        </div>
      )}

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
