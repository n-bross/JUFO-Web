import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap text-sm font-bold transition-transform active:scale-95 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  {
    variants: {
      variant: {
        // White "Sticker" button with black border and shadow
        primary: 
          "bg-white text-black border-2 border-black shadow-[4px_4px_0px_#000] hover:-translate-y-1 hover:shadow-[6px_6px_0px_#000]",
        
        // Black button, simple
        secondary:
          "bg-brand-black text-white hover:bg-black/90",
        
        // Yellow button
        accent:
          "bg-brand-yellow text-black border-2 border-black shadow-[3px_3px_0px_#000]",

        ghost: "hover:bg-black/5 text-black",
      },
      size: {
        default: "h-12 px-8 rounded-full",
        sm: "h-9 px-4 rounded-full text-xs",
        lg: "h-14 px-8 rounded-full text-lg",
        icon: "h-12 w-12 rounded-full",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /** Render the single child (e.g. a router Link) with button styling instead of a <button>. */
  asChild?: boolean;
}

/**
 * The ref points to a <button>, or to the slotted child element when `asChild` is set,
 * so it is typed as HTMLElement.
 */
const Button = React.forwardRef<HTMLElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type, disabled, onClick, ...props }, ref) => {
    const classes = cn(buttonVariants({ variant, size, className }));

    if (asChild) {
      // Links have no native disabled state: block activation and expose it to assistive tech.
      const handleClick = disabled
        ? (event: React.MouseEvent<HTMLElement>) => event.preventDefault()
        : (onClick as React.MouseEventHandler<HTMLElement> | undefined);
      return (
        <Slot
          ref={ref}
          className={cn(classes, disabled && "pointer-events-none opacity-50")}
          aria-disabled={disabled || undefined}
          tabIndex={disabled ? -1 : undefined}
          onClick={handleClick}
          {...(props as React.HTMLAttributes<HTMLElement>)}
        />
      );
    }

    return (
      <button
        ref={ref as React.Ref<HTMLButtonElement>}
        // Default to a plain button so it never submits an enclosing form by accident.
        type={type ?? "button"}
        disabled={disabled}
        onClick={onClick}
        className={classes}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
