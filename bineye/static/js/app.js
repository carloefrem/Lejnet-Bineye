// Lejnet Bineye – shared browser code (loaded on every page).

// Helper used by later steps: fetch JSON and throw on HTTP errors
// (fetch does NOT reject on 404/500 by itself).
async function getJSON(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${url}`);
  }
  return await response.json();
}

// Hide flash messages after a few seconds.
document.querySelectorAll(".flash").forEach(function (flash) {
  setTimeout(function () {
    flash.classList.add("hidden");
  }, 6000);
});
