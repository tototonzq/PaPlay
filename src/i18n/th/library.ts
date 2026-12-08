// Thai strings for the "library" area; must have exactly the keys of ./en/library.ts (checked by tsc in th/index.ts).
import type en from "../en/library";

const library: Record<keyof typeof en, string> = {
  // Library page
  "library.title": "คลังแอป",
  "library.count.one": "ติดตั้งแอป iOS 1 แอปบน Mac เครื่องนี้",
  "library.count.other": "ติดตั้งแอป iOS {count} แอปบน Mac เครื่องนี้",
  "library.installIpa": "ติดตั้ง IPA",
  "library.launchApp": "เปิด {name}",
  "library.empty.title": "ยังไม่มีแอป",
  "library.empty.description": "ติดตั้งไฟล์ .ipa ที่ถอดรหัสแล้ว แอปจะแสดงที่นี่ รวมถึงใน Launchpad และ Spotlight",
  "library.empty.choose": "เลือกไฟล์ IPA…",

  // App detail page and right-click menu
  "library.action.launch": "เปิดแอป",
  "library.action.showInFinder": "แสดงใน Finder",
  "library.action.settings": "ตั้งค่า…",
  "library.action.remove": "ลบ…",
  "library.detail.version": "เวอร์ชัน {version} · {bundleId}",
  "library.detail.section": "รายละเอียด",
  "library.detail.location": "ตำแหน่ง",
  "library.detail.savedData": "ข้อมูลที่บันทึก",
  "library.detail.savedData.none": "ยังไม่ถูกสร้าง — ยังไม่เคยเปิดแอปนี้",
  "library.detail.bundleId": "Bundle ID",
  "library.detail.versionLabel": "เวอร์ชัน",
  "library.cli.title": "บรรทัดคำสั่ง",
  "library.cli.description": "เปิดแอปเดียวกันนี้จาก Terminal",

  // Remove dialog
  "library.remove.title": "ลบ {name} ไหม?",
  "library.remove.description": "แอปจะถูกลบออกจาก {path} คุณติดตั้งใหม่ได้จากไฟล์ IPA",
  "library.remove.alsoData": "ลบข้อมูลที่บันทึกด้วย",
  "library.remove.cancel": "ยกเลิก",
  "library.remove.confirm": "ลบแอป",
  "library.remove.confirmWithData": "ลบแอปและข้อมูล",

  // Per-app settings dialog
  "library.settings.title": "ตั้งค่า {name}",
  "library.settings.description": "การเปลี่ยนแปลงจะมีผลเมื่อเปิดแอปครั้งถัดไป",
  "library.settings.windowSize": "ขนาดหน้าต่าง",
  "library.settings.windowSize.help":
    "แอป iOS ที่แปลงแล้วอาจเปิดเป็นหน้าต่างที่ใหญ่กว่าที่ออกแบบไว้มาก กำหนดขนาดเป็นพอยต์ หรือเว้นว่างทั้งสองช่องเพื่อใช้ค่าเริ่มต้นของแอป เมื่อกำหนดขนาด หน้าต่างจะถูกล็อกตามสัดส่วนนั้น ย่อให้พอดีจอ และปรับขนาดไม่ได้",
  "library.settings.width": "กว้าง",
  "library.settings.height": "สูง",
  "library.settings.sizePlaceholder": "ค่าเริ่มต้น",
  "library.settings.preset.default": "ค่าเริ่มต้น",
  "library.settings.error.incomplete": "กรอกทั้งความกว้างและความสูง หรือล้างทั้งสองช่องเพื่อใช้ค่าเริ่มต้นของแอป",
  "library.settings.error.range": "ความกว้างและความสูงต้องเป็นจำนวนเต็มตั้งแต่ {min} ถึง {max}",
  "library.settings.orientation": "การวางแนว",
  "library.settings.orientation.help":
    "แนวตั้งทำให้หน้าต่างสูงกว่ากว้าง แนวนอนทำให้กว้างกว่าสูง ใช้กับขนาดด้านบน หากไม่ได้กำหนดจะใช้กับสัดส่วน iPhone หรือ iPad หรือไม่เช่นนั้นใช้กับขนาดเริ่มต้นของแอป ซึ่งยังปรับขนาดได้",
  "library.settings.orientation.default": "ค่าเริ่มต้นของแอป",
  "library.settings.orientation.portrait": "แนวตั้ง",
  "library.settings.orientation.landscape": "แนวนอน",
  "library.settings.device": "รุ่นอุปกรณ์",
  "library.settings.device.help": "อุปกรณ์ที่แอปเข้าใจว่ากำลังทำงานอยู่ หากเลือก iPhone หรือ iPad หน้าต่างจะถูกล็อกตามสัดส่วนอุปกรณ์ ย่อให้พอดีจอ และปรับขนาดไม่ได้ หากเลือกค่าเริ่มต้นของแอปและไม่กำหนดขนาด จะปรับขนาดหน้าต่างได้อิสระ",
  "library.settings.device.default": "ค่าเริ่มต้นของแอป",
  "library.settings.hideTitlebar": "ซ่อนแถบชื่อเรื่อง",
  "library.settings.hideTitlebar.help": "สำหรับแอปที่ปุ่มด้านบนถูกบังโดยแถบชื่อเรื่องของ Mac",
  "library.settings.loadError": "อ่านการตั้งค่าไม่ได้: {error}",
  "library.settings.saveError": "บันทึกการตั้งค่าไม่ได้: {error}",
  "library.settings.cancel": "ยกเลิก",
  "library.settings.save": "บันทึก",
  "library.settings.saving": "กำลังบันทึก…",
  "library.settings.saved": "บันทึกการตั้งค่าของ {name} แล้ว จะมีผลเมื่อเปิดแอปครั้งถัดไป",

  // Toasts from app actions
  "library.toast.listError": "อ่านรายการแอปที่ติดตั้งไม่ได้: {error}",
  "library.toast.launching": "กำลังเปิด {name}…",
  "library.toast.launchError": "เปิด {name} ไม่ได้: {error}",
  "library.toast.removed": "ลบ {name} แล้ว",
  "library.toast.removedWithData": "ลบ {name} และข้อมูลแล้ว",
  "library.toast.removeError": "ลบ {name} ไม่ได้: {error}",
  "library.toast.finderError": "เปิด Finder ไม่ได้: {error}",
};
export default library;
