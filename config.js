/**
 * ASB Accounting System — Cloud Configuration
 *
 * ขั้นตอนการตั้งค่า:
 * 1. สร้าง Google Sheets ใหม่ → copy URL เช่น
 *    https://docs.google.com/spreadsheets/d/ABC123.../edit
 *    SPREADSHEET_ID = "ABC123..."
 *
 * 2. เปิด Extensions → Apps Script → วาง Code.gs → Deploy
 *    → Copy Web App URL → วางใน GAS_URL ด้านล่าง
 *
 * 3. อัปโหลด ASB-Web ขึ้น GitHub Pages → เสร็จ!
 */

const GAS_URL = 'https://script.google.com/macros/s/AKfycbzeDZa6v9WhWmr5TzyBZ6SZBVqGSdIUHnoVsEp1xDo0Itfhy-XipAucBQUtiFlaauH_nw/exec';
const SPREADSHEET_URL = 'https://docs.google.com/spreadsheets/d/1IqcIrd22u7Blyp3zlg0lngRMDjb68j-hqgYEKtPva8g/edit';

// Auto-detect: ถ้า GAS_URL ว่างเปล่า ใช้ localStorage แทน (Offline Mode)
const USE_CLOUD = GAS_URL.trim() !== '';
