# Caps Lock Popup

An Omarchy shell plugin that shows a small card beside the mouse cursor whenever Caps Lock turns on or off. It works however Caps Lock is reached, including the Caps key and both Shift keys together.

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

Neither Hyprland's event socket nor Quickshell reports Caps Lock, so the plugin reads the keyboards' Caps Lock LEDs under `/sys/class/leds/*::capslock` every 150 ms inside the shell. Hyprland keeps every keyboard's LEDs in step, and the plugin looks for LEDs again whenever a keyboard is plugged in or removed. On a change it asks `hyprctl cursorpos` where the pointer is and shows the card on that monitor for 1.2 seconds. The card never takes focus or blocks clicks. A keyboard without a Caps Lock LED gives the plugin nothing to read.

Strings live in `i18n/`, one file per Omarchy language code; languages without a file fall back to English.

## Test

```bash
node --test tests/
omarchy plugin validate .
```
