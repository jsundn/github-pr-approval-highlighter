[![View demo](assets/view-demo.svg)](https://jsundn.github.io/github-pr-approval-highlighter/preview.html)
[![Download extension ZIP](assets/download-extension.svg)](https://github.com/jsundn/github-pr-approval-highlighter/archive/refs/heads/main.zip)

# GitHub PR Approval Highlighter

A Chrome extension that makes approved and draft Pull Requests visually unmistakable on the GitHub PR list page.

## Features

- **Approved PRs**: Green background highlight and left border accent; approved PRs without passing checks use diagonal stripes. The approval count link gains a ✓ prefix
- **Cargo ship**: A cargo ship is enabled by default on non-draft PRs with at least one approval. On hover, a ship sails across a row with passing checks. On a row with failed checks, it briefly sails, then tips bow-first and sinks. Turn off **Boat voyages** in the popup to keep your minimum approval count for later. Clearing the minimum also disables voyages. Pending, missing or unrecognized check states hide the ship. This setting applies to all repositories. The count is a visual cue, not a check of GitHub branch rules; GitHub decides whether a PR can merge. Reduced-motion preferences disable the animation.
- **Draft PRs**: Gray background highlight and left border accent so drafts are immediately distinguishable
- **Persistent settings**: A popup lets you toggle approved and draft highlighting independently — settings are saved across sessions via `chrome.storage.sync`
- Works in both light and dark mode

## Preview

Try the [interactive preview](https://jsundn.github.io/github-pr-approval-highlighter/preview.html) on GitHub Pages, or open [preview.html](preview.html) locally in a browser and hover over the approved examples with passing and failed checks. Move the pointer off the row to fade it out; hover again to replay. The preview uses the same stylesheet and ship renderer as the extension.

The popup also opens the fictional [stack preview](stack-preview.html). Its animation settings control boat voyages, the dock and worker, and crane loading independently. With voyages off, the crane can load a stationary ship. With loading off, a ready or failed stack starts its voyage immediately. The dock and loading settings apply to this preview. When opened from the extension, it shares the popup’s settings. A standalone copy saves changes in browser storage.

## Installation

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer mode** (top right toggle)
3. Click **Load unpacked**
4. Select this folder (`github-pr-approval-highlighter/`)
5. Navigate to any GitHub PR list page

## How it works

The extension activates on `github.com` paths containing `/pulls` and stops observing page changes when you navigate elsewhere:

- **Approved**: For each PR row, it looks for GitHub’s approved review badge, including the current list layout and the older tooltip layout. Matching rows get a green background and left border accent, with a ✓ prefix added to the approval count link.
- **Draft**: For each PR row, it looks for a `.tooltipped` element whose `aria-label` contains `"Draft"` (including GitHub’s newer draft PR icon). Matching rows get a gray background and left border accent.

Settings (toggle approved/draft highlighting) are stored in `chrome.storage.sync` and applied instantly whenever changed. A `MutationObserver` keeps the highlights in sync with GitHub’s dynamic page updates (including status changes and SPA navigation).

## Development

Run the behavior checks with Node.js: `node --test test/*.test.js`. The extension relies on GitHub’s page markup, which may change over time. The newer review badge is covered by a synthetic fixture; live extension rendering still needs verification.

