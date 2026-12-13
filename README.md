# Caps Lock Popup

![The Caps Lock badge: a blue rounded pill with a white Caps Lock arrow](preview.png)

An Omarchy shell plugin that shows a macOS-style Caps Lock badge when Caps Lock turns on. The badge is a rounded pill in the theme's accent color with the Caps Lock arrow, centered near the bottom of the window you're typing in. It stays for 1.5 seconds and disappears as soon as Caps Lock turns off. Turning Caps Lock off shows nothing.

## Install

```bash
omarchy plugin add https://github.com/Sopheak-HUN/omarcapslock.git --enable
omarchy restart shell
```

To run it from a local checkout instead, link the checkout into the plugins folder and enable it:

```bash
ln -s "$PWD" ~/.config/omarchy/plugins/sopheak.capslock
omarchy plugin enable sopheak.capslock
omarchy restart shell
```

## Update

```bash
omarchy plugin update sopheak.capslock
omarchy restart shell
```

For a local checkout, run `git pull` in it, then `omarchy restart shell`. The shell keeps the plugin it already loaded until it restarts, so skipping the restart leaves the old version running.

## Remove

```bash
omarchy plugin remove sopheak.capslock
omarchy restart shell
```

For a local checkout, run `omarchy plugin disable sopheak.capslock` and delete the `~/.config/omarchy/plugins/sopheak.capslock` link.

## Where the badge appears

- On the focused window: centered across it, 48 px above its bottom edge.
- On a window shorter than the badge and that gap: at the window's top.
- On a window spanning monitors or dragged mostly off screen: on the monitor it overlaps most, kept inside that screen.
- With no focused window: in the middle of the screen.

The badge never takes focus or blocks clicks. Wayland gives the shell no text caret position, and most apps don't report one over accessibility, so the badge marks the window you're typing in rather than the caret itself.

## How it works

Neither Hyprland's event socket nor Quickshell reports Caps Lock, so the plugin reads the keyboards' Caps Lock LEDs under `/sys/class/leds/*::capslock` every 150 ms inside the shell. Hyprland keeps every keyboard's LEDs in step, and the plugin looks for LEDs again whenever a keyboard is plugged in or removed. When Caps Lock turns on, it asks `hyprctl activewindow` for the focused window. A keyboard without a Caps Lock LED gives the plugin nothing to read.

## Caps Lock types lowercase?

If the badge appears but letters stay lowercase, check `kb_options` in `~/.config/hypr/input.lua`. The older `shift:both_capslock_cancel` option maps Left Shift as both Shift and Lock, and with fcitx5 running, apps then miss the Caps Lock state. Omarchy's current default, `omarchy:shift_caps_compose`, makes the Caps key a real Caps Lock and Shift + Caps the Compose key. Apply a change with `hyprctl reload`.

## Test

```bash
node --test tests/
omarchy plugin validate .
```

To see the badge without a key press, run the service in a scratch Quickshell with `OMARCHY_SYS_ROOT` pointing at a folder that holds fake `sys/class/leds/<name>::capslock/brightness` files, then write `1` to one of them.

## Security

Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md), not in a public issue.

## License

[MIT](LICENSE)
