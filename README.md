# N26 Secure Inbox - Bulk Attachment Downloader

A Firefox console script that automatically downloads all attachments from your N26 secure inbox.

## Prerequisites

- Firefox browser
- Logged in to your N26 account
- Currently on the N26 inbox page: `https://app.n26.com/inbox`

## Usage

1. Open Firefox DevTools (`F12` or right-click → Inspect)
2. Go to the **Console** tab
3. Open `n26-download.js` and copy its entire contents
4. Paste into the console and press Enter

## What the script does

1. Loads threads only in the appropriate section based on configuration
2. Harvests every thread URL from the list (no clicking needed)
3. Clicks each thread's <a> link — triggers SPA navigation, no page reload
4. Waits for the message panel to appear, then fetch()es the attachment
   directly using the existing session cookie — never clicks the download link
5. Saves the file via a temporary Blob URL — no new tab, no navigation
6. Waits a human-paced random delay between messages
7. Logs progress after each message and a final summary when done

## Configuration

The script now includes a configuration variable to control which messages are processed:

```javascript
const CONFIG = {
  // Set to 'new' to process only new messages (default)
  // Set to 'all' to process all messages including old ones
  // Set to 'unread' to process only unread messages
  processMessages: 'new'
};
```

## Timing

Delays are randomised to mimic natural human reading pace:
- Micro-pause before clicks: 0.2–0.6 seconds
- Between messages: 4–10 seconds (half of original 8—20s)
- Load older threads: 1–2 seconds between clicks
- Error back-off: 8–20 seconds

## Notes

- Messages without attachments are skipped automatically
- Downloads go to your browser's default downloads folder
- If N26 updates their page structure, the `data-testid` selectors in the script may need updating
- The script handles edge cases like missing elements and network errors gracefully
- Configuration can be changed by editing the CONFIG object at the top of the script

## Edge Cases Handled

- Missing attachment links
- Network timeouts
- Element not found errors
- Already downloaded files
- Dynamic content loading delays
- Invalid configuration values (falls back to all sections)