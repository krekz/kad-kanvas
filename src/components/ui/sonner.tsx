import {
  CircleCheckIcon,
  InfoIcon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import type { CSSVarsStyle } from "@/lib/css-vars";
import { Bone } from "@/components/ui/bone";

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme } = useTheme();
  const sonnerTheme = theme === "light" || theme === "dark" ? theme : "system";
  const styles: CSSVarsStyle = {
    "--border-radius": "12px",
    "--normal-bg": "var(--popover)",
    "--normal-border": "var(--border)",
    "--normal-text": "var(--popover-foreground)",
  };

  return (
    <Sonner
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Bone className="size-4 rounded-full" />,
      }}
      style={styles}
      theme={sonnerTheme}
      {...props}
    />
  );
};

export { Toaster };
