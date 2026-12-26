# ALS 急救領隊助手 (ALS Lead) — Amazfit Balance

專為 **EMTP 高級救護技術員 / 急救團隊領隊 (Team Lead)** 設計的 **Amazfit Balance (Zepp OS 3.0+)** 離線急救計時與給藥提醒小工具。

> **免責聲明**：本工具僅作為急救現場計時與紀錄輔助，實際醫療處置與給藥劑量請依現行 AHA ACLS 指引及各縣市消防局/醫療指導醫師規範執行。

---

## 📲 掃描 QR Code 直接安裝到手錶

請使用手機 **Zepp App 開發者模式** 掃描下方 QR Code，即可直接下載安裝至 **Amazfit Balance**：

<p align="center">
  <img src="docs/install-qr.png" alt="Zepp OS Install QR Code" width="280" />
</p>

`zpkd1://raw.githubusercontent.com/f78914-ux/als-lead-balance/main/dist/als-lead-balance-preview-v2.zpk`

### 安裝步驟（首次需開啟 Zepp App 開發者模式）
1. 開啟手機 **Zepp App** → **個人檔案 (Profile)** → **設定 (Settings)** → **關於 (About)**。
2. 連續點擊 **Zepp 圖示 7 次**，直到畫面提示「已開啟開發者模式」。
3. 返回 **裝置 (Amazfit Balance)** 頁面，滑到底部點選 **開發者模式 (Developer Mode)**。
4. 點選 **小程序 (Mini Program)** → 右上角 **「+」掃描 (Scan)**。
5. 對準上方 QR Code 掃描並點擊安裝，完成後即可在手錶應用程式列表中看到 **ALS急救領隊 (ALS Lead)**。

> 若遇到 Zepp App 版本限制無法直接下載外部 `zpkd1://` 連結，也可下載本專案後於電腦執行 `npm i -g @zeppos/zeus-cli && zeus preview --target "Amazfit Balance"` 產生官方即時預覽 QR Code 安裝。

---

## 🚑 專為 EMTP Team Lead 設計的核心功能

### 1. 主控台（單頁零捲動、戴手套好按）
- **總急救時間 (`MM:SS`)** + **CPR 循環次數 (`C1, C2...`)** + **即時心律切換 (`VF/pVT` / `PEA` / `ASY`)**
- **CPR 2 分鐘循環倒數**：
  - 剩餘 **15 秒 (1:45)**：短促雙震動 + 黃色預警（提醒準備換手 / 預備充電）
  - 抵達 **00:00 (2:00)**：強烈雙震動 + 藍色閃爍提示（換手 & 評估心律），點擊卡片即刻重置下一輪並自動寫入紀錄
- **Epinephrine 腎上腺素 1mg 給藥倒數**：
  - 啟動前可一鍵選擇 **3 分鐘 / 4 分鐘 / 5 分鐘** 提醒間隔（預設 3 分鐘）
  - 切換為不可電擊心律 (`PEA` / `ASY`) 且尚未給第 1 劑時，立即提示給藥
  - 到期後 **三連強震**（與 CPR 震動節奏明顯區隔）+ 紅色閃爍超時累計 (`+MM:SS`)，每 25 秒補震直到按下 **EPI 1mg**
- **電擊 (SHOCK) & 抗心律不整藥 (Amiodarone) 智慧提示**：
  - 第 2 次電擊後若尚未給 EPI → 橫幅提示可給第 1 劑 EPI 1mg
  - 第 3 次電擊後 → 自動閃爍提示準備 **AMI 300mg**
  - 第 5 次電擊後 → 自動閃爍提示準備 **AMI 150mg**
  - **AMI 按鈕**會隨劑次自動切換顯示 `AMI 300` → `AMI 150`
- **ROSC 一鍵切換**：
  - 暫停 CPR/EPI 警報、開始計算 ROSC 維持時間，橫幅轉為 Post-ROSC 監測提醒；若再發心跳停止可一鍵「再發CA」無縫重啟急救計時

### 2. 現場防誤觸與螢幕常亮
- 急救進行中自動啟用 **螢幕常亮**、**暫停放腕熄屏**、**暫停蓋掌熄屏**、**喚醒自動回到 App**
- 啟用 **右滑防誤退鎖定**（避免戴手套操作或壓胸時不小心滑出程式），結束急救需進入「紀錄 / 結束」並於 4 秒內 **二次確認**

### 3. 快速處置標記 & 5H 5T 檢核表 (`處置/5H`)
- 一鍵紀錄時間戳：`IV / IO 建立`、`氣管插管 ETT`、`聲門上 SGA`、`Lidocaine`、`檢查脈搏/心律`、`ETCO2 確認`
- 內建 **5H 5T 可逆原因互動檢核表**，點擊即可打勾標記已排除/評估項目

### 4. 醫院交班時間軸 (`紀錄 / 結束`)
- 完整保存 **絕對牆上時間 (`HH:MM:SS`)** 與 **經過時間 (`+MM:SS`)**
- 資料持久化儲存於手錶本機 (`LocalStorage`)，結束急救或關閉 App 後仍可從首頁點選「上次急救紀錄」對照交班與填寫救護紀錄表 (ePCR)

---

## 🛠️ 支援裝置與開發建置

- **目標裝置**：Amazfit Balance（涵蓋 `8519936` / `8519937` / `8519939`，台灣/國際/陸版全相容，480×480 圓形 AMOLED，Zepp OS 3.0+）
- **自行編譯**：
  ```bash
  npm install -g @zeppos/zeus-cli
  zeus build --target "Amazfit Balance"
  ```
