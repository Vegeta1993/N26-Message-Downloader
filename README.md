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

1. Finds both inbox sections: **New** and **Past conversations**
2. For each section, clicks the "Older threads" button repeatedly until all threads are loaded
3. Iterates over every thread title and clicks it to open the message
4. Waits up to 6 seconds for an attachment download link to appear
5. If found, clicks the link to trigger a browser download to your default downloads folder
6. Waits a human-paced random delay (4–20 seconds, averaging ~8s) before the next message
7. Logs progress after each message and a final summary when done

## Timing

Delays are randomised with a bell-curve distribution (average ~8s, range 4–20s) to mimic natural human reading pace and avoid rate-limiting. A short micro-pause (0.4–1.2s) is also added before each click.

## Notes

- Messages without attachments are skipped automatically
- Downloads go to your browser's default downloads folder
- If N26 updates their page structure, the `data-testid` selectors in the script may need updating
