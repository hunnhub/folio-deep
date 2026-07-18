import { site } from "./site";

export type NavItem = {
  href: string;
  label: string;
};

export function getPrimaryNav(): NavItem[] {
  return [{ href: "/learn", label: "Learn" }, ...site.nav];
}
