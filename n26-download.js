// N26 Secure Inbox - Bulk Attachment Downloader
// Paste this entire script into Firefox's DevTools console while on the N26 inbox page.
// Prerequisites: logged in to N26, currently on https://app.n26.com/inbox
//
// Configuration:
//   ONLY_NEW_SECTION: true = process only "New" section (recommended)
//   ONLY_NEW_SECTION: false = process all sections (backward compatible)
//
// How it works:
//   1. Loads threads only in "New" section if ONLY_NEW_SECTION=true
//   2. Harvests every thread URL from the list (no clicking needed)
//   3. Clicks each thread's <a> link — triggers SPA navigation, no page reload
//   4. Waits for the message panel to appear, then fetch()es the attachment
//      directly using the existing session cookie — never clicks the download link
//   5. Saves the file via a temporary Blob URL — no new tab, no navigation
//
// Safe to re-paste: all declarations are scoped inside the IIFE.

(async function () {

// Self-test function to verify configuration
function verifyConfiguration() {
  console.log('[N26] Self-test: Configuration');
  console.assert(typeof CONFIG === 'object', 'CONFIG must be an object');
  console.assert(typeof CONFIG.processMessages === 'string', 'CONFIG.processMessages must be a string');
  console.assert(CONFIG.processMessages === 'new' || CONFIG.processMessages === 'all' || CONFIG.processMessages === 'unread', 
    'CONFIG.processMessages must be one of: new, all, unread');
  console.log('[N26] Self-test: Configuration OK');
}

// Configuration
const CONFIG = {
  // Set to 'new' to process only new messages (default)
  // Set to 'all' to process all messages including old ones  
  // Set to 'unread' to process only unread messages
  processMessages: 'new'
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// Use MessageChannel instead of setTimeout so the delay is NOT throttled
// when the tab loses focus (Firefox clamps setTimeout to ~1s in background tabs).
const sleep = (ms) => new Promise((resolve) => {
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = () => resolve();
  setTimeout(() => port2.postMessage(null), ms);
});

const microPause = () => sleep(200 + Math.random() * 400); // 0.2–0.6s

// ---------------------------------------------------------------------------
// Load all threads in a section by repeatedly clicking "Older threads"
// and waiting for new rows to appear before clicking again.
// ---------------------------------------------------------------------------

async function loadOlderThreads(section) {
  const POLL_INTERVAL = 300;
  const POLL_TIMEOUT  = 10000;

  for (let i = 0; i < 50; i++) {
    const btn = section.querySelector('[data-testid="secure-inbox-load-older-button"]');
    if (!btn) break;

    const countBefore = section.querySelectorAll('li').length;
    console.log(`[N26] Loading older threads (${countBefore} loaded so far)...`);
    btn.click();

    // Wait for new <li> rows to appear — avoids Apollo cache conflicts
    const deadline = Date.now() + POLL_TIMEOUT;
    let grew = false;
    while (Date.now() < deadline) {
      await sleep(POLL_INTERVAL);
      if (section.querySelectorAll('li').length > countBefore) {
        grew = true;
        break;
      }
    }

    if (!grew) {
      console.log('[N26] No new rows appeared — all threads loaded.');
      break;
    }

    const countAfter = section.querySelectorAll('li').length;
    console.log(`[N26] +${countAfter - countBefore} row(s) loaded (total: ${countAfter}).`);

    // Let Apollo settle before the next click
    await sleep(1000 + Math.random() * 1000);
  }
}

// ---------------------------------------------------------------------------
// Collect all unique thread hrefs from a section's <li> rows.
// Each row contains an <a href="/account/inbox/{uuid}">.
// ---------------------------------------------------------------------------

function harvestThreadHrefs(section) {
  try {
    const anchors = section.querySelectorAll('li a[href^="/account/inbox/"]');
    const hrefs = Array.from(anchors).map((a) => a.getAttribute('href'));
    // Dedupe — each <li> may have more than one matching <a>
    return [...new Set(hrefs)];
  } catch (e) {
    console.warn(`[N26] Error harvesting threads from section: ${e.message}`);
    return [];
  }
}

// ---------------------------------------------------------------------------
// Wait for the message panel to load after clicking a thread link.
// Polls until the URL matches the expected thread path AND the message
// body element is present in the DOM.
// ---------------------------------------------------------------------------

async function waitForThreadLoad(threadHref, timeoutMs = 10000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (
      window.location.pathname === threadHref &&
      document.querySelector('[data-testid="secure-inbox-thread-message"]')
    ) {
      return true;
    }
    await sleep(300);
  }
  return false;
}

// ---------------------------------------------------------------------------
// Wait for an attachment download link to appear in the open message panel.
// ---------------------------------------------------------------------------

async function waitForAttachment(timeoutMs = 8000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const link = document.querySelector('a[href^="/download-attachment/"]');
    if (link) return link;
    await sleep(250);
  }
  return null;
}

// ---------------------------------------------------------------------------
// Fetch the attachment file using the existing session cookie and save it
// via a temporary Blob URL. Never clicks the target="_blank" link — that
// was the cause of page reloads in previous approaches.
// ---------------------------------------------------------------------------

async function fetchAndSave(href, filename) {
  const res = await fetch(href, { credentials: 'include' });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${href}`);

  const originalBlob = await res.blob();

  // Re-wrap the blob as application/octet-stream so Firefox treats it as a
  // file download rather than opening it in the browser (which happens with
  // application/pdf blobs and causes tab focus to shift away).
  const blob = new Blob([originalBlob], { type: 'application/octet-stream' });
  const blobUrl = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename || href.split('/').pop() || 'attachment';
  // Must be in the DOM for Firefox to honour the download attribute
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  // Revoke after a short delay to ensure the browser has started the download
  setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

  // Run self-test
  verifyConfiguration();
  
  console.log('[N26] Starting N26 bulk attachment downloader...');
  console.log('[N26] Make sure you are on https://app.n26.com/inbox');

  const sections = Array.from(
    document.querySelectorAll('[data-testid="secure-inbox-thread-section"]')
  );

  if (sections.length === 0) {
    console.error(
      '[N26] No inbox sections found. ' +
      'Make sure the page is fully loaded and you are on https://app.n26.com/inbox'
    );
    return;
  }

  // Filter to appropriate section based on configuration
  let targetSections = sections;
  if (CONFIG.processMessages === 'new') {
    targetSections = sections.filter(section => {
      const heading = section.querySelector('h2');
      return heading && heading.textContent.trim().toLowerCase().includes('new');
    });
    
    if (targetSections.length === 0) {
      console.warn('[N26] No "New" section found. Falling back to all sections.');
      targetSections = sections;
    }
  } else if (CONFIG.processMessages === 'unread') {
    targetSections = sections.filter(section => {
      const heading = section.querySelector('h2');
      return heading && heading.textContent.trim().toLowerCase().includes('unread');
    });
    
    if (targetSections.length === 0) {
      console.warn('[N26] No "Unread" section found. Falling back to all sections.');
      targetSections = sections;
    }
  } else {
    // 'all' or invalid value - process all sections
    targetSections = sections;
  }

  console.log(`[N26] Found ${sections.length} section(s), processing ${targetSections.length} section(s) with config: ${CONFIG.processMessages}`);

  // --- Phase 1: Load all threads in target sections ---
  for (const section of targetSections) {
    const heading = section.querySelector('h2');
    const name = heading ? heading.textContent.trim() : 'Unknown';
    console.log(`\n[N26] === Loading section: "${name}" ===`);
    await loadOlderThreads(section);
  }

  // --- Phase 2: Harvest all thread hrefs ---
  const allThreads = []; // [{ href, sectionName }]

  for (const section of targetSections) {
    const heading = section.querySelector('h2');
    const name = heading ? heading.textContent.trim() : 'Unknown';
    const hrefs = harvestThreadHrefs(section);
    console.log(`[N26] "${name}" — ${hrefs.length} thread(s) harvested.`);
    for (const href of hrefs) {
      allThreads.push({ href, sectionName: name });
    }
  }

  if (allThreads.length === 0) {
    console.warn('[N26] No thread links found. Check that the inbox has loaded correctly.');
    return;
  }

  console.log(`\n[N26] Total threads to process: ${allThreads.length} (configured for ${CONFIG.processMessages})`);

  // --- Phase 3: Process each thread ---
  const stats = { downloaded: 0, skipped: 0, errors: 0 };

  for (let i = 0; i < allThreads.length; i++) {
    const { href, sectionName } = allThreads[i];
    const eta = ((allThreads.length - i) * 5).toFixed(0);
console.log(`\n[N26] [${sectionName}] ${i + 1}/${allThreads.length}: ${href} (ETA: ${eta}s)`);

    // Find the anchor in the DOM and click it — SPA navigation, no page reload
    const anchor = document.querySelector(`a[href="${href}"]`);
    if (!anchor) {
      console.warn(`[N26] Anchor not found in DOM for ${href} — skipping.`);
      stats.skipped++;
      continue;
    }

    await microPause();
    anchor.click();

    // Wait for the thread to load
    const loaded = await waitForThreadLoad(href, 10000);
    if (!loaded) {
      console.warn(`[N26] Thread did not load within timeout: ${href} — skipping.`);
      stats.skipped++;
      continue;
    }

    // Wait for attachment link to appear
    const link = await waitForAttachment(8000);

    if (!link) {
      console.log(`[N26] [${sectionName}] No attachment — skipping.`);
      stats.skipped++;
      const w = 2000 + Math.random() * 3000; // 2–5s (no download, shorter wait)
      console.log(`[N26] Waiting ${(w / 1000).toFixed(1)}s before next thread...`);
      await sleep(w);
      continue;
    }

    const downloadHref = link.getAttribute('href');
    const filename = link.textContent.trim().replace(/\s+/g, '') || downloadHref.split('/').pop();
    console.log(`[N26] [${sectionName}] Downloading: ${filename}`);

    try {
      await fetchAndSave(downloadHref, filename);
      stats.downloaded++;
      console.log(`[N26] Saved: ${filename}`);
      // Normal delay: 4–10s (half of original 8–20s)
      const w = 4000 + Math.random() * 6000;
      console.log(`[N26] Waiting ${(w / 1000).toFixed(1)}s before next thread...`);
      await sleep(w);
    } catch (err) {
      console.error(`[N26] Download failed for ${downloadHref}: ${err.message}`);
      stats.errors++;
      // Back off on error: 8–20s to let the server recover
      const w = 8000 + Math.random() * 12000;
      console.log(`[N26] Error back-off: waiting ${(w / 1000).toFixed(1)}s...`);
      await sleep(w);
    }
  }

  console.log(
    `\n[N26] All done.\n` +
    `  Downloaded : ${stats.downloaded}\n` +
    `  Skipped    : ${stats.skipped}\n` +
    `  Errors     : ${stats.errors}`
  );

})();
