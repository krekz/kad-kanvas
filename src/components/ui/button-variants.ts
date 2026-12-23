import { cva } from "class-variance-authority";

export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-lg font-sans text-sm font-medium whitespace-nowrap  outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:translate-y-px disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none aria-invalid:border-destructive aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90",
        destructive:
          "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90 focus-visible:ring-destructive/20",
        outline:
          "border border-border bg-card shadow-xs hover:bg-accent hover:text-accent-foreground",
        "outline-current":
          "border border-current bg-transparent text-inherit hover:bg-current/10 focus-visible:border-current focus-visible:ring-current focus-visible:ring-offset-0",
        secondary:
          "bg-secondary text-secondary-foreground shadow-xs hover:bg-accent",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        unlock:
          "border border-primary/25 bg-accent text-accent-foreground shadow-xs hover:bg-accent/80 focus-visible:ring-primary/30",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3 max-md:min-h-11",
        xs: "h-6 gap-1 px-2 text-xs has-[>svg]:px-1.5 max-md:min-h-11 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 px-3 has-[>svg]:px-2.5 max-md:min-h-11",
        lg: "h-10 px-6 has-[>svg]:px-4 max-md:min-h-11",
        icon: "size-9 max-md:relative max-md:after:absolute max-md:after:-inset-1 max-md:after:content-['']",
        "icon-xs":
          "size-6 max-md:relative max-md:after:absolute max-md:after:-inset-2.5 max-md:after:content-[''] [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-8 max-md:relative max-md:after:absolute max-md:after:-inset-1.5 max-md:after:content-['']",
        "icon-lg":
          "size-10 max-md:relative max-md:after:absolute max-md:after:-inset-0.5 max-md:after:content-['']",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);
