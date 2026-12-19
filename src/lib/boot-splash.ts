/**
 * Fades out the purple launch screen from index.html, then removes it, and
 * hands the browser's status-bar colour back to the page.
 */
export function hideBootSplash() {
  const splash = document.getElementById("boot-splash");
  if (!splash || splash.classList.contains("is-hidden")) return;
  splash.classList.add("is-hidden");
  window.setTimeout(() => splash.remove(), 400);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", getComputedStyle(document.body).backgroundColor);
}
