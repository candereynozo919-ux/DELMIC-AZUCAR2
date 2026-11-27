import type { ReactNode } from "react";

export const inputClass =
  "h-11 w-full rounded-md border border-line bg-surface px-3 text-base text-ink outline-none transition focus:border-cane disabled:bg-bg";

export function Mark({ className = "size-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="10" fill="currentColor" />
      <path
        d="M12 28V12h4.2c3.4 0 5.5 1.8 5.5 4.5 0 2-.9 3.4-2.6 4l4.1 7.5h-3.3l-3.6-6.6H15.4V28H12zm3.4-9h1.4c1.6 0 2.5-.8 2.5-2s-.9-2-2.5-2h-1.4V19z"
        fill="#ffffff"
      />
    </svg>
  );
}

export function Window({
  title,
  badge,
  children,
}: {
  title: string;
  badge?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-card border border-line bg-surface shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-gold-soft px-4 py-3 text-sm font-semibold text-ink">
        <span>{title}</span>
        {badge}
      </div>
      <div className="p-4 sm:p-6">{children}</div>
    </section>
  );
}

export function Section({
  tone,
  title,
  children,
}: {
  tone: "info" | "ok" | "danger";
  title: string;
  children: ReactNode;
}) {
  const toneClass =
    tone === "info"
      ? "border-info bg-info text-info-ink"
      : tone === "ok"
        ? "border-ok-soft bg-ok-soft text-ok"
        : "border-danger-soft bg-danger-soft text-danger";
  return (
    <section className={`mt-4 rounded-lg border p-4 ${toneClass}`}>
      <h3 className="mb-3 text-sm font-bold tracking-wide">{title}</h3>
      <div className="flex flex-col gap-3 text-ink">{children}</div>
    </section>
  );
}

export function Field({
  label,
  children,
  error,
}: {
  label: string;
  children: ReactNode;
  error?: string;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm font-semibold text-ink">
      <span className="text-xs tracking-wide text-muted">{label}</span>
      {children}
      {error ? <span className="text-sm font-semibold text-danger">{error}</span> : null}
    </label>
  );
}

export function Banner({
  tone,
  children,
}: {
  tone: "ok" | "danger" | "warn";
  children: ReactNode;
}) {
  const cls =
    tone === "ok"
      ? "border-ok bg-ok-soft text-ok"
      : tone === "danger"
        ? "border-danger bg-danger-soft text-danger"
        : "border-warn bg-warn-soft text-warn";
  return <div className={`mb-4 rounded-md border px-3 py-3 text-sm font-semibold ${cls}`}>{children}</div>;
}

export function Pill({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <span
      className={
        ok
          ? "inline-flex rounded-full bg-ok-soft px-2 py-1 text-xs font-bold text-ok"
          : "inline-flex rounded-full bg-warn-soft px-2 py-1 text-xs font-bold text-warn"
      }
    >
      {children}
    </span>
  );
}

export function Btn({
  kind = "primary",
  type = "button",
  children,
  onClick,
  disabled,
}: {
  kind?: "primary" | "ghost" | "danger";
  type?: "button" | "submit";
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
}) {
  const cls =
    kind === "primary"
      ? "bg-cane text-on-cane hover:opacity-90"
      : kind === "danger"
        ? "bg-danger text-on-cane hover:opacity-90"
        : "border border-line bg-surface text-danger hover:bg-danger-soft";
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex h-11 items-center justify-center rounded-md px-4 text-sm font-bold disabled:opacity-50 ${cls}`}
    >
      {children}
    </button>
  );
}

export function DataTable({ children }: { children: ReactNode }) {
  return (
    <div className="mt-5 overflow-x-auto rounded-card border border-line bg-surface">
      <table className="w-full min-w-[640px] border-collapse text-sm">{children}</table>
    </div>
  );
}

export function Th({ children }: { children: ReactNode }) {
  return <th className="bg-cane px-3 py-2 text-left text-xs font-bold text-white">{children}</th>;
}
export function Td({ children }: { children: ReactNode }) {
  return <td className="border-t border-line px-3 py-2 align-top">{children}</td>;
}
