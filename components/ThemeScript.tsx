/**
 * Applies the saved theme before first paint so the page never flashes the
 * wrong palette. The server already stamps data-theme="dark" (Graphite is the
 * default), so this only has to switch viewers who picked light. Runs as a
 * blocking inline script; keep it tiny.
 */
const SCRIPT = `(function(){try{var t=localStorage.getItem('theme');if(t==='dark'||t==='light'){document.documentElement.setAttribute('data-theme',t)}}catch(e){}})();`;

export default function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}
