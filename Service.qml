import QtQuick
import QtQuick.Effects
import Quickshell
import Quickshell.Io
import Quickshell.Wayland
import qs.Commons
import qs.Commons as Commons
import qs.Ui
import "CapsLockModel.js" as CapsLockModel

// Shows a Caps Lock badge near the bottom of the focused window when Caps Lock
// turns on, in the manner of macOS, and takes it away as soon as Caps Lock
// turns off. Wayland gives the shell no text caret position (Hyprland keeps
// it to itself, and most apps don't report it over accessibility), so the
// badge sits where typing goes rather than at the caret itself.
// Neither Hyprland's event socket nor Quickshell reports lock state, and a key
// binding misses layouts that reach Caps Lock another way, so the state is
// read from the keyboards' Caps Lock LEDs, which Hyprland keeps in step with
// every keyboard.
Item {
  id: root

  // A fixture root standing in for /sys, to try the plugin with fake LEDs.
  readonly property string sysRoot: Quickshell.env("OMARCHY_SYS_ROOT") || ""
  readonly property int pollInterval: 150
  readonly property int displayDuration: 1500

  property var ledPaths: []
  // The first reading only records the state, so starting or reloading the
  // shell shows nothing.
  property bool stateKnown: false
  property bool capsOn: false
  property bool opened: false
  property var targetScreen: null
  // The focused window relative to targetScreen, or null for none.
  property var windowArea: null

  readonly property int badgeWidth: Style.space(58)
  readonly property int badgeHeight: Style.space(44)
  readonly property int bottomGap: Style.space(48)
  readonly property int edgeMargin: Style.space(8)
  // White on the accent unless the accent is light enough that black reads
  // better (WCAG contrast crosses over at a luminance of about 0.18).
  readonly property color iconColor: Util.luminance(Commons.Color.accent) > 0.18 ? "black" : "white"

  function poll() {
    var readings = []
    for (var i = 0; i < readers.count; i++) {
      var reader = readers.objectAt(i)
      reader.reload()
      readings.push(reader.text())
    }
    var on = CapsLockModel.capsLockOn(readings)
    if (on === null) return
    if (!root.stateKnown) {
      root.stateKnown = true
      root.capsOn = on
      return
    }
    if (on === root.capsOn) return
    root.capsOn = on
    if (on) {
      windowQuery.running = true
    } else {
      hideTimer.stop()
      root.opened = false
    }
  }

  function showFor(windowJson) {
    // Caps Lock went off again while the window was being looked up.
    if (!root.capsOn) return
    var rect = CapsLockModel.windowRect(windowJson)
    var screens = Quickshell.screens
    var index = rect
      ? CapsLockModel.screenIndexAt({ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }, screens)
      : -1
    if (index >= 0) {
      root.targetScreen = screens[index]
      root.windowArea = { x: rect.x - screens[index].x, y: rect.y - screens[index].y, width: rect.width, height: rect.height }
    } else {
      // With no focused window, let the compositor pick the focused output
      // and sit the badge in its middle.
      root.targetScreen = null
      root.windowArea = null
    }
    root.opened = true
    hideTimer.restart()
  }

  // Asking a running scan to run again queues one more run after it.
  Component.onCompleted: ledScan.running = true

  // Keyboards come and go with their LEDs.
  Connections {
    target: Commons.InputDevices
    function onChanged() { ledScan.running = true }
  }

  Process {
    id: ledScan
    command: ["sh", "-c", "for f in \"$1\"/sys/class/leds/*::capslock/brightness; do printf '%s\\n' \"$f\"; done",
      "capslock-leds", root.sysRoot]
    stdout: StdioCollector {
      onStreamFinished: root.ledPaths = CapsLockModel.ledPaths(text)
    }
  }

  Instantiator {
    id: readers
    model: root.ledPaths
    delegate: FileView {
      required property string modelData
      path: modelData
      preload: false
      printErrors: false
      blockAllReads: true
    }
  }

  Timer {
    interval: root.pollInterval
    repeat: true
    running: root.ledPaths.length > 0
    onTriggered: root.poll()
  }

  Process {
    id: windowQuery
    command: ["hyprctl", "activewindow", "-j"]
    stdout: StdioCollector {
      onStreamFinished: root.showFor(text)
    }
  }

  Timer {
    id: hideTimer
    interval: root.displayDuration
    onTriggered: root.opened = false
  }

  OverlayWindow {
    id: panel
    shown: root.opened
    screen: root.targetScreen
    shownKeyboardFocus: WlrKeyboardFocus.None
    WlrLayershell.namespace: "sopheak-capslock"
    // Visual-only surface: an empty input region keeps every click going to
    // the window under the cursor.
    mask: Region {}

    Rectangle {
      id: badge

      readonly property var placed: root.windowArea === null
        ? Qt.point(Math.round((panel.width - badge.width) / 2), Math.round((panel.height - badge.height) / 2))
        : CapsLockModel.placeBadge(root.windowArea, { width: badge.width, height: badge.height },
          { width: panel.width, height: panel.height }, root.bottomGap, root.edgeMargin)

      x: badge.placed.x
      y: badge.placed.y
      width: root.badgeWidth
      height: root.badgeHeight
      radius: height / 2
      color: Commons.Color.accent

      layer.enabled: true
      layer.effect: MultiEffect {
        shadowEnabled: true
        shadowColor: "black"
        shadowOpacity: 0.3
        shadowBlur: 0.6
        shadowVerticalOffset: Style.space(3)
      }

      Text {
        textFormat: Text.PlainText
        anchors.centerIn: parent
        // md-apple_keyboard_caps, the macOS Caps Lock arrow.
        text: "\u{F0632}"
        font.family: Style.font.family
        font.pixelSize: Style.space(26)
        color: root.iconColor
      }
    }
  }
}
