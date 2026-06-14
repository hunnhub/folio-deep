/**
 * Runs before paint to set the theme from storage or system preference,
 * eliminating the flash of the wrong theme on first load. Kept tiny and
 * dependency-free on purpose — it must execute synchronously in the document.
 */
const script = `(function(){try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";}document.documentElement.setAttribute("data-theme",t);}catch(e){document.documentElement.setAttribute("data-theme","light");}})();`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
