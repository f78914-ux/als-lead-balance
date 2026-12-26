import { createWidget, widget, align, prop } from '@zos/ui'
import { push, replace } from '@zos/router'
import {
  setPageBrightTime,
  pauseDropWristScreenOff,
  pausePalmScreenOff,
  setWakeUpRelaunch
} from '@zos/display'
import { onGesture, offGesture, GESTURE_RIGHT, showToast } from '@zos/interaction'
import {
  getState,
  startCode,
  recordEpi,
  recordShock,
  recordAmi,
  resetCprCycle,
  cycleRhythm,
  toggleRosc,
  setEpiInterval,
  formatMMSS,
  RHYTHMS,
  HAPTICS,
  stopVibration
} from '../utils/state'

const CPR_CYCLE_SEC = 120
const CPR_PRE_ALERT_SEC = 15

Page({
  state: {
    timer: null,
    keepAliveCounter: 0,
    flashToggle: false,
    widgets: {}
  },

  onInit() {
    this.enableKeepAwake()
  },

  enableKeepAwake() {
    try {
      setWakeUpRelaunch({ relaunch: true })
    } catch (e) {}
    try {
      setPageBrightTime({ brightTime: 2147483000 })
    } catch (e) {}
    try {
      pauseDropWristScreenOff({ duration: 3600000 })
    } catch (e) {}
    try {
      pausePalmScreenOff({ duration: 3600000 })
    } catch (e) {}
  },

  build() {
    try {
      const s = getState()
      this.setupGestureGuard()

      if (!s.active) {
        this.buildIdleUI(s)
      } else {
        this.buildActiveUI(s)
        this.startTickLoop()
      }
    } catch (e) {
      createWidget(widget.TEXT, {
        x: 40,
        y: 160,
        w: 400,
        h: 160,
        text: 'ERR: ' + String(e && e.message ? e.message : e),
        color: 0xff5555,
        text_size: 24,
        align_h: align.CENTER_H,
        align_v: align.CENTER_V
      })
    }
  },

  setupGestureGuard() {
    try {
      offGesture()
    } catch (e) {}
    try {
      onGesture({
        callback: (event) => {
          const s = getState()
          if (event === GESTURE_RIGHT && s.active) {
            showToast({ content: '急救進行中，請至「紀錄/結束」關閉' })
            return true
          }
          return false
        }
      })
    } catch (e) {}
  },

  buildIdleUI(s) {
    // Pure black background
    createWidget(widget.FILL_RECT, {
      x: 0,
      y: 0,
      w: 480,
      h: 480,
      color: 0x000000
    })

    // Header badge
    createWidget(widget.TEXT, {
      x: 80,
      y: 38,
      w: 320,
      h: 40,
      text: 'ALS 急救領隊',
      color: 0xffffff,
      text_size: 34,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V
    })

    createWidget(widget.TEXT, {
      x: 90,
      y: 78,
      w: 300,
      h: 28,
      text: 'EMTP TEAM LEAD',
      color: 0x38bdf8,
      text_size: 20,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V
    })

    // EPI interval selector label
    createWidget(widget.TEXT, {
      x: 80,
      y: 116,
      w: 320,
      h: 28,
      text: 'EPI 腎上腺素提醒間隔',
      color: 0xaaaaaa,
      text_size: 20,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V
    })

    const intervals = [3, 4, 5]
    const btnW = 104
    const gap = 14
    const startX = 240 - (btnW * 3 + gap * 2) / 2
    this.state.widgets.intervalBtns = []

    intervals.forEach((min, idx) => {
      const selected = s.epiIntervalMin === min
      const btn = createWidget(widget.BUTTON, {
        x: startX + idx * (btnW + gap),
        y: 150,
        w: btnW,
        h: 52,
        radius: 16,
        normal_color: selected ? 0x0284c7 : 0x262626,
        press_color: 0x0369a1,
        text: min + ' 分鐘',
        text_size: 22,
        color: 0xffffff,
        click_func: () => {
          setEpiInterval(s, min)
          this.state.widgets.intervalBtns.forEach((b, j) => {
            b.setProperty(prop.MORE, {
              normal_color: intervals[j] === min ? 0x0284c7 : 0x262626
            })
          })
        }
      })
      this.state.widgets.intervalBtns.push(btn)
    })

    // Main START CODE button
    createWidget(widget.BUTTON, {
      x: 70,
      y: 222,
      w: 340,
      h: 120,
      radius: 30,
      normal_color: 0xdc2626,
      press_color: 0x991b1b,
      text: '開始急救\nSTART CODE',
      text_size: 32,
      color: 0xffffff,
      click_func: () => {
        startCode(s)
        replace({ url: 'page/index' })
      }
    })

    // Last log button
    const hasLog = s.logs && s.logs.length > 0
    createWidget(widget.BUTTON, {
      x: 115,
      y: 364,
      w: 250,
      h: 56,
      radius: 24,
      normal_color: hasLog ? 0x262626 : 0x171717,
      press_color: 0x404040,
      text: hasLog ? '上次急救紀錄 (' + s.logs.length + ')' : '尚無歷史紀錄',
      text_size: 22,
      color: hasLog ? 0xe5e5e5 : 0x666666,
      click_func: () => {
        if (hasLog) {
          HAPTICS.tap()
          push({ url: 'page/log' })
        }
      }
    })
  },

  buildActiveUI(s) {
    const w = this.state.widgets

    // Pure black background
    createWidget(widget.FILL_RECT, {
      x: 0,
      y: 0,
      w: 480,
      h: 480,
      color: 0x000000
    })

    // Top status: Total Time + Cycle + Rhythm pill
    w.totalTimeText = createWidget(widget.TEXT, {
      x: 96,
      y: 26,
      w: 118,
      h: 40,
      text: '00:00',
      color: 0xffffff,
      text_size: 32,
      align_h: align.LEFT,
      align_v: align.CENTER_V
    })

    w.cycleText = createWidget(widget.TEXT, {
      x: 214,
      y: 28,
      w: 58,
      h: 36,
      text: 'C' + s.cprCycle,
      color: 0x38bdf8,
      text_size: 24,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V
    })

    w.rhythmBtn = createWidget(widget.BUTTON, {
      x: 276,
      y: 26,
      w: 112,
      h: 40,
      radius: 14,
      normal_color: 0x422006,
      press_color: 0x713f12,
      text: RHYTHMS[s.rhythmIdx] || 'VF/pVT',
      text_size: 22,
      color: 0xfacc15,
      click_func: () => {
        cycleRhythm(s)
        this.refreshUI()
      }
    })

    // Smart Alert Banner
    w.bannerBg = createWidget(widget.FILL_RECT, {
      x: 64,
      y: 72,
      w: 352,
      h: 34,
      radius: 12,
      color: 0x171717
    })

    w.bannerText = createWidget(widget.TEXT, {
      x: 68,
      y: 72,
      w: 344,
      h: 34,
      text: 'CPR 壓胸進行中',
      color: 0xe5e5e5,
      text_size: 20,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V
    })

    // Left Countdown Card: CPR 2:00 (tappable to reset cycle / swap)
    w.cprCardBg = createWidget(widget.FILL_RECT, {
      x: 32,
      y: 112,
      w: 202,
      h: 108,
      radius: 18,
      color: 0x181818
    })

    w.cprTitle = createWidget(widget.TEXT, {
      x: 38,
      y: 118,
      w: 190,
      h: 26,
      text: 'CPR 換手/心律',
      color: 0x38bdf8,
      text_size: 20,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V
    })

    w.cprTimerText = createWidget(widget.TEXT, {
      x: 38,
      y: 144,
      w: 190,
      h: 48,
      text: '02:00',
      color: 0xffffff,
      text_size: 44,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V
    })

    w.cprSubText = createWidget(widget.TEXT, {
      x: 38,
      y: 192,
      w: 190,
      h: 24,
      text: '點擊重置 2:00',
      color: 0x888888,
      text_size: 16,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V
    })

    // Transparent tap overlay for CPR card
    createWidget(widget.BUTTON, {
      x: 32,
      y: 112,
      w: 202,
      h: 108,
      radius: 18,
      normal_color: 0x000000,
      press_color: 0x262626,
      text: '',
      alpha: 0,
      click_func: () => {
        if (!s.rosc) {
          resetCprCycle(s, false)
          this.refreshUI()
        }
      }
    })

    // Right Countdown Card: EPI 3-5 min
    w.epiCardBg = createWidget(widget.FILL_RECT, {
      x: 246,
      y: 112,
      w: 202,
      h: 108,
      radius: 18,
      color: 0x181818
    })

    w.epiTitle = createWidget(widget.TEXT, {
      x: 252,
      y: 118,
      w: 190,
      h: 26,
      text: 'EPI 給藥倒數',
      color: 0xf87171,
      text_size: 20,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V
    })

    w.epiTimerText = createWidget(widget.TEXT, {
      x: 252,
      y: 144,
      w: 190,
      h: 48,
      text: formatMMSS(s.epiIntervalMin * 60),
      color: 0xffffff,
      text_size: 44,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V
    })

    w.epiSubText = createWidget(widget.TEXT, {
      x: 252,
      y: 192,
      w: 190,
      h: 24,
      text: '間隔 ' + s.epiIntervalMin + ' 分鐘',
      color: 0x888888,
      text_size: 16,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V
    })

    // Primary Action Row: Big EPI 1mg & Big SHOCK
    w.epiBtn = createWidget(widget.BUTTON, {
      x: 28,
      y: 228,
      w: 206,
      h: 106,
      radius: 22,
      normal_color: 0xb91c1c,
      press_color: 0x7f1d1d,
      text: 'EPI 1mg\n已給 0 次',
      text_size: 26,
      color: 0xffffff,
      click_func: () => {
        recordEpi(s)
        this.refreshUI()
      }
    })

    w.shockBtn = createWidget(widget.BUTTON, {
      x: 246,
      y: 228,
      w: 206,
      h: 106,
      radius: 22,
      normal_color: 0xd97706,
      press_color: 0x92400e,
      text: '電擊 SHOCK\n已電 0 次',
      text_size: 26,
      color: 0xffffff,
      click_func: () => {
        recordShock(s)
        this.refreshUI()
      }
    })

    // Secondary Action Row: AMI | ROSC | Tools/5H5T
    w.amiBtn = createWidget(widget.BUTTON, {
      x: 56,
      y: 344,
      w: 118,
      h: 60,
      radius: 16,
      normal_color: 0x6d28d9,
      press_color: 0x4c1d95,
      text: 'AMI 300',
      text_size: 22,
      color: 0xffffff,
      click_func: () => {
        recordAmi(s)
        this.refreshUI()
      }
    })

    w.roscBtn = createWidget(widget.BUTTON, {
      x: 181,
      y: 344,
      w: 118,
      h: 60,
      radius: 16,
      normal_color: 0x15803d,
      press_color: 0x14532d,
      text: 'ROSC',
      text_size: 22,
      color: 0xffffff,
      click_func: () => {
        toggleRosc(s)
        this.refreshUI()
      }
    })

    w.toolsBtn = createWidget(widget.BUTTON, {
      x: 306,
      y: 344,
      w: 118,
      h: 60,
      radius: 16,
      normal_color: 0x334155,
      press_color: 0x1e293b,
      text: '處置/5H',
      text_size: 22,
      color: 0xffffff,
      click_func: () => {
        HAPTICS.tap()
        push({ url: 'page/tools' })
      }
    })

    // Bottom Footer: Log & End
    createWidget(widget.BUTTON, {
      x: 136,
      y: 412,
      w: 208,
      h: 44,
      radius: 22,
      normal_color: 0x262626,
      press_color: 0x404040,
      text: '紀錄 / 結束',
      text_size: 21,
      color: 0xe5e5e5,
      click_func: () => {
        HAPTICS.tap()
        push({ url: 'page/log' })
      }
    })

    this.refreshUI()
  },

  startTickLoop() {
    if (this.state.timer) {
      clearInterval(this.state.timer)
    }
    this.state.timer = setInterval(() => {
      this.state.flashToggle = !this.state.flashToggle
      this.state.keepAliveCounter += 1
      if (this.state.keepAliveCounter % 30 === 0) {
        this.enableKeepAwake()
      }
      this.refreshUI()
    }, 1000)
  },

  refreshUI() {
    const s = getState()
    if (!s.active) return
    const w = this.state.widgets
    if (!w.totalTimeText) return

    const now = Date.now()
    const totalSec = Math.max(0, Math.floor((now - s.startTime) / 1000))
    w.totalTimeText.setProperty(prop.TEXT, formatMMSS(totalSec))
    w.cycleText.setProperty(prop.TEXT, s.rosc ? 'ROSC' : 'C' + s.cprCycle)
    w.cycleText.setProperty(prop.COLOR, s.rosc ? 0x4ade80 : 0x38bdf8)

    // Rhythm pill
    const rName = RHYTHMS[s.rhythmIdx] || 'VF/pVT'
    const rColor = s.rhythmIdx === 0 ? 0xfacc15 : s.rhythmIdx === 1 ? 0x38bdf8 : 0xcccccc
    w.rhythmBtn.setProperty(prop.MORE, {
      text: rName,
      color: rColor
    })

    // EPI & Shock & AMI & ROSC button labels
    w.shockBtn.setProperty(prop.TEXT, '電擊 SHOCK\n已電 ' + s.shockCount + ' 次')

    let amiLabel = 'AMI 300'
    let amiBg = 0x6d28d9
    if (s.amiCount === 1) {
      amiLabel = 'AMI 150'
    } else if (s.amiCount >= 2) {
      amiLabel = 'AMI x' + s.amiCount
      amiBg = 0x3b0764
    }
    // Highlight AMI if Shock >= 3 and AMI not yet given (or Shock >= 5 and AMI == 1)
    const needAmi1 = !s.rosc && s.shockCount >= 3 && s.amiCount === 0
    const needAmi2 = !s.rosc && s.shockCount >= 5 && s.amiCount === 1
    if (needAmi1 || needAmi2) {
      amiBg = this.state.flashToggle ? 0x9333ea : 0x581c87
    }
    w.amiBtn.setProperty(prop.MORE, {
      text: amiLabel,
      normal_color: amiBg
    })

    w.roscBtn.setProperty(prop.MORE, {
      text: s.rosc ? '再發CA' : 'ROSC',
      normal_color: s.rosc ? 0xb45309 : 0x15803d
    })

    if (s.rosc) {
      const roscSec = Math.max(0, Math.floor((now - s.roscTime) / 1000))
      w.cprTitle.setProperty(prop.TEXT, 'ROSC 維持')
      w.cprTimerText.setProperty(prop.MORE, { text: formatMMSS(roscSec), color: 0x4ade80 })
      w.cprCardBg.setProperty(prop.COLOR, 0x052e16)
      w.cprSubText.setProperty(prop.TEXT, '監測 SpO2 / BP')

      w.epiTitle.setProperty(prop.TEXT, 'EPI 暫停')
      w.epiTimerText.setProperty(prop.MORE, { text: '--:--', color: 0x888888 })
      w.epiCardBg.setProperty(prop.COLOR, 0x181818)
      w.epiSubText.setProperty(prop.TEXT, '已給 ' + s.epiCount + ' 次')

      w.epiBtn.setProperty(prop.MORE, {
        text: 'EPI 1mg\n已給 ' + s.epiCount + ' 次',
        normal_color: 0x450a0a
      })

      w.bannerBg.setProperty(prop.COLOR, 0x14532d)
      w.bannerText.setProperty(prop.MORE, {
        text: 'ROSC 監測 12導程 / 血壓 / SpO2',
        color: 0x86efac
      })
      return
    }

    // Active CPR 2:00 timer
    const cprElapsed = Math.floor((now - s.cprStartTime) / 1000)
    const cprRem = CPR_CYCLE_SEC - cprElapsed

    if (cprRem <= CPR_PRE_ALERT_SEC && cprRem > 0 && s.cprPreAlertedCycle < s.cprCycle) {
      s.cprPreAlertedCycle = s.cprCycle
      HAPTICS.cprPre()
    }
    if (cprRem <= 0 && s.cprDueAlertedCycle < s.cprCycle) {
      s.cprDueAlertedCycle = s.cprCycle
      HAPTICS.cprDue()
    }

    w.cprTitle.setProperty(prop.TEXT, 'CPR 換手/心律')
    w.cprSubText.setProperty(prop.TEXT, cprRem <= 0 ? '點擊進入下一輪' : '點擊重置 2:00')

    if (cprRem <= 0) {
      w.cprCardBg.setProperty(prop.COLOR, this.state.flashToggle ? 0x0284c7 : 0x0c4a6e)
      w.cprTimerText.setProperty(prop.MORE, { text: formatMMSS(cprRem), color: 0xffffff })
    } else if (cprRem <= CPR_PRE_ALERT_SEC) {
      w.cprCardBg.setProperty(prop.COLOR, 0x422006)
      w.cprTimerText.setProperty(prop.MORE, { text: formatMMSS(cprRem), color: 0xfacc15 })
    } else {
      w.cprCardBg.setProperty(prop.COLOR, 0x181818)
      w.cprTimerText.setProperty(prop.MORE, { text: formatMMSS(cprRem), color: 0xffffff })
    }

    // Active EPI timer
    // In non-shockable (PEA/ASY) before 1st EPI, remind immediately; otherwise count down epiIntervalMin
    const epiTargetSec = s.epiCount === 0 && s.rhythmIdx !== 0 ? 0 : s.epiIntervalMin * 60
    const epiElapsed = Math.floor((now - s.epiDueBaseTime) / 1000)
    const epiRem = epiTargetSec - epiElapsed
    const epiDue = epiRem <= 0

    if (epiDue) {
      if (now - s.epiLastOverdueAlertAt >= 25000) {
        s.epiLastOverdueAlertAt = now
        HAPTICS.epiDue()
      }
      w.epiCardBg.setProperty(prop.COLOR, this.state.flashToggle ? 0x991b1b : 0x450a0a)
      w.epiTimerText.setProperty(prop.MORE, {
        text: epiRem === 0 ? '00:00' : formatMMSS(epiRem),
        color: 0xffffff
      })
      w.epiTitle.setProperty(prop.TEXT, 'EPI 到期！')
      w.epiSubText.setProperty(prop.TEXT, '請立即給 1mg')
      w.epiBtn.setProperty(prop.MORE, {
        text: 'EPI 1mg 給藥!\n已給 ' + s.epiCount + ' 次',
        normal_color: this.state.flashToggle ? 0xef4444 : 0xb91c1c
      })
    } else {
      w.epiCardBg.setProperty(prop.COLOR, 0x181818)
      w.epiTimerText.setProperty(prop.MORE, { text: formatMMSS(epiRem), color: 0xffffff })
      w.epiTitle.setProperty(prop.TEXT, 'EPI 給藥倒數')
      w.epiSubText.setProperty(prop.TEXT, '間隔 ' + s.epiIntervalMin + ' 分鐘')
      w.epiBtn.setProperty(prop.MORE, {
        text: 'EPI 1mg\n已給 ' + s.epiCount + ' 次',
        normal_color: 0xb91c1c
      })
    }

    // Smart Team Lead Banner Priority
    let bannerMsg = '高品質 CPR • 速率 100-120'
    let bannerBg = 0x181818
    let bannerColor = 0xd4d4d4

    if (epiDue) {
      bannerMsg = 'EPI 1mg 到期！立即 IV/IO 給藥'
      bannerBg = this.state.flashToggle ? 0x991b1b : 0x450a0a
      bannerColor = 0xffffff
    } else if (cprRem <= 0) {
      bannerMsg = '2分鐘到！換手壓胸 & 評估心律'
      bannerBg = this.state.flashToggle ? 0x0369a1 : 0x0c4a6e
      bannerColor = 0xffffff
    } else if (cprRem <= CPR_PRE_ALERT_SEC) {
      bannerMsg = cprRem + '秒後換手 • 預備充電/評估'
      bannerBg = 0x713f12
      bannerColor = 0xfef08a
    } else if (needAmi1) {
      bannerMsg = '已電3次 → 準備 Amiodarone 300mg'
      bannerBg = 0x581c87
      bannerColor = 0xe9d5ff
    } else if (needAmi2) {
      bannerMsg = '已電5次 → 準備 Amiodarone 150mg'
      bannerBg = 0x581c87
      bannerColor = 0xe9d5ff
    } else if (s.shockCount >= 2 && s.epiCount === 0) {
      bannerMsg = '已電2次 → 可給第1劑 EPI 1mg'
      bannerBg = 0x7f1d1d
      bannerColor = 0xfecaca
    }

    w.bannerBg.setProperty(prop.COLOR, bannerBg)
    w.bannerText.setProperty(prop.MORE, { text: bannerMsg, color: bannerColor })
  },

  onDestroy() {
    if (this.state.timer) {
      clearInterval(this.state.timer)
      this.state.timer = null
    }
    try {
      offGesture()
    } catch (e) {}
    stopVibration()
  }
})
