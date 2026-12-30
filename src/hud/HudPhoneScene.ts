import { Button, Column, Dimension, Navigation, navigationController, phoneShell, resources,
  Scroll, Space, state, Text, timers, UIScene, type UI } from 'rapp'
import { panel, toggle } from './panel'

const full = Dimension.percent(1)
const inset = {left:16, right:16, top:18, bottom:18}
const screen = {width:full, height:full, background:0xff09131e}
const tile = {width:full, padding:inset, background:0xff142534, borderRadius:18}
const control = {width:full, height:48, borderRadius:12}
const body = {width:full, fontSize:16, textColor:0xffe2ecf3}
const note = {width:full, fontSize:14, textColor:0xffb6cbd9}
const title = {width:full, fontSize:19, textColor:0xff70ebc0}
const str = (key:string) => resources.getString('@strings/'+key)

export class HudPhoneScene extends UIScene {
  private nav = navigationController({initialRoute:'intro'})
  private mode = state('')
  private clock = state('')
  private compass = state('')
  private info = state('')
  private calibration = state('')
  private speed = state('')
  private offline = state(true)
  private busy = state(true)
  private blocked = state(true)
  private lastSaved = state('')
  private previous = ''

  protected override onCreate() {
    super.onCreate()
    this.sync()
    this.header()
    const timer = timers.setInterval(() => this.sync(), 400)
    this.container.registerSceneCleanup(() => timers.clearInterval(timer))
    this.container.registerSceneCleanup(phoneShell.onBack(() => {
      if (this.nav.canPop()) this.nav.pop()
    }))
  }

  private header() {
    const back = this.nav.canPop()
    void phoneShell.setPage(str(back ? 'settings' : 'home'),back).catch(() => {})
  }

  private sync() {
    const d = panel.dashboard
    const unit = d?.unit()
    const status = !d ? 'wait' : unit ? 'stop' : !panel.compass ? 'enable' : d.calibration()
    const stamp = d?.savedAt() ?? 0
    const signature = [unit,status,stamp,panel.twelve,panel.loaded,panel.saving,panel.error,panel.compass].join('/')
    if (signature === this.previous) return
    this.previous = signature
    const time = new Date(stamp)
    const two = (v:number) => String(v).padStart(2,'0')
    this.lastSaved.set(stamp ? str('last_saved') + '  ' + time.getFullYear() + '-' +
      two(time.getMonth()+1) + '-' + two(time.getDate()) + ' ' +
      [time.getHours(),time.getMinutes(),time.getSeconds()].map(two).join(':') : '')
    this.mode.set(str(!d ? 'wait' : unit ? 'connected' : 'native'))
    this.clock.set(str(panel.twelve ? 'clock12' : 'clock24'))
    this.compass.set(str(panel.compass ? 'on' : 'off'))
    this.info.set(str(panel.error ? 'fail' : 'prefs'))
    this.busy.set(!panel.loaded || panel.saving)
    this.blocked.set(status !== 'ready' && status !== 'active')
    this.calibration.set(str(status === 'ready' ? 'start' : status === 'active' ? 'cancel' :
      status === 'waiting' ? 'sensor' : status))
    this.offline.set(!unit)
    this.speed.set(unit ? str('speed')+'   ·   '+(unit === 'kmh' ? 'km/h' : 'mph') : str('offline'))
  }

  private changeUnit() {
    const d = panel.dashboard
    const current = d?.unit()
    if (current) d?.switchUnit(current === 'mph' ? 'kmh' : 'mph')
  }

  protected override buildContent(): UI {
    return Navigation({controller:this.nav}, {
      intro: () => this.intro(),
      settings: () => this.settings(),
    }).onEvent('change', () => this.header()).style(screen)
  }

  private intro(): UI {
    return Scroll({axis:'vertical'}, [
      Column({}, [
        Column({}, [
          Text({str: this.mode}).style(title),
          Space(10),
          Text({res: '@strings/auto'}).style(body),
          Space(10),
          Button({labelRes: '@strings/open'}).design({kind:'primary'}).style(control).onClick(() => this.nav.push('settings')),
        ]).style(tile),
        Space(14),
        Column({}, [
          Text({res: '@strings/standalone'}).style(title),
          Space(10),
          Text({res: '@strings/local'}).style(body),
          Space(10),
          Text({res: '@strings/limit'}).style(note),
        ]).style(tile),
        Space(14),
        Column({}, [
          Text({res: '@strings/linked'}).style(title),
          Space(10),
          Text({res: '@strings/remote'}).style(body),
          Space(10),
          Text({res: '@strings/setup'}).style(note),
        ]).style(tile),
        Space(14),
        Column({}, [
          Text({res: '@strings/accuracy'}).style(title),
          Space(10),
          Text({res: '@strings/warning'}).style(body),
        ]).style(tile),
        Space(14),
        Button({labelRes: '@strings/open'}).design({kind:'secondary'}).style(control).onClick(() => this.nav.push('settings')),
      ]).style({width:full, padding:inset}),
    ]).style(screen)
  }

  private settings(): UI {
    return Scroll({axis:'vertical'}, [
      Column({}, [
        Text({str: this.mode}).style(title),
        Space(14),
        Column({}, [
          Text({res: '@strings/standalone'}).style(title),
          Space(10),
          Button({label: this.clock, disabled: this.busy}).design({kind:'secondary'}).style(control).onClick(() => toggle('twelve')),
          Space(10),
          Button({label: this.compass, disabled: this.busy}).design({kind:'secondary'}).style(control).onClick(() => toggle('compass')),
          Space(10),
          Text({str: this.info}).style(note),
        ]).style(tile),
        Space(14),
        Column({}, [
          Text({res: '@strings/linked'}).style(title),
          Space(10),
          Button({label: this.speed, disabled: this.offline}).design({kind:'secondary'}).style(control).onClick(() => this.changeUnit()),
          Space(10),
          Text({res: '@strings/units'}).style(note),
        ]).style(tile),
        Space(14),
        Column({}, [
          Text({res: '@strings/cal'}).style(title),
          Space(10),
          Text({res: '@strings/prep'}).style(body),
          Space(10),
          Text({res: '@strings/step1'}).style(body),
          Space(10),
          Text({res: '@strings/step2'}).style(body),
          Space(10),
          Button({label: this.calibration, disabled: this.blocked}).design({kind:'primary'}).style(control).onClick(() => panel.dashboard?.calibrate()),
          Space(10),
          Text({str:this.lastSaved}).style(note),
          Text({res: '@strings/saved'}).style(note),
          Space(10),
          Text({res: '@strings/missing'}).style(note),
        ]).style(tile),
        Space(14),
        Button({labelRes: '@strings/back'}).design({kind:'secondary'}).style(control).onClick(() => this.nav.pop()),
      ]).style({width:full, padding:inset}),
    ]).style(screen)
  }
}
