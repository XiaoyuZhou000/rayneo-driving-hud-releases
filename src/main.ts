import { appContext, logger, timers } from 'rapp'
import { SpeedHudScene } from './hud/SpeedHudScene'
import { HudPhoneScene } from './hud/HudPhoneScene'
import { startScenes } from './startup'

export async function main(argv: string[]) {
  await startScenes({
    runGlasses: () => appContext.runScene(SpeedHudScene, { on: 'glasses' }),
    runPhone: () => appContext.runScene(HudPhoneScene, { on: 'phone' }),
    sleep: ms => timers.promises.setTimeout(ms),
    info: message => logger.info(message),
    warn: message => logger.warn(message),
  })
}