import { createWidget, widget, align, prop } from '@zos/ui'
import { back, replace } from '@zos/router'
import { showToast } from '@zos/interaction'
import {
  getState,
  endCode,
  formatMMSS,
  HAPTICS
} from '../utils/state'

Page({
  state: {
    confirmEnd: false,
    confirmTimer: null
  },

  build() {
    const s = getState()
    let y = 40

    // Header
    createWidget(widget.TEXT, {
      x: 60,
      y: y,
      w: 360,
      h: 40,
      text: '交班時間軸紀錄',
      color: 0x38bdf8,
      text_size: 28,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V
    })
    y += 48

    // Summary Card
    const now = s.active ? Date.now() : (s.endTime || Date.now())
    const totalSec = s.startTime > 0 ? Math.max(0, Math.floor((now - s.startTime) / 1000)) : 0
    const summaryText =
      '總時間 ' + formatMMSS(totalSec) +
      '  |  電擊 ' + s.shockCount + ' 次\n' +
      'EPI ' + s.epiCount + ' 劑  |  AMI ' + s.amiCount + ' 劑' +
      (s.rosc ? '  |  ROSC' : '')

    createWidget(widget.FILL_RECT, {
      x: 40,
      y: y,
      w: 400,
      h: 82,
      radius: 18,
      color: 0x181818
    })

    createWidget(widget.TEXT, {
      x: 50,
      y: y + 6,
      w: 380,
      h: 70,
      text: summaryText,
      color: 0xffffff,
      text_size: 22,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V
    })
    y += 96

    // Action buttons (Back + End Code if active)
    if (s.active) {
      createWidget(widget.BUTTON, {
        x: 40,
        y: y,
        w: 192,
        h: 58,
        radius: 18,
        normal_color: 0x334155,
        press_color: 0x1e293b,
        text: '返回急救',
        text_size: 22,
        color: 0xffffff,
        click_func: () => {
          HAPTICS.tap()
          back()
        }
      })

      const endBtn = createWidget(widget.BUTTON, {
        x: 248,
        y: y,
        w: 192,
        h: 58,
        radius: 18,
        normal_color: 0x991b1b,
        press_color: 0x7f1d1d,
        text: '結束急救',
        text_size: 22,
        color: 0xffffff,
        click_func: () => {
          if (!this.state.confirmEnd) {
            this.state.confirmEnd = true
            HAPTICS.tap()
            endBtn.setProperty(prop.MORE, {
              text: '再按一次確認',
              normal_color: 0xef4444
            })
            showToast({ content: '4秒內再按一次確認結束' })
            this.state.confirmTimer = setTimeout(() => {
              this.state.confirmEnd = false
              try {
                endBtn.setProperty(prop.MORE, {
                  text: '結束急救',
                  normal_color: 0x991b1b
                })
              } catch (e) {}
            }, 4000)
          } else {
            if (this.state.confirmTimer) {
              clearTimeout(this.state.confirmTimer)
              this.state.confirmTimer = null
            }
            endCode(s)
            replace({ url: 'page/index' })
          }
        }
      })
      y += 74
    } else {
      createWidget(widget.BUTTON, {
        x: 110,
        y: y,
        w: 260,
        h: 56,
        radius: 22,
        normal_color: 0x334155,
        press_color: 0x1e293b,
        text: '返回首頁',
        text_size: 22,
        color: 0xffffff,
        click_func: () => {
          HAPTICS.tap()
          back()
        }
      })
      y += 72
    }

    // Event log entries (newest first)
    const logs = s.logs || []
    if (logs.length === 0) {
      createWidget(widget.TEXT, {
        x: 60,
        y: y + 20,
        w: 360,
        h: 44,
        text: '尚無事件紀錄',
        color: 0x888888,
        text_size: 22,
        align_h: align.CENTER_H,
        align_v: align.CENTER_V
      })
      y += 80
    } else {
      const maxItems = Math.min(logs.length, 40)
      for (let i = 0; i < maxItems; i++) {
        const entry = logs[i]
        createWidget(widget.FILL_RECT, {
          x: 34,
          y: y,
          w: 412,
          h: 62,
          radius: 14,
          color: i % 2 === 0 ? 0x141414 : 0x1c1c1c
        })

        createWidget(widget.TEXT, {
          x: 48,
          y: y + 6,
          w: 190,
          h: 22,
          text: entry.clock + '  (+' + entry.elapsed + ')',
          color: 0x38bdf8,
          text_size: 18,
          align_h: align.LEFT,
          align_v: align.CENTER_V
        })

        createWidget(widget.TEXT, {
          x: 48,
          y: y + 30,
          w: 384,
          h: 28,
          text: entry.label,
          color: 0xffffff,
          text_size: 22,
          align_h: align.LEFT,
          align_v: align.CENTER_V
        })
        y += 70
      }
    }

    // Bottom spacer for round display
    createWidget(widget.FILL_RECT, {
      x: 0,
      y: y + 20,
      w: 480,
      h: 70,
      color: 0x000000
    })
  },

  onDestroy() {
    if (this.state.confirmTimer) {
      clearTimeout(this.state.confirmTimer)
      this.state.confirmTimer = null
    }
  }
})
