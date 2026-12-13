# Caps Lock Popup

An Omarchy shell plugin that shows a macOS-style Caps Lock badge near the bottom of the focused window when Caps Lock turns on. The badge takes the theme's accent color, stays for 1.5 seconds, and disappears as soon as Caps Lock turns off. It works however Caps Lock is reached.

## Install

```bash
omarchy plugin add https://github.com/Sopheak-HUN/omarcapslock.git --enable
```

To run it from a local checkout instead, link the checkout into the plugins folder and enable it:

```bash
ln -s "$PWD" ~/.config/omarchy/plugins/sopheak.capslock
omarchy plugin enable sopheak.capslock
```

## How it works

Neither Hyprland's event socket nor Quickshell reports Caps Lock, so the plugin reads the keyboards' Caps Lock LEDs under `/sys/class/leds/*::capslock` every 150 ms inside the shell. Hyprland keeps every keyboard's LEDs in step, and the plugin looks for LEDs again whenever a keyboard is plugged in or removed. When Caps Lock turns on it asks `hyprctl activewindow` for the focused window and shows the badge centered across it, just above its bottom edge; with no focused window it shows in the middle of the screen. Wayland gives the shell no text caret position, and most apps don't report one over accessibility, so the badge marks where typing goes rather than the caret itself. The badge never takes focus or blocks clicks. A keyboard without a Caps Lock LED gives the plugin nothing to read.

## Caps Lock types lowercase?

If the badge appears but letters stay lowercase, check `kb_options` in `~/.config/hypr/input.lua`. The older `shift:both_capslock_cancel` option maps Left Shift as both Shift and Lock, and with fcitx5 running apps then miss the Caps Lock state. Omarchy's current default, `omarchy:shift_caps_compose`, makes the Caps key a real Caps Lock and Shift + Caps the Compose key.

## Test

```bash
node --test tests/
omarchy plugin validate .
```
