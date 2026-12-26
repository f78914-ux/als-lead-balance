import { LocalStorage } from '@zos/storage'
import { Vibrator } from '@zos/sensor'

const STORAGE_KEY = 'als_lead_state_v1'
let storageInstance = null
let fallbackState = null

function getStorage() {
  if (!storageInstance) {
    try {
      storageInstance = new LocalStorage()
    } catch (e) {
      storageInstance = null
    }
  }
  return storageInstance
}

let vibratorInstance = null
let activePulseTimers = []

function getVibrator() {
  if (!vibratorInstance) {
    try {
      vibratorInstance = new Vibrator()
    } catch (e) {
      vibratorInstance = null
    }
  }
  return vibratorInstance
}

export function stopVibration() {
  for (let i = 0; i < activePulseTimers.length; i++) {
    clearTimeout(activePulseTimers[i])
  }
  activePulseTimers = []
  const vib = getVibrator()
  if (vib) {
    try {
      vib.stop()
    } catch (e) {}
  }
}

/**
 * Pattern vibration: array of [onMs, offMs, onMs, ...]
 * Works reliably across Zepp OS 3.0 - 4.x without relying on version-specific scene constants.
 */
export function vibratePattern(pattern) {
  stopVibration()
  const vib = getVibrator()
  if (!vib) return

  let offset = 0
  for (let i = 0; i < pattern.length; i++) {
    const dur = pattern[i]
    const isOn = i % 2 === 0
    if (isOn) {
      const startAt = offset
      const stopAt = offset + dur
      activePulseTimers.push(
        setTimeout(() => {
          try {
            vib.start()
          } catch (e) {}
        }, startAt)
      )
      activePulseTimers.push(
        setTimeout(() => {
          try {
            vib.stop()
          } catch (e) {}
        }, stopAt)
      )
    }
    offset += dur
  }
}

export const HAPTICS = {
  tap: () => vibratePattern([55]),
  cprPre: () => vibratePattern([90, 90, 90]),
  cprDue: () => vibratePattern([260, 140, 260]),
  epiDue: () => vibratePattern([320, 120, 320, 120, 320]),
  rosc: () => vibratePattern([140, 80, 140, 80, 280])
}

export const RHYTHMS = ['VF/pVT', 'PEA', 'ASY']

export const FIVE_H_FIVE_T = [
  { id: 'h1', code: 'H1', label: '低血容 Hypovolemia' },
  { id: 'h2', code: 'H2', label: '缺氧 Hypoxia' },
  { id: 'h3', code: 'H3', label: '酸中毒 H+ Acidosis' },
  { id: 'h4', code: 'H4', label: '低/高血鉀 K+' },
  { id: 'h5', code: 'H5', label: '低體溫 Hypothermia' },
  { id: 't1', code: 'T1', label: '張力性氣胸 Tension PTX' },
  { id: 't2', code: 'T2', label: '心包填塞 Tamponade' },
  { id: 't3', code: 'T3', label: '毒素/藥物 Toxins' },
  { id: 't4', code: 'T4', label: '肺栓塞 Pulm Thrombosis' },
  { id: 't5', code: 'T5', label: '冠脈栓塞 Cor Thrombosis' }
]

export function pad2(n) {
  const v = Math.floor(Math.abs(n))
  return v < 10 ? '0' + v : '' + v
}

export function formatMMSS(totalSec) {
  const neg = totalSec < 0
  const s = Math.floor(Math.abs(totalSec))
  const m = Math.floor(s / 60)
  const r = s % 60
  return (neg ? '+' : '') + pad2(m) + ':' + pad2(r)
}

export function formatWallClock(ts) {
  const d = new Date(ts)
  return pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds())
}

function createDefaultState(epiIntervalMin = 3) {
  return {
    active: false,
    rosc: false,
    startTime: 0,
    endTime: 0,
    roscTime: 0,
    cprStartTime: 0,
    cprCycle: 1,
    cprPreAlertedCycle: 0,
    cprDueAlertedCycle: 0,
    epiIntervalMin: epiIntervalMin,
    epiDueBaseTime: 0,
    epiCount: 0,
    epiLastOverdueAlertAt: 0,
    shockCount: 0,
    amiCount: 0,
    rhythmIdx: 0,
    checked5H5T: {},
    logs: []
  }
}

export function saveState(state) {
  try {
    const st = getStorage()
    if (st) {
      st.setItem(STORAGE_KEY, JSON.stringify(state))
    }
  } catch (e) {}
}

export function initState() {
  try {
    const st = getStorage()
    const raw = st ? st.getItem(STORAGE_KEY) : null
    if (raw) {
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
      if (parsed && typeof parsed === 'object') {
        return Object.assign(createDefaultState(parsed.epiIntervalMin || 3), parsed)
      }
    }
  } catch (e) {}
  return createDefaultState(3)
}

function getGlobalBucket() {
  try {
    const app = getApp()
    if (app && app._options && app._options.globalData) {
      return app._options.globalData
    }
    if (app && app.globalData) {
      return app.globalData
    }
  } catch (e) {}
  return null
}

export function getState() {
  const bucket = getGlobalBucket()
  if (bucket) {
    if (!bucket.state) {
      bucket.state = initState()
    }
    return bucket.state
  }
  if (!fallbackState) {
    fallbackState = initState()
  }
  return fallbackState
}

export function addLog(state, label) {
  const now = Date.now()
  const elapsedSec = state.startTime > 0 ? Math.max(0, Math.floor((now - state.startTime) / 1000)) : 0
  state.logs.unshift({
    ts: now,
    clock: formatWallClock(now),
    elapsed: formatMMSS(elapsedSec),
    label: label
  })
  if (state.logs.length > 80) {
    state.logs.length = 80
  }
  saveState(state)
}

export function startCode(state) {
  const now = Date.now()
  const interval = state.epiIntervalMin || 3
  const fresh = createDefaultState(interval)
  Object.assign(state, fresh)
  state.active = true
  state.rosc = false
  state.startTime = now
  state.cprStartTime = now
  state.cprCycle = 1
  state.epiDueBaseTime = now
  state.epiLastOverdueAlertAt = 0
  addLog(state, '開始急救 (ALS啟動)')
  HAPTICS.tap()
}

export function recordEpi(state) {
  if (!state.active) return
  const now = Date.now()
  state.epiCount += 1
  state.epiDueBaseTime = now
  state.epiLastOverdueAlertAt = 0
  addLog(state, 'EPI 1mg #' + state.epiCount)
  HAPTICS.tap()
}

export function recordShock(state) {
  if (!state.active) return
  state.shockCount += 1
  // Shockable rhythm implied
  state.rhythmIdx = 0
  addLog(state, '電擊 Shock #' + state.shockCount)
  HAPTICS.tap()
}

export function recordAmi(state) {
  if (!state.active) return
  if (state.amiCount === 0) {
    state.amiCount = 1
    addLog(state, 'Amiodarone 300mg (#1)')
  } else if (state.amiCount === 1) {
    state.amiCount = 2
    addLog(state, 'Amiodarone 150mg (#2)')
  } else {
    state.amiCount += 1
    addLog(state, 'Amiodarone 150mg (#' + state.amiCount + ')')
  }
  HAPTICS.tap()
}

export function resetCprCycle(state, isAuto = false) {
  if (!state.active) return
  const now = Date.now()
  state.cprCycle += 1
  state.cprStartTime = now
  if (!isAuto) {
    addLog(state, '換手 / 評估心律 (C' + state.cprCycle + ')')
    HAPTICS.tap()
  }
}

export function cycleRhythm(state) {
  if (!state.active) return
  state.rhythmIdx = (state.rhythmIdx + 1) % RHYTHMS.length
  addLog(state, '心律: ' + RHYTHMS[state.rhythmIdx])
  HAPTICS.tap()
}

export function toggleRosc(state) {
  if (!state.active) return
  const now = Date.now()
  if (!state.rosc) {
    state.rosc = true
    state.roscTime = now
    addLog(state, 'ROSC 恢復自發循環')
    HAPTICS.rosc()
  } else {
    state.rosc = false
    state.cprStartTime = now
    state.cprCycle += 1
    state.epiDueBaseTime = now
    state.epiLastOverdueAlertAt = 0
    addLog(state, '再發心跳停止 (重啟CPR)')
    HAPTICS.cprDue()
  }
}

export function endCode(state) {
  if (!state.active) return
  state.endTime = Date.now()
  addLog(state, '結束急救記錄')
  state.active = false
  state.rosc = false
  saveState(state)
  stopVibration()
  HAPTICS.tap()
}

export function setEpiInterval(state, minutes) {
  state.epiIntervalMin = minutes
  saveState(state)
  HAPTICS.tap()
}
