import toast from "react-hot-toast";

const base =
  "!rounded-[14px] !border !border-[var(--color-border)] !bg-[var(--color-surface)]/95 !text-[var(--color-fg)] !text-[12px] !shadow-[0_12px_40px_rgba(0,0,0,0.45)] !backdrop-blur-md";

export const notify = {
  success: (msg: string, id?: string) =>
    toast.success(msg, {
      id: id ?? msg,
      className: base,
      duration: 2200,
      iconTheme: { primary: "var(--color-success)", secondary: "var(--color-bg)" },
    }),
  error: (msg: string, id?: string) =>
    toast.error(msg, {
      id: id ?? msg,
      className: base,
      duration: 3600,
      iconTheme: { primary: "var(--color-danger)", secondary: "var(--color-bg)" },
    }),
  info: (msg: string, id?: string) =>
    toast(msg, { id: id ?? msg, className: base, duration: 2200 }),
};
