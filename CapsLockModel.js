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

// Index of the screen whose logical rectangle holds the global point,
// or -1. Rectangles are half-open so a point on a shared edge picks one screen.
function screenIndexAt(point, screens) {
  for (var i = 0; i < screens.length; i++) {
    var s = screens[i]
    if (point.x >= s.x && point.x < s.x + s.width && point.y >= s.y && point.y < s.y + s.height)
      return i
  }
  return -1
}

// Index of the screen a window rectangle belongs to: the one holding its
// center, else the one it overlaps most (a window dragged mostly off screen,
// or centered in the gap between monitors of different heights), or -1.
function screenIndexForRect(rect, screens) {
  var center = screenIndexAt({ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }, screens)
  if (center >= 0) return center
  var best = -1
  var bestArea = 0
  for (var i = 0; i < screens.length; i++) {
    var s = screens[i]
    var w = Math.min(rect.x + rect.width, s.x + s.width) - Math.max(rect.x, s.x)
    var h = Math.min(rect.y + rect.height, s.y + s.height) - Math.max(rect.y, s.y)
    if (w > 0 && h > 0 && w * h > bestArea) {
      best = i
      bestArea = w * h
    }
  }
  return best
}

// The focused window's rectangle in global layout coordinates from
// `hyprctl activewindow -j`, or null when nothing is focused (Hyprland prints
// `{}`) or the output is not what was expected.
function windowRect(json) {
  var win
  try { win = JSON.parse(json) } catch (e) { return null }
  if (!win || !Array.isArray(win.at) || !Array.isArray(win.size)) return null
  var rect = { x: Number(win.at[0]), y: Number(win.at[1]), width: Number(win.size[0]), height: Number(win.size[1]) }
  if (![rect.x, rect.y, rect.width, rect.height].every(isFinite) || rect.width <= 0 || rect.height <= 0)
    return null
  return rect
}

// Top-left corner for a badge of `size` in a window at `local` (relative to
// the screen): centered across the window with its bottom `gap` above the
// window's bottom edge (or at its top when the window is too short for the
// gap), then clamped `margin` inside the screen.
function placeBadge(local, size, screenSize, gap, margin) {
  function clamp(start, length, limit) {
    return Math.round(Math.max(margin, Math.min(start, limit - margin - length)))
  }
  return {
    x: clamp(local.x + (local.width - size.width) / 2, size.width, screenSize.width),
    y: clamp(Math.max(local.y, local.y + local.height - gap - size.height), size.height, screenSize.height)
  }
}
