// Thai strings for the "install" area; must have exactly the keys of ./en/install.ts (checked by tsc here and in th/index.ts).
import type enInstall from "../en/install";

const install: Record<keyof typeof enInstall, string> = {
  // Page
  "install.title": "ติดตั้ง IPA",
  "install.description": "แปลงแอป iOS ที่ถอดรหัสแล้วเป็น Mac Catalyst เซ็นชื่อ แล้วเพิ่มเข้าคลังแอปของคุณ",

  // Drop zone
  "install.drop.reading": "กำลังอ่าน {name}…",
  "install.drop.readingHint": "กำลังตรวจสอบสถาปัตยกรรมและการเข้ารหัสของแอป",
  "install.drop.dragging": "ปล่อยเพื่ออ่าน IPA นี้",
  "install.drop.idle": "ลากไฟล์ .ipa มาวางที่นี่",
  "install.drop.hint": "ต้องเป็นไฟล์ที่ถอดรหัสแล้ว: แอปที่โหลดจาก App Store ถูกเข้ารหัสด้วย FairPlay และจะเปิดไม่ได้",
  "install.drop.choose": "เลือกไฟล์…",

  // IPA card
  "install.card.change": "เปลี่ยน…",
  "install.card.clear": "ล้าง",
  "install.card.platform": "แพลตฟอร์ม",
  "install.card.architecture": "สถาปัตยกรรม",
  "install.card.headerSpace": "พื้นที่ส่วนหัว",
  "install.card.bytes": "{count} ไบต์",
  "install.card.encrypted": "เข้ารหัสด้วย FairPlay — ใช้ IPA ที่ถอดรหัสแล้ว",
  "install.card.ready": "พร้อมติดตั้ง",

  // File row
  "install.file.remove": "นำออก",
  "install.file.entitlements": "Entitlements: {name}",

  // Options
  "install.options.title": "ตัวเลือก",
  "install.options.description": "ค่าเริ่มต้นเหมาะกับแอปส่วนใหญ่",
  "install.options.sandbox": "App Sandbox",
  "install.options.sandboxCustom": "กำหนดโดย entitlements แบบกำหนดเองของคุณ",
  "install.options.sandboxDefault": "เก็บข้อมูลของแอปไว้ในคอนเทนเนอร์ของตัวเอง เหมือนบน iOS",
  "install.options.extensions": "เก็บส่วนขยายของแอปไว้",
  "install.options.extensionsHint": "วิดเจ็ตและส่วนขยายการแชร์จะถูกลบตามค่าเริ่มต้น เพราะมักทำให้การเซ็นชื่อล้มเหลว",
  "install.options.titlebar": "ซ่อนแถบชื่อเรื่อง",
  "install.options.titlebarHint": "สำหรับแอปที่ปุ่มด้านบนถูกบังโดยแถบชื่อเรื่องของ Mac",
  "install.options.force": "ติดตั้งแม้จะถูกเข้ารหัส",
  "install.options.forceHint": "แอปจะติดตั้งได้ แต่จะเปิดไม่ได้จนกว่าจะใช้ IPA ที่ถอดรหัสแล้ว",

  // Advanced
  "install.advanced.title": "ขั้นสูง",
  "install.advanced.description":
    "ฝังไลบรารี macOS arm64 ที่สร้างไว้แล้ว (เช่น ส่วนเสริมจับคู่ปุ่ม) หรือเซ็นชื่อด้วย entitlements ของคุณเอง",
  "install.advanced.addDylib": "เพิ่ม .dylib…",
  "install.advanced.addFramework": "เพิ่ม .framework…",
  "install.advanced.entitlements": "ใช้ entitlements แบบกำหนดเอง…",
  "install.advanced.needFramework": "เลือกโฟลเดอร์ .framework",

  // Install button and blockers
  "install.action.install": "ติดตั้ง {name}",
  "install.blocked.arch": "แอปนี้ทำงานบน Apple Silicon ไม่ได้",
  "install.blocked.encrypted": "ต้องใช้ IPA ที่ถอดรหัสแล้ว",

  // Progress
  "install.progress.installing": "กำลังติดตั้ง…",
  "install.progress.installingHint": "แอปส่วนใหญ่ใช้เวลาไม่กี่วินาที",
  "install.progress.done": "ติดตั้งแล้ว",
  "install.progress.doneHint": "แอปอยู่ในคลังแอป, Launchpad และ Spotlight แล้ว",
  "install.progress.failed": "ติดตั้งไม่สำเร็จ",
  "install.progress.failedHint": "ยังไม่มีอะไรถูกติดตั้ง ดูข้อผิดพลาดด้านล่าง",
  "install.progress.starting": "กำลังเริ่ม…",
  "install.progress.hideDetails": "ซ่อนรายละเอียด",
  "install.progress.showDetails.one": "แสดงรายละเอียด ({count} บรรทัด)",
  "install.progress.showDetails.other": "แสดงรายละเอียด ({count} บรรทัด)",

  // Known step headers sent by the backend ("==> <header>")
  "install.step.unpacking": "กำลังแตกไฟล์ IPA",
  "install.step.cleaning": "กำลังล้างข้อมูลในแอป",
  "install.step.converting": "กำลังแปลงไบนารีเป็น Mac Catalyst",
  "install.step.plist": "กำลังอัปเดต Info.plist",
  "install.step.signing": "กำลังเซ็นชื่อ (ad-hoc)",
  "install.step.installing": "กำลังติดตั้ง",
  "install.step.titlebar": "กำลังฝังตัวช่วยแถบชื่อเรื่อง",
  "install.step.injected": "กำลังฝังไลบรารีที่เพิ่มเข้ามา",

  // Done / failed footers
  "install.done.launch": "เปิด {name}",
  "install.done.viewInLibrary": "ดูในคลังแอป",
  "install.done.another": "ติดตั้งอีกแอป",
  "install.failed.back": "กลับไปที่ตัวเลือก",
  "install.failed.chooseAnother": "เลือก IPA อื่น",

  // Toasts
  "install.toast.readFailed": "อ่าน {name} ไม่ได้: {error}",
  "install.toast.busy": "รอให้การติดตั้งปัจจุบันเสร็จก่อน",
  "install.toast.installed": "ติดตั้ง {name} แล้ว",
  "install.toast.installFailed": "ติดตั้ง {name} ไม่สำเร็จ: {error}",

  // Native file dialog filter names
  "install.dialog.ipa": "แอป iOS",
  "install.dialog.dylib": "ไลบรารีไดนามิก",
  "install.dialog.entitlements": "Entitlements",

  // Frontend-side errors (the shared ui components carry no text of their own)
  "errors.unknown": "ข้อผิดพลาดที่ไม่ทราบสาเหตุ",
};
export default install;
