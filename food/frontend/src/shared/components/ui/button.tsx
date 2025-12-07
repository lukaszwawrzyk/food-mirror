import * as React from "react"
import { Slot } from "@radix-ui/react-slot"

import { cn } from "../../utils/cn.utils"
import { buttonVariants, type ButtonVariantProps } from "./button-variants"

function Button({
  className,
  variant,
  size,
  asChild = false,
  type,
  ...props
}: React.ComponentProps<"button"> &
  ButtonVariantProps & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"
  const compProps = asChild
    ? {
        ...(type ? { type } : {}),
        ...props,
      }
    : {
        type: type ?? "button",
        ...props,
      }

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...compProps}
    />
  )
}

export { Button }
