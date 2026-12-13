.pragma library

// Pure helpers for the Caps Lock popup, kept apart from QML so they can be
// tested under Node.

// Brightness files from the LED scan, one path per line. A glob that matched
// nothing comes back as itself, with its literal `*`.
function ledPaths(scanOutput) {
  return String(scanOutput || "")
    .split("\n")
    .map(function(line) { return line.trim() })
    .filter(function(line) { return line !== "" && line.indexOf("*") === -1 })
}

// Hyprland mirrors lock state onto every keyboard's LEDs, but a keyboard that
// is unplugged mid-read gives an empty reading, so Caps Lock counts as on when
// any LED reads a nonzero brightness. Returns null with no readable LED.
function capsLockOn(readings) {
  var values = readings
    .map(function(text) { return String(text || "").trim() })
    .filter(function(text) { return /^[0-9]+$/.test(text) })
  if (values.length === 0) return null
  return values.some(function(text) { return Number(text) > 0 })
}

// Index of the screen whose logical rectangle holds the global cursor point,
// or -1. Rectangles are half-open so a point on a shared edge picks one screen.
function screenIndexAt(point, screens) {
  for (var i = 0; i < screens.length; i++) {
    var s = screens[i]
    if (point.x >= s.x && point.x < s.x + s.width && point.y >= s.y && point.y < s.y + s.height)
      return i
  }
  return -1
}

// Top-left corner for a card of `size` beside a cursor at `local` (relative
// to the screen), below and to the right of the pointer by `offset`. The card
// flips to the other side of the cursor on an axis where it would run off
// screen, then is clamped `margin` inside the edges.
function placeCard(local, size, screenSize, offset, margin) {
  function axis(cursor, length, limit) {
    var start = cursor + offset
    if (start + length > limit - margin) start = cursor - offset - length
    return Math.round(Math.max(margin, Math.min(start, limit - margin - length)))
  }
  return {
    x: axis(local.x, size.width, screenSize.width),
    y: axis(local.y, size.height, screenSize.height)
  }
}
