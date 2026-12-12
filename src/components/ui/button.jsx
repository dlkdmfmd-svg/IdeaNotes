import * as React from "react"
import { cva } from "class-variance-authority";
import { cn } from "cn"
import { Slot } from "radix-ui"

const shared =
  "inline-flex shrink-0 select-none items-center justify-center gap-2 rounded-[16px] border-2 border-ink text-sm font-semibold whitespace-nowrap outline-none transition-transform focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

const press =
  "shadow-[4px_4px_0_#141414] hover:translate-x-[1px] hover:translate-y-[1px] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none";

const buttonVariants = cva(shared, {
  variants: {
    variant: {
      default: `bg-primary text-primary-foreground ${press}`,
      secondary: `bg-secondary text-secondary-foreground ${press}`,
      destructive: `bg-destructive text-destructive-foreground ${press}`,
      outline: `bg-card text-ink ${press}`,
      ghost: "border-transparent bg-transparent text-ink hover:bg-accent",
      link: "border-transparent bg-transparent text-ink underline-offset-4 hover:underline",
    },
    size: {
      default: "h-11 px-5",
      sm: "h-9 px-3 text-[13px]",
      lg: "h-12 px-6",
      icon: "size-11",
    },
  },
  defaultVariants: {
    variant: "default",
    size: "default",
  },
})

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
