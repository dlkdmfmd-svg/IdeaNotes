import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react"
import { Toaster as Sonner } from "sonner";

/*
 * Обёртка shadcn без next-themes: темы в приложении нет, поэтому тост
 * всегда светлый — чернильный фон и бумажный текст (DESIGN.md).
 */
const Toaster = ({
  ...props
}) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--foreground)",
          "--normal-text": "var(--background)",
          "--normal-border": "var(--foreground)",
          "--border-radius": "16px"
        }
      }
      toastOptions={{
        classNames: {
          toast: "border-2 border-ink shadow-[6px_6px_0_#141414]",
        },
      }}
      {...props}
    />
  );
}

export { Toaster }
