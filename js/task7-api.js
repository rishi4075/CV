/* ==========================================================================
   TASK 7: PUBLIC API INTEGRATION (fetch + async/await)

   API: JokeAPI v2  https://v2.jokeapi.dev/
   Why this API:
     - No API key or authentication, so nothing secret ends up in public GitHub code.
     - Sends CORS headers, so it can be called straight from the browser.
     - Has a "Programming" category, which fits a developer CV and adds some personality.
     - Supports blacklist flags and a "safe-mode" parameter, so inappropriate jokes are filtered
       on the server. That matters on a CV that employers will read.
     - Returns small, predictable JSON.

   Data handling:
     JokeAPI returns two shapes: type "single" (one "joke" string) and type "twopart" (a "setup" and a "delivery").
     To keep the code simple, "type=single" is requested, but the code still checks for both shapes in case that changes.
   ========================================================================== */
(function () {
  'use strict';

  const textEl = document.getElementById('joke-text');
  const button = document.getElementById('joke-button');
  if (!textEl || !button) return;

  const API_URL = 'https://v2.jokeapi.dev/joke/Programming?safe-mode&type=single';
  const TIMEOUT_MS = 8000;
  const FALLBACK = 'There are 10 types of people: those who understand binary and those who do not.';

  /* Turn the API response into plain text, or throw if the shape is not what is expected.
     Using textContent (not innerHTML) later means that even if the API returned markup, it would be shown as text and
     not run. This avoids an XSS risk from third-party data. */
  function extractJoke(data) {
    if (data.error) throw new Error(data.message || 'The API reported an error.');
    if (data.type === 'single' && typeof data.joke === 'string') return data.joke;
    if (data.type === 'twopart' && data.setup && data.delivery) return `${data.setup} ${data.delivery}`;
    throw new Error('Unexpected response format.');
  }

  async function loadJoke() {
    // Disable the button during the request so rapid clicks cannot fire duplicate requests
    button.disabled = true;
    textEl.setAttribute('aria-busy', 'true');
    textEl.textContent = 'Loading a joke...';

    // AbortController lets the request be cancelled if the network hangs, instead of waiting forever
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const response = await fetch(API_URL, { signal: controller.signal });

      // fetch only rejects on network failure, so HTTP errors (404, 500, 429 rate limit) must be checked by hand
      if (!response.ok) throw new Error(`Request failed with status ${response.status}`);

      const data = await response.json();
      textEl.textContent = extractJoke(data);
    } catch (error) {
      console.error('Joke request failed:', error);
      // Failure should never break the page: show a friendly message and a built-in joke instead
      const reason = error.name === 'AbortError' ? 'The request timed out.' : 'The joke service is unavailable right now.';
      textEl.textContent = `${reason} Here is one from the archive instead: ${FALLBACK}`;
    } finally {
      // finally runs on success and failure, so the UI can never get stuck in a loading state
      clearTimeout(timer);
      textEl.setAttribute('aria-busy', 'false');
      button.disabled = false;
    }
  }

  button.addEventListener('click', loadJoke);
  loadJoke();

  /* LIMITATIONS AND IMPROVEMENTS (for the written report):
     - JokeAPI is rate limited (around 120 requests per minute per IP), which is fine for a personal page.
     - Responses could be cached in sessionStorage to avoid repeat calls on reload.
     - The fallback joke is hard coded; a small local array could add variety.
     - A third party outage is handled gracefully, but the section still depends on an external service. */
})();
