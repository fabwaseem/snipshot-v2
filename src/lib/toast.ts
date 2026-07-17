import toast from "react-hot-toast";

const base =
  "glass-strong !rounded-[10px] !text-[var(--color-fg)] !border-[var(--color-border)] text-sm";

export const notify = {
  success: (message: string) =>
    toast.success(message, { className: base, duration: 2400 }),
  error: (message: string) =>
    toast.error(message, { className: base, duration: 3600 }),
  info: (message: string) => toast(message, { className: base, duration: 2400 }),
};
