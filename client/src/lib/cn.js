import clsx from "clsx"
import twMerge from "tailwind-merge"

/**
 * Combines clsx and tailwind-merge to produce clean Tailwind CSS class strings.
 * Prevents class conflicts and duplicates when merging Tailwind utility classes.
 *
 * Usage:
 *   cn("bg-blue-500", "md:bg-red-500")       → "bg-blue-500 md:bg-red-500"
 *   cn({ "bg-blue-500": condition, "bg-red-500": !condition }) → conditional classes
 */
export function cn(...classes) {
  return twMerge(clsx(classes))
}

export default cn