![GitHub PR Approved](https://github.com/user-attachments/assets/2236e1a8-b914-4615-a107-b4200a6d87b0)

# GitHub PR Approval Highlighter

A Chrome extension that makes approved and draft Pull Requests visually unmistakable on the GitHub PR list page.

## Features

- **Approved PRs**: Green background highlight and left border accent; approved PRs without passing checks use diagonal stripes. The approval count link gains a ✓ prefix
- **Cargo ship**: Set a minimum approval count in the popup to enable a cargo ship on approved, non-draft PRs that reach it and have all displayed checks passing. Pending, failed, missing or unrecognized check states hide the ship. Hover over the row to sail the ship across it with a wake. This setting applies to all repositories and is off until configured. The count is a visual cue, not a check of GitHub branch rules; GitHub decides whether a PR can merge. Reduced-motion preferences disable the animation.
- **Draft PRs**: Gray background highlight and left border accent so drafts are immediately distinguishable
- **Persistent settings**: A popup lets you toggle approved and draft highlighting independently — settings are saved across sessions via `chrome.storage.sync`
- Works in both light and dark mode

## Local preview

Open [preview.html](preview.html) in a browser and hover over the approved row. Move the pointer off the row to fade it out; hover again to replay. The preview uses the same stylesheet and ship renderer as the extension.

## Installation

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer mode** (top right toggle)
3. Click **Load unpacked**
4. Select this folder (`github-pr-approval-highlighter/`)
5. Navigate to any GitHub PR list page

## How it works

The extension injects a content script that runs on the GitHub PR list page (`/pulls`):

- **Approved**: For each PR row, it looks for GitHub’s approved review badge, including the current list layout and the older tooltip layout. Matching rows get a green background and left border accent, with a ✓ prefix added to the approval count link.
- **Draft**: For each PR row, it looks for a `.tooltipped` element whose `aria-label` contains `"Draft"` (including GitHub’s newer draft PR icon). Matching rows get a gray background and left border accent.

Settings (toggle approved/draft highlighting) are stored in `chrome.storage.sync` and applied instantly whenever changed. A `MutationObserver` keeps the highlights in sync with GitHub’s dynamic page updates (including status changes and SPA navigation).

## Development

Run the behavior checks with Node.js: `node --test test/*.test.js`. The extension relies on GitHub’s page markup, which may change over time. The newer review badge is covered by a synthetic fixture; live extension rendering still needs verification.

