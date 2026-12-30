import { panel, type Dashboard } from './panel'
import { appContext, IMUEvent, KeyEvent, TouchEvent, type InputEvent, Column, Custom, PathBuilder, Row, Space, Text, UIScene, performance, state, timers, type UI } from 'rapp'
import { HudLink } from './hudLink'
import { NativeCompass } from './nativeCompass'
import { companionReady, nativeText, applyMessage, createHudState, display, onConnected, onDisconnected, type Display, type HudState } from './hudState'
import { ArrowModel, drawManeuver } from './maneuverArrows'

/**
 * Phase 3 dual-mode HUD (spec FR-005, FR-010–FR-018; contracts/hud-link-v1.1.md; research R9).
 *
 * 540 × 220 canvas, #44FF66 on black, text ≥ 18 px, strokes ≥ 2 px, no fills, no animations, no
 * controls (Phase 1 decision). Fresh phone states select the existing Companion views.
 *
 * - Top line (every view except Standby): time and SIM/TEST on the left, 8-point direction in the
 *   middle, phone icon and battery on the right.
 * - Basic: speed large across the full width, unit under it.
 * - Navigation / Arrived: speed on the left and the maneuver arrow with its distance on the right,
 *   at the same size (owner decision); exit number by the arrow; bottom line with distance left
 *   and ETA, or "Arrived".
 * - Native: local time, approximate magnetic orientation and elapsed session time.
 *
 * Layout switches by changing state-bound widths and texts, as the SDK template does; nodes are
 * never added or removed (only proven methods are used on this Host).
 */

const GREEN = 0x44ff66
const BLACK = 0x000000
const RENDER_MS = 250
const FULL = 508
const HALF = 254
const ARROW = 88
const EXIT_W = 70
/**
 * Hidden guide parts shrink to this size, never to 0: on this Host a 0 × 0 node (Custom above all)
 * fails the first draw with NativeMicroCommandSink status=-4 and leaves the HUD blank.
 */
const HIDDEN = 2

export class SpeedHudScene extends UIScene {
  private readonly compass = new NativeCompass()
  private readonly iconWidth = state(HIDDEN)
  private startedAt = 0
  private nativeSince: number | null = null
  private visible = false
  private disposed = false
  private lastTap = -Infinity
  private readonly timeLine = state('')
  private readonly heading = state('')
  private readonly battery = state('')
  private readonly speed = state('--')
  private readonly unit = state('')
  private readonly speedWidth = state(FULL - HIDDEN)
  private readonly speedSize = state(108)
  private readonly guideWidth = state(HIDDEN)
  private readonly arrowSize = state(HIDDEN)
  private readonly exitWidth = state(HIDDEN)
  private readonly arrow = state(new ArrowModel())
  private readonly next = state('')
  private readonly exit = state('')
  private readonly bottom = state('')

  private hud: HudState = createHudState(performance.now())
  private link: HudLink | null = null
  private firstNative = true
  private last: Display | null = null

  protected override onCreate(): void {
    super.onCreate()
    this.startedAt = performance.now()
    this.hud = createHudState(this.startedAt)
    this.visible = appContext.isSceneVisible('glasses')
    const off = appContext.onSceneVisibilityChanged(event => {
      if (event.target !== 'glasses') return
      this.visible = event.visible
      this.render()
    })
    this.container.registerSceneCleanup(() => {
      this.disposed = true
      off()
      this.compass.setActive(false)
    })
    this.link = new HudLink({
      onConnected: () => { onConnected(this.hud, performance.now()); this.render() },
      onDisconnected: () => { onDisconnected(this.hud, performance.now()); this.render() },
      onMessage: message => {
        const now = performance.now()
        const r = applyMessage(this.hud, message, now)
        if (r.ackSeq !== undefined) this.link?.ack(r.ackSeq, now)
        this.render()
      },
    })
    const dashboard: Dashboard = {
      unit: () => companionReady(this.hud,performance.now()) ? this.hud.unit : null,
      switchUnit: unit => !!dashboard.unit() && !!this.link?.sendCmd({action:'setUnit',unit}),
      calibration: () => this.visible ? this.compass.status() : 'wake',
      savedAt: () => this.compass.savedAt,
      calibrate: () => this.beginCalibration(),
    }
    panel.dashboard = dashboard
    this.container.registerSceneCleanup(() => {
      if (panel.dashboard === dashboard) panel.dashboard = null
    })
    this.link.start()
    const timer = timers.setInterval(() => this.render(), RENDER_MS)
    this.container.registerSceneCleanup(() => timers.clearInterval(timer))
    this.container.registerSceneCleanup(() => this.link?.stop())
    this.render()
  }

  protected override buildContent(): UI {
    return Column({ justify: 'center' }, [
      // Top line: time and markers | direction | phone battery.
      Row({ align: 'center', justify: 'between' }, [
        Text({ str: this.timeLine, align: 'start' }).style({ width: 200, height: 26, fontSize: 20, textColor: GREEN }),
        Text({ str: this.heading, align: 'center' }).style({ width: 96, height: 26, fontSize: 20, textColor: GREEN }),
        Row({ align: 'center', justify: 'end' }, [
          phoneIcon(this.iconWidth),
          Space(6),
          Text({ str: this.battery, align: 'start' }).style({ width: 96, height: 26, fontSize: 20, textColor: GREEN }),
        ]).style({ width: 120, height: 26 }),
      ]).style({ width: FULL, height: 26 }),
      // Body: speed column | guide column (2 px wide outside navigation, never 0).
      Row({ align: 'center', justify: 'start' }, [
        Column({ align: 'center', justify: 'center' }, [
          Text({ str: this.speed, align: 'center' }).style({ width: this.speedWidth, height: 112, fontSize: this.speedSize, textColor: GREEN }),
          Text({ str: this.unit, align: 'center' }).style({ width: this.speedWidth, height: 30, fontSize: 24, textColor: GREEN }),
        ]).style({ width: this.speedWidth, height: 150 }),
        Column({ align: 'center', justify: 'center' }, [
          Row({ align: 'center', justify: 'center' }, [
            Custom({
              bind: this.arrow,
              draw: ({ context, canvas, rect }) => {
                if (!rect || rect.width < 8) return
                drawManeuver(canvas, rect.x + 2, rect.y + 2, Math.min(rect.width, rect.height) - 4, context.action)
              },
            }).style({ width: this.arrowSize, height: this.arrowSize }),
            Text({ str: this.exit, align: 'start' }).style({ width: this.exitWidth, height: 26, fontSize: 20, textColor: GREEN }),
          ]).style({ width: this.guideWidth, height: ARROW + 4 }),
          Text({ str: this.next, align: 'center' }).style({ width: this.guideWidth, height: 48, fontSize: 40, textColor: GREEN }),
        ]).style({ width: this.guideWidth, height: 150 }),
      ]).style({ width: FULL, height: 150 }),
      // Bottom line: distance left and ETA, or a message.
      Text({ str: this.bottom, align: 'center' }).style({ width: FULL, height: 26, fontSize: 20, textColor: GREEN }).onClick(() => this.beginCalibration()),
    ]).style({ width: 540, height: 220, padding: { left: 16, right: 16, top: 6, bottom: 6 }, background: BLACK })
  }

  // ---- render ----

  private beginCalibration() {
    if (!panel.compass || this.disposed || !this.visible || this.nativeSince === null) return
    const now = performance.now()
    if (now - this.lastTap < 800) return
    this.lastTap = now
    this.compass.calibrate(now)
    this.render()
  }

  protected override onInputEvent(e: InputEvent) {
    if (e instanceof IMUEvent) this.compass.sample(e)
    // RayNeo iO reports a temple tap as key 13. Other hosts can deliver a touch.
    if ((e instanceof KeyEvent && e.code === 13 && !e.repeat) ||
        (e instanceof TouchEvent && (e.phase === 'end' || e.legacyClick))) {
      this.beginCalibration()
    }
  }
  private render(): void {
    if (this.disposed) return
    const now = performance.now()
    this.visible = appContext.isSceneVisible('glasses')
    const native = !companionReady(this.hud,now)
    if (native) this.nativeSince ??= now
    else this.nativeSince = null
    // Give a running Companion time to answer before requesting motion permission.
    this.compass.setActive(panel.loaded && panel.compass && this.visible && this.nativeSince !== null && now-this.nativeSince >= 1500)
    if (native) {
      const {clock,trip} = nativeText(this.startedAt,now,new Date(),panel.twelve)
      const {direction,hint} = this.compass.read(now)
      if (this.last || this.firstNative) {
        this.firstNative = false
        this.last = null
        this.iconWidth.set(HIDDEN)
        this.heading.set('')
        this.battery.set('Native')
        this.speedWidth.set(FULL-HIDDEN)
        this.speedSize.set(92)
        this.guideWidth.set(HIDDEN)
        this.arrowSize.set(HIDDEN)
        this.exitWidth.set(HIDDEN)
        this.arrow.update(draft => { draft.action = '' })
        this.next.set('')
        this.exit.set('')
      }
      this.timeLine.set(clock)
      this.speed.set(panel.compass ? direction : '')
      this.unit.set(trip)
      this.bottom.set(panel.compass ? hint : '')
      return
    }
    const d = display(this.hud, now)
    if (this.last && sameDisplay(this.last, d)) return
    this.last = d
    const quiet = d.view === 'standby' || d.view === 'unreachable'
    this.iconWidth.set(quiet ? HIDDEN : 18)
    const guide = d.view === 'navigation' || d.view === 'arrived'

    this.timeLine.set(quiet ? '' : [d.timeText ?? '', d.sim ? 'SIM' : '', d.test ? 'TEST' : ''].filter(Boolean).join('  '))
    this.heading.set(quiet ? '' : d.headingText)
    this.battery.set(quiet ? '' : d.phoneBattery === null ? '--' : `${d.phoneBattery}${d.phoneLow ? ' LOW' : ''}`)

    this.speed.set(quiet ? '' : d.speedText)
    this.unit.set(quiet ? '' : d.unitText)
    this.speedWidth.set(guide ? HALF : FULL - HIDDEN)
    this.speedSize.set(guide ? 80 : 108)
    this.guideWidth.set(guide ? HALF : HIDDEN)
    this.arrowSize.set(guide ? ARROW : HIDDEN)
    this.exitWidth.set(guide ? EXIT_W : HIDDEN)

    const nav = d.nav
    this.arrow.update(draft => { draft.action = guide && nav?.action ? nav.action : '' })
    this.next.set(d.view === 'navigation' ? (nav?.next ?? '') : '')
    this.exit.set(guide && nav?.exit ? `Exit ${nav.exit}` : '')

    if (quiet || d.view === 'arrived') this.bottom.set(d.message ?? '')
    else if (d.view === 'navigation') this.bottom.set([nav?.left ?? '', nav?.eta ? `ETA ${nav.eta}` : ''].filter(Boolean).join('   ·   '))
    else this.bottom.set('')
  }
}

/** Phone outline, 14 × 24, 2 px strokes, no fill (SDK glasses UI guide: icons ≥ 2 px lines). */
function phoneIcon(width: SpeedHudScene['iconWidth']): UI {
  return Custom({
    draw: ({ canvas, rect }) => {
      if (!rect || rect.width < 8) return
      const x = (rect?.x ?? 0) + 1
      const y = (rect?.y ?? 0) + 1
      const paint = { color: GREEN, style: 'stroke' as const, strokeWidth: 2, strokeCap: 'round' as const, strokeJoin: 'round' as const, antiAlias: true }
      const body = new PathBuilder()
        .moveTo(x + 3, y)
        .lineTo(x + 11, y)
        .quadTo(x + 14, y, x + 14, y + 3)
        .lineTo(x + 14, y + 21)
        .quadTo(x + 14, y + 24, x + 11, y + 24)
        .lineTo(x + 3, y + 24)
        .quadTo(x, y + 24, x, y + 21)
        .lineTo(x, y + 3)
        .quadTo(x, y, x + 3, y)
        .build()
      const button = new PathBuilder().moveTo(x + 5, y + 20).lineTo(x + 9, y + 20).build()
      canvas.drawPath(paint, body)
      canvas.drawPath(paint, button)
    },
  }).style({ width, height: 26 })
}

function sameDisplay(a: Display, b: Display): boolean {
  return a.view === b.view && a.speedText === b.speedText && a.unitText === b.unitText &&
    a.timeText === b.timeText && a.headingText === b.headingText &&
    a.phoneBattery === b.phoneBattery && a.phoneLow === b.phoneLow &&
    a.sim === b.sim && a.test === b.test && a.message === b.message &&
    JSON.stringify(a.nav) === JSON.stringify(b.nav)
}
