import { createWidget, widget, align, prop } from '@zos/ui'
import { back } from '@zos/router'
import { showToast } from '@zos/interaction'
import {
  getState,
  addLog,
  saveState,
  FIVE_H_FIVE_T,
  HAPTICS
} from '../utils/state'

const QUICK_EVENTS = [
  { label: 'IV / IO 建立', log: '建立 IV / IO 靜脈路徑', color: 0x0284c7 },
  { label: '氣管插管 ETT', log: '氣管插管 ETT 完成', color: 0x0d9488 },
  { label: '聲門上 SGA', log: '置入 SGA / i-gel', color: 0x0d9488 },
  { label: 'Lidocaine', log: 'Lidocaine 1-1.5mg/kg', color: 0x7c3aed },
  { label: '檢查脈搏/心律', log: '檢查脈搏 / 評估心律', color: 0xb45309 },
  { label: 'ETCO2 確認', log: '確認 ETCO2 波形', color: 0x334155 }
]

Page({
  build() {
    const s = getState()
    let y = 44

    // Title
    createWidget(widget.TEXT, {
      x: 60,
      y: y,
      w: 360,
      h: 40,
      text: '快速處置標記',
      color: 0x38bdf8,
      text_size: 28,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V
    })
    y += 50

    // 2-column grid of quick procedure buttons
    for (let i = 0; i < QUICK_EVENTS.length; i += 2) {
      const left = QUICK_EVENTS[i]
      const right = QUICK_EVENTS[i + 1]

      createWidget(widget.BUTTON, {
        x: 34,
        y: y,
        w: 200,
        h: 64,
        radius: 16,
        normal_color: left.color,
        press_color: 0x1e293b,
        text: left.label,
        text_size: 22,
        color: 0xffffff,
        click_func: () => {
          addLog(s, left.log)
          HAPTICS.tap()
          showToast({ content: '已記錄: ' + left.label })
        }
      })

      if (right) {
        createWidget(widget.BUTTON, {
          x: 246,
          y: y,
          w: 200,
          h: 64,
          radius: 16,
          normal_color: right.color,
          press_color: 0x1e293b,
          text: right.label,
          text_size: 22,
          color: 0xffffff,
          click_func: () => {
            addLog(s, right.log)
            HAPTICS.tap()
            showToast({ content: '已記錄: ' + right.label })
          }
        })
      }
      y += 74
    }

    // 5H 5T section header
    y += 14
    createWidget(widget.TEXT, {
      x: 40,
      y: y,
      w: 400,
      h: 40,
      text: '5H 5T 可逆原因檢核',
      color: 0xfacc15,
      text_size: 26,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V
    })
    y += 48

    FIVE_H_FIVE_T.forEach((item) => {
      const checked = !!s.checked5H5T[item.id]
      const btn = createWidget(widget.BUTTON, {
        x: 40,
        y: y,
        w: 400,
        h: 58,
        radius: 16,
        normal_color: checked ? 0x14532d : 0x1c1c1c,
        press_color: 0x333333,
        text: (checked ? '[✓] ' : '[ ] ') + item.label,
        text_size: 22,
        color: checked ? 0x86efac : 0xe5e5e5,
        click_func: () => {
          const next = !s.checked5H5T[item.id]
          s.checked5H5T[item.id] = next
          saveState(s)
          HAPTICS.tap()
          btn.setProperty(prop.MORE, {
            normal_color: next ? 0x14532d : 0x1c1c1c,
            text: (next ? '[✓] ' : '[ ] ') + item.label,
            color: next ? 0x86efac : 0xe5e5e5
          })
        }
      })
      y += 68
    })

    // Return button at bottom with extra circular padding
    y += 16
    createWidget(widget.BUTTON, {
      x: 110,
      y: y,
      w: 260,
      h: 64,
      radius: 26,
      normal_color: 0x334155,
      press_color: 0x1e293b,
      text: '返回主控台',
      text_size: 24,
      color: 0xffffff,
      click_func: () => {
        HAPTICS.tap()
        back()
      }
    })
    y += 110

    // Bottom spacer so last button clears circular bottom edge
    createWidget(widget.FILL_RECT, {
      x: 0,
      y: y,
      w: 480,
      h: 20,
      color: 0x000000
    })
  }
})
