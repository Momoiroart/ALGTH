import basecamp from '../../harbor/assets/mars-basecamp-cover.webp';

export const introduction = {
  title: { en: 'Your Mars exhibition', th: 'เปิดนิทรรศการบนดาวอังคาร' },
  cutscene: [{ art: basecamp, caption: {
    en: 'Pick a story and drive to the dock. Make each sign tell a different part of the story.',
    th: 'เลือกเรื่อง แล้วพา Rover ไปที่แท่น ให้ป้ายสองจุดเล่าเรื่องต่างกัน',
  } }],
  choose: { en: 'Choose Base power or Rock survey. You can change your story later.',
    th: 'เลือกพลังงานของฐานหรือสำรวจหิน เปลี่ยนเรื่องทีหลังได้' },
  edit: { en: 'Find Repeat in your program. Change 1 to 2 so Rover reaches the dock, then run.',
    th: 'หาบล็อกทำซ้ำในโปรแกรม เปลี่ยน 1 เป็น 2 ให้ Rover ไปถึงแท่น แล้วกดเริ่ม' },
};
export const showWords = {
  en: {
    story: 'Choose a story', power: 'Base power', rocks: 'Rock survey', sign: 'Sign',
    run: 'Run', reset: 'Reset', finish: 'Finish', saving: 'Saving…', saved: 'Saved', done: 'Exhibition complete!',
    choose: 'Pick a story to start your exhibition.', ready: 'Test your program. Can Rover power the dock?',
    fix: 'Repeat the stair pattern twice, then drop the battery.', loop: 'Use Repeat to drive at least twice.',
    flag: 'Use one flag and a loop with moves. Keep the flag script within 16 blocks.',
    test: 'Try both signs. Each needs a different Say block.', again: 'Program changed. Run again to test your signs.',
    empty: 'Connect one Say block to each tap event. Use A and B once each.',
    powerHint: 'Under On tap A and B, pick Panels open! and Lights on! in either order.',
    rocksHint: 'Under On tap A and B, pick Case open! and Rock scanned! in either order.',
    next: 'Now try the other sign.', present: 'Both signs work. Finish to save your exhibition.',
    failed: 'Could not save. Check your connection, then press Finish again.', playing: 'Rover is moving…',
    complete: 'Done', todo: 'To do', goals: 'Project checklist',
  },
  th: {
    story: 'เลือกเรื่อง', power: 'พลังงานของฐาน', rocks: 'สำรวจหิน', sign: 'ป้าย',
    run: 'เริ่ม', reset: 'รีเซ็ต', finish: 'ส่งงาน', saving: 'กำลังบันทึก', saved: 'บันทึกแล้ว', done: 'นิทรรศการสำเร็จแล้ว!',
    choose: 'เลือกเรื่องสำหรับนิทรรศการของเธอ', ready: 'ลองรันดูว่า Rover ไปชาร์จที่แท่นได้ไหม',
    fix: 'ทำซ้ำชุดขึ้นบันได 2 รอบ แล้ววางแบตเตอรี่บนแท่น', loop: 'ใช้ทำซ้ำให้ Rover เดินอย่างน้อย 2 ครั้ง',
    flag: 'ใช้ธงเดียว ใส่เดินหน้าในลูป ใช้บล็อกชุดธงไม่เกิน 16 บล็อก',
    test: 'ลองแตะทั้งสองป้าย ให้พูดคนละข้อความ', again: 'แก้โปรแกรมแล้ว กดเริ่มเพื่อลองป้ายอีกครั้ง',
    empty: 'ต่อบล็อกพูดใต้เมื่อแตะ ใช้ A และ B อย่างละชุด',
    powerHint: 'ใต้เมื่อแตะ A และ B เลือก “กางแผงแล้ว” กับ “ไฟติดแล้ว” สลับกันได้',
    rocksHint: 'ใต้เมื่อแตะ A และ B เลือก “เปิดกล่องหินแล้ว” กับ “สแกนหินแล้ว” สลับกันได้',
    next: 'ลองแตะอีกป้ายหนึ่ง', present: 'ป้ายทำงานครบแล้ว กดส่งงานเพื่อบันทึก',
    failed: 'บันทึกไม่ได้ ตรวจการเชื่อมต่อแล้วกดส่งงานอีกครั้ง', playing: 'Rover กำลังเคลื่อนที่…',
    complete: 'สำเร็จ', todo: 'ยังไม่สำเร็จ', goals: 'เงื่อนไขโปรเจกต์',
  },
};
