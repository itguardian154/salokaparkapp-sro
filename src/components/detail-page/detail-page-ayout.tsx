import type { ComponentType, ReactNode } from "react";
import PageHeader from "./page-header";

type DetailPageLayoutProps = {
  icon?: ComponentType<{ size?: number }>;
  title: ReactNode;
  subtitle?: ReactNode;
  onClose: () => void;
  children?: ReactNode;
  footer?: ReactNode;
  headerNavigation?: ReactNode;
};

export default function DetailPageLayout({
  icon,
  title,
  subtitle,
  onClose,
  children,
  footer,
  headerNavigation,
}: DetailPageLayoutProps) {
  return (
    <main className="fixed inset-0 z-100 flex flex-col bg-slate-50 dark:bg-slate-900">
      <PageHeader
        icon={icon}
        title={title}
        subtitle={subtitle}
        onClose={onClose}
        navigation={headerNavigation}
      />

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-full space-y-6 p-4 pb-28">
          {children}
        </div>
      </div>

      {footer}
    </main>
  );
}
