# Find Match Arena

遠端即時連線 Find Match 找相同對戰網頁 PWA。

## 功能特色

- **上下分屏雙白圓設計**：上下兩塊螢幕各有大圓白色區域放置物件，底部設有防誤觸安全緩衝區，不會按到手機瀏覽器工具列。
- **Firebase 時鐘校正同步**：採用 Firebase Realtime Database（`asia-southeast1` 節點）搭配 `.info/serverTimeOffset` + NTP 多樣本 RTT 校正，讓雙方裝置在同一毫秒拉開遮布並即時判定搶答。
- **每回合 10 題、30 內建物件、每題 19 選 1**：內建 30 個高辨識度向量圖示（家具、動物、星球宇宙、細菌微觀、汽車交通、日常食物），每題抽出 19 個不同物件並讓其中 1 個同時出現在上下兩個白圓中（各 10 個）。
- **自訂去背貼圖工作室**：支援上傳 PNG / JPG / WebP 並於瀏覽器端自動去背、微調容差與邊緣柔化，加入自訂模式對戰並自動同步給對手。
- **即時對手狀態與遮布揭曉動畫**：即時顯示對手選中／選錯狀態，選中瞬間雙方相同圖示同步快速放大高亮並 +1 分，切題時先以遮布覆蓋再由中間往兩邊拉開揭曉。
- **PWA 可安裝 + 6 碼好友碼 + 8 碼備份碼**：支援離線快取與主畫面安裝；提供 6 碼好友碼加好友／線上狀態／邀請對戰，以及 8 碼雲端備份碼跨裝置還原資料與自訂貼圖。

## 線上網址

- Firebase Hosting: https://find-match-arena-tw.web.app
- GitHub Repository: https://github.com/ElliottYu8722/find-match-arena

## 本地開發

```bash
npm install
npm run dev
npm test
npm run build
```
