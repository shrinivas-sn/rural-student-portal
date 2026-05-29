import React, { forwardRef } from "react";
import { Input } from "@/components/ui/input";

export interface NumericInputProps
  extends Omit<React.ComponentProps<"input">, "type"> {
  allowDecimals?: boolean;
  decimalPlaces?: number;
}

/**
 * Text-based numeric input that avoids the bugs of `<input type="number">`
 * (scroll-wheel changes, arrow-key increments, locale issues). Filters input
 * via regex; pair with parent-side clamping for min/max.
 */
export const NumericInput = forwardRef<HTMLInputElement, NumericInputProps>(
  ({ onChange, allowDecimals = true, decimalPlaces = 2, ...props }, ref) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value;
      if (val === "") {
        onChange?.(e);
        return;
      }

      const regex = allowDecimals
        ? new RegExp(`^\\d*\\.?\\d{0,${decimalPlaces}}$`)
        : /^\d*$/;

      if (regex.test(val)) {
        onChange?.(e);
      }
    };

    return (
      <Input
        {...props}
        ref={ref}
        type="text"
        inputMode={allowDecimals ? "decimal" : "numeric"}
        onChange={handleChange}
      />
    );
  },
);
NumericInput.displayName = "NumericInput";