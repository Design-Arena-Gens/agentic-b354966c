import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border border-transparent px-3 py-1 text-xs font-semibold uppercase tracking-wide transition-colors",
  {
    variants: {
      variant: {
        default: "bg-primary/90 text-primary-foreground shadow-soft-glow",
        secondary: "bg-secondary/20 text-secondary-foreground",
        outline: "border-border/60 bg-transparent text-foreground",
        success: "bg-success/30 text-success-foreground border-success/40",
        warning: "bg-warning/30 text-warning-foreground border-warning/40",
        danger: "bg-destructive/30 text-destructive-foreground border-destructive/40",
        glass: "bg-white/10 text-white",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}
