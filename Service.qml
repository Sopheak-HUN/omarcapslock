import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Wayland
import qs.Commons
import qs.Commons as Commons
import qs.Ui
import "CapsLockModel.js" as CapsLockModel

// Shows a small card beside the mouse cursor whenever Caps Lock turns on or
// off. Neither Hyprland's event socket nor Quickshell reports lock state, and
// a key binding misses layouts that reach Caps Lock another way (both Shifts,
// say), so the state is read from the keyboards' Caps Lock LEDs, which
// Hyprland keeps in step with every keyboard.
Item {
  id: root

  // Tests point this at a fixture root standing in for /sys.
  readonly property string sysRoot: Quickshell.env("OMARCHY_SYS_ROOT") || ""
  readonly property int pollInterval: 150
  readonly property int displayDuration: 1200

  property var ledPaths: []
  // The first reading only records the state, so starting or reloading the
  // shell shows nothing.
  property bool stateKnown: false
  property bool capsOn: false
  property bool opened: false
  property var targetScreen: null
  property point cursor: Qt.point(0, 0)

  readonly property int pad: Style.space(10)
  readonly property int gap: Style.space(8)
  readonly property int cursorOffset: Style.space(18)
  readonly property int edgeMargin: Style.space(8)

  Translations { id: strings; directory: Qt.resolvedUrl("i18n") }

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
    cursorQuery.running = true
  }

  function showAt(cursorJson) {
    var point = null
    try {
      var parsed = JSON.parse(cursorJson)
      if (isFinite(parsed.x) && isFinite(parsed.y)) point = Qt.point(parsed.x, parsed.y)
    } catch (e) {}

    var screens = Quickshell.screens
    var index = point ? CapsLockModel.screenIndexAt(point, screens) : -1
    if (index >= 0) {
      root.targetScreen = screens[index]
      root.cursor = Qt.point(point.x - screens[index].x, point.y - screens[index].y)
    } else {
      // Without a cursor position, let the compositor pick the focused output
      // and sit the card in its middle.
      root.targetScreen = null
      root.cursor = Qt.point(-1, -1)
    }
    root.opened = true
    hideTimer.restart()
  }

  function rescan() {
    if (ledScan.running) ledScan.rescanPending = true
    else ledScan.running = true
  }

  Component.onCompleted: rescan()

  // Keyboards come and go with their LEDs.
  Connections {
    target: Commons.InputDevices
    function onChanged() { root.rescan() }
  }

  Process {
    id: ledScan
    property bool rescanPending: false
    command: ["sh", "-c", "for f in \"$1\"/sys/class/leds/*::capslock/brightness; do printf '%s\\n' \"$f\"; done",
      "capslock-leds", root.sysRoot]
    stdout: StdioCollector {
      onStreamFinished: root.ledPaths = CapsLockModel.ledPaths(text)
    }
    onRunningChanged: {
      if (running || !rescanPending) return
      rescanPending = false
      running = true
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
    id: cursorQuery
    command: ["hyprctl", "cursorpos", "-j"]
    stdout: StdioCollector {
      onStreamFinished: root.showAt(text)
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

    BorderSurface {
      id: card

      readonly property var placed: root.cursor.x < 0
        ? Qt.point(Math.round((panel.width - card.width) / 2), Math.round((panel.height - card.height) / 2))
        : CapsLockModel.placeCard(root.cursor, { width: card.width, height: card.height },
          { width: panel.width, height: panel.height }, root.cursorOffset, root.edgeMargin)

      x: card.placed.x
      y: card.placed.y
      width: card.borderLeft + root.pad + content.implicitWidth + root.pad + card.borderRight
      height: card.borderTop + root.pad + content.implicitHeight + root.pad + card.borderBottom
      color: Util.alpha(Commons.Color.background, 0.97)
      borderSpec: Border.surfaceSpec("popups", "border", Commons.Color.popups.border, Math.max(1, Style.space(2)))
      radius: Style.cornerRadius

      Row {
        id: content
        x: card.borderLeft + root.pad
        y: card.borderTop + root.pad
        spacing: root.gap

        Text {
          textFormat: Text.PlainText
          anchors.verticalCenter: parent.verticalCenter
          // md-caps_lock and md-apple_keyboard_caps
          text: root.capsOn ? "\u{F0A9B}" : "\u{F0632}"
          font.family: Style.font.family
          font.pixelSize: Style.font.title
          color: root.capsOn ? Commons.Color.accent : Commons.Color.popups.text
        }

        Text {
          textFormat: Text.PlainText
          anchors.verticalCenter: parent.verticalCenter
          text: root.capsOn ? strings.t("capsLock.on") : strings.t("capsLock.off")
          font.family: Style.font.family
          font.bold: true
          font.pixelSize: Style.font.body
          color: Commons.Color.popups.text
        }
      }
    }
  }
}
