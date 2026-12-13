# Security Policy

Caps Lock Popup runs inside the Omarchy shell, a long-running process with your user's full permissions, so a flaw in it is a flaw in your desktop session.

## Supported versions

Only the latest release on `main` gets fixes. Update with `omarchy plugin update sopheak.capslock` and then `omarchy restart shell`.

## Reporting a vulnerability

Please don't open a public issue. Report it privately through GitHub instead: open the repository's **Security** tab and choose **Report a vulnerability**, or go to <https://github.com/Sopheak-HUN/omarcapslock/security/advisories/new>.

Include what you found, the steps to reproduce it, and the Omarchy, Hyprland, and Quickshell versions you used. You'll get a reply within 7 days. Once a fix ships, the advisory is published with credit to you unless you'd rather stay anonymous.

## What the plugin touches

These are the places a vulnerability would come from:

- It reads `/sys/class/leds/*::capslock/brightness` every 150 ms.
- It runs `hyprctl activewindow -j` with fixed arguments when Caps Lock turns on, and parses the JSON it prints.
- It shows a fixed glyph as plain text in an overlay that takes no keyboard focus and no clicks.

It writes no files, uses no network, and needs no extra permissions.
