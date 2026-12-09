import type { ComponentType, ReactNode } from "react";
import { createPortal } from "react-dom";
import PageHeader from "./page-header";

type DetailPageLayoutProps = {
  icon?: ComponentType<{ size?: number }>;
  title: ReactNode;
  subtitle?: ReactNode;
  onClose: () => void;
  children?: ReactNode;
  footer?: ReactNode;
  headerNavigation?: ReactNode;
  scrollContent?: boolean;
};

export default function DetailPageLayout({
  icon,
  title,
  subtitle,
  onClose,
  children,
  footer,
  headerNavigation,
  scrollContent = true,
}: DetailPageLayoutProps) {
  return createPortal(
    <main className="fixed inset-x-0 top-0 z-[100] flex h-dvh flex-col bg-slate-50 dark:bg-slate-900">
      <PageHeader
        icon={icon}
        title={title}
        subtitle={subtitle}
        onClose={onClose}
        navigation={headerNavigation}
      />

      <div className={`min-h-0 flex-1 ${scrollContent ? "overflow-y-auto" : "overflow-clip"}`}>
        <div className={scrollContent
          ? "mx-auto max-w-full space-y-6 p-4 pb-28"
          : "mx-auto h-full max-w-full p-4 pb-16 md:pb-4 max-md:[@media(max-height:36rem)]:px-2 max-md:[@media(max-height:36rem)]:pt-2 max-md:[@media(max-height:36rem)]:pb-3 md:[@media(max-height:30rem)]:py-2"
        }>
          {children}
        </div>
      </div>

      {footer}
    </main>,
    document.body,
  );
}
