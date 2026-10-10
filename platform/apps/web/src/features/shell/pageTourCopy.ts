import type { TourKey } from './pageTourModel';
type Copy = { help: string; next: string; back: string; skip: string; done: string; progress: (step: number, total: number) => string; steps: Record<TourKey, [string, string]> };
export const pageTourCopy: Record<'en' | 'th', Copy> = {
  en: {
    help: 'How this page works', next: 'Next', back: 'Back', skip: 'Skip tour', done: 'Ready to try', progress: (n, total) => `Step ${n} of ${total}`,
    steps: {
      game: ['Watch your steps come to life', 'The scene follows the steps you write. Nothing ahead is revealed. Watch what changes as you work.'],
      code: ['Read the spell book', 'Read the code first. Follow its order and conditions to decide what happens next.'],
      table: ['Write one step at a time', 'Record your own values in the table. Each row follows a step of the code. Use the checks to revisit a step when needed.'],
      tools: ['Choose the help you need', 'These tabs hold results, Jump, Crack, scratch work and hints. Open a tab to see the options available for this lesson.'],
      answer: ['Hand in when you are ready', 'Write your final answer, then choose Hand in. Your work is kept while you check it; this tour never submits anything.'],
      navigation: ['Choose where to go', 'Use these links to move between your pages. The highlighted link shows where you are.'],
      heading: ['Know which page is open', 'The heading tells you what this page is for. Read its instructions before choosing an action.'],
      page: ['Check, then act', 'Use the visible choices to find what you need. Read labels and review changes before saving. This guide changes no records.'],
    },
  },
  th: {
    help: 'วิธีใช้หน้านี้', next: 'ถัดไป', back: 'ย้อนกลับ', skip: 'ข้ามคำแนะนำ', done: 'พร้อมลองแล้ว', progress: (n, total) => `ขั้นที่ ${n} จาก ${total}`,
    steps: {
      game: ['ดูขั้นตอนที่เขียนมีชีวิตขึ้นมา', 'ฉากจะเดินตามขั้นตอนที่เขียนเท่านั้น โดยไม่เฉลยสิ่งที่อยู่ข้างหน้า ลองสังเกตว่าอะไรเปลี่ยนไปขณะทำงาน'],
      code: ['อ่านสมุดคาถา', 'อ่านโค้ดก่อน แล้วตามลำดับและเงื่อนไขในโค้ดเพื่อคิดว่าขั้นต่อไปจะเกิดอะไรขึ้น'],
      table: ['เขียนทีละขั้น', 'จดค่าที่คิดได้ลงในตาราง แต่ละแถวเดินตามขั้นตอนของโค้ด หากต้องทบทวน ให้ใช้การตรวจสอบทีละขั้น'],
      tools: ['เลือกตัวช่วยที่ต้องการ', 'แท็บเหล่านี้มีผลลัพธ์ การข้ามขั้น การถอดรูปแบบ กระดาษทด และคำใบ้ เปิดแท็บเพื่อดูตัวเลือกของบทเรียนนี้'],
      answer: ['ส่งคำตอบเมื่อพร้อม', 'เขียนคำตอบสุดท้าย แล้วเลือกส่งคำตอบ งานจะยังอยู่ระหว่างตรวจทาน คำแนะนำนี้จะไม่ส่งงานแทน'],
      navigation: ['เลือกหน้าที่ต้องการ', 'ใช้ลิงก์เหล่านี้เพื่อไปยังหน้าต่าง ๆ ลิงก์ที่เน้นอยู่บอกว่าตอนนี้อยู่หน้าไหน'],
      heading: ['รู้ว่ากำลังเปิดหน้าไหน', 'หัวเรื่องบอกว่าหน้านี้ใช้ทำอะไร อ่านคำแนะนำก่อนเลือกทำรายการ'],
      page: ['ตรวจสอบก่อนทำรายการ', 'ใช้ตัวเลือกที่เห็นเพื่อค้นหาสิ่งที่ต้องการ อ่านป้ายกำกับและตรวจทานการเปลี่ยนแปลงก่อนบันทึก คำแนะนำนี้จะไม่เปลี่ยนข้อมูล'],
    },
  },
};
