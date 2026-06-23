import { isLearnDiscoverable } from "./learn-visibility";
import { site } from "./site";

export type NavItem = {
  href: string;
  label: string;
};

export function getPrimaryNav(): NavItem[] {
  const nav: NavItem[] = [...site.nav];

  return isLearnDiscoverable()
    ? [{ href: "/learn", label: "Learn" }, ...nav]
    : nav;
}
