import { useEffect, useState, type ComponentPropsWithRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { FaPlus } from "react-icons/fa6";

type MobileFloatingActionButtonProps = ComponentPropsWithRef<"button"> & {
  ariaLabel: string;
  icon?: ReactNode;
  colorClassName?: string;
  bottomOffset?: string;
};

export default function MobileFloatingActionButton({
  ariaLabel,
  icon = <FaPlus className="text-xl" />,
  colorClassName = "bg-emerald-600 hover:bg-emerald-700",
  bottomOffset = "1.5rem",
  className,
  style,
  children,
  ...buttonProps
}: MobileFloatingActionButtonProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return createPortal(
    <button
      {...buttonProps}
      type="button"
      aria-label={ariaLabel}
      className={`fixed bottom-6 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full text-white shadow-lg transition-all active:scale-95 disabled:opacity-50 md:hidden ${colorClassName} ${className ?? ""}`}
      style={{ ...style, position: "fixed", bottom: bottomOffset, right: "1.25rem" }}
    >
      {children ?? icon}
    </button>,
    document.body,
  );
}
