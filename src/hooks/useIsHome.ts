import { usePathname } from "next/navigation";

/**
 * Whether the visitor is on the homepage. When Vercel rebuilds it after an
 * admin save, the server's path is "/index" while the browser's is "/". Without
 * this the two would draw different pages and React would redraw everything.
 */
export function useIsHome(): boolean {
  const pathname = usePathname();
  return pathname === "/" || pathname === "/index";
}
