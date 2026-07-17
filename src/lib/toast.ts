import toast from "react-hot-toast";

const base =
  "surface !rounded-[var(--radius-sm)] !bg-[var(--color-surface)] !text-[var(--color-fg)] !border-[var(--color-border)] !text-[12px] !shadow-lg";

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
