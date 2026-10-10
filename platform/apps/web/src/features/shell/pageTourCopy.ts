import type { TourKey, tourPageKind } from './pageTourModel';
type Copy = { help: string; next: string; back: string; skip: string; done: string; progress: (step: number, total: number) => string; steps: Record<TourKey, [string, string]>; pages: Record<ReturnType<typeof tourPageKind>, [string, string]> };
export const pageTourCopy: Record<'en' | 'th', Copy> = {
  en: {
    help: 'Show the page tour', next: 'Next', back: 'Back', skip: 'Skip tour', done: 'Ready to try', progress: (n, total) => `Step ${n} of ${total}`,
    pages: {
      home: ['Choose your next lesson', 'Pick a class or course, then open a lesson. Completed work stays recorded. Use the question mark whenever you need a reminder.'],
      courses: ['Find the course you need', 'Use the available search and filters. Learners open their assigned lessons; administrators manage the school catalog. Check the selected course before changing it.'],
      classes: ['Keep the right class in view', 'Find the class first, then open its details. Check its name, teacher and status before changing the class or schedule.'],
      calendar: ['Check the date and meeting', 'Choose a view and date, then open the meeting you need. Check the time, teacher, branch and room before saving any change.'],
      logs: ['Review the teaching record', 'Choose the right class and meeting before writing or reviewing a report. Read the status and available actions; a draft is different from a submitted or approved report.'],
      pay: ['Review the selected period', 'Check the period, teacher and row status. Read amounts and any unpriced warnings before using an available action. This guide never recalculates or confirms a payment.'],
      world: ['Explore your world', 'See the progress and items available to you. Use the labelled choices to explore; return to your lessons through navigation.'],
      me: ['Make it yours', 'Choose your appearance and device preferences. Use the labelled Save action where shown; sound and typing switches are separate choices.'],
      family: ['Follow the linked learner', 'Choose the linked child before reading their lessons or schedule. Check the selected child and date when switching views.'],
      page: ['Check, then act', 'Use the visible choices to find what you need. Read labels and review changes before saving. This guide changes no records.'],
    },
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
    help: 'แนะนำหน้านี้ทีละขั้น', next: 'ถัดไป', back: 'ย้อนกลับ', skip: 'ข้ามคำแนะนำ', done: 'พร้อมลองแล้ว', progress: (n, total) => `ขั้นที่ ${n} จาก ${total}`,
    pages: {
      home: ['เลือกบทเรียนถัดไป', 'เลือกชั้นเรียนหรือหลักสูตร แล้วเปิดบทเรียน งานที่ทำเสร็จจะยังมีบันทึกอยู่ หากต้องการทบทวนวิธีใช้ ให้กดเครื่องหมายคำถาม'],
      courses: ['ค้นหาหลักสูตรที่ต้องการ', 'ใช้การค้นหาและตัวกรองที่มี นักเรียนเปิดบทเรียนที่ได้รับ ผู้ดูแลจัดการรายการหลักสูตรของโรงเรียน ตรวจสอบหลักสูตรที่เลือกก่อนเปลี่ยนแปลง'],
      classes: ['ดูให้แน่ใจว่าเป็นชั้นเรียนที่ต้องการ', 'ค้นหาชั้นเรียนก่อน แล้วเปิดรายละเอียด ตรวจสอบชื่อ ครู และสถานะก่อนแก้ไขชั้นเรียนหรือตาราง'],
      calendar: ['ตรวจสอบวันและคาบเรียน', 'เลือกมุมมองและวันที่ แล้วเปิดคาบที่ต้องการ ตรวจสอบเวลา ครู สาขา และห้องก่อนบันทึกการเปลี่ยนแปลง'],
      logs: ['ตรวจทานบันทึกการสอน', 'เลือกชั้นเรียนและคาบให้ถูกต้องก่อนเขียนหรือตรวจรายงาน อ่านสถานะและรายการที่ทำได้ ฉบับร่างต่างจากรายงานที่ส่งหรืออนุมัติแล้ว'],
      pay: ['ตรวจสอบรอบที่เลือก', 'ตรวจสอบรอบ ครู และสถานะของรายการ อ่านยอดเงินและคำเตือนที่ยังไม่มีราคาก่อนทำรายการ คำแนะนำนี้จะไม่คำนวณใหม่หรือยืนยันการจ่ายเงิน'],
      world: ['สำรวจโลกของตัวเอง', 'ดูความคืบหน้าและสิ่งของที่มี ใช้ตัวเลือกที่มีป้ายกำกับเพื่อสำรวจ และกลับไปบทเรียนได้จากเมนู'],
      me: ['ปรับให้เป็นแบบที่ชอบ', 'เลือกหน้าตาและการตั้งค่าของอุปกรณ์ กดบันทึกในส่วนที่มีปุ่มบันทึก เสียงทั่วไปกับเสียงพิมพ์เป็นคนละตัวเลือก'],
      family: ['ติดตามนักเรียนที่เชื่อมไว้', 'เลือกเด็กที่เชื่อมไว้ก่อนอ่านบทเรียนหรือตาราง ตรวจสอบชื่อเด็กและวันที่เมื่อเปลี่ยนมุมมอง'],
      page: ['ตรวจสอบก่อนทำรายการ', 'ใช้ตัวเลือกที่เห็นเพื่อค้นหาสิ่งที่ต้องการ อ่านป้ายกำกับและตรวจทานการเปลี่ยนแปลงก่อนบันทึก คำแนะนำนี้จะไม่เปลี่ยนข้อมูล'],
    },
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
