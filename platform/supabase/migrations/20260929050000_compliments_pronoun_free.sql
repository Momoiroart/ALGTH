-- Owner decision (28 Sep): Thai learner copy is pronoun-free (the display name only where direct address
-- matters). The seed now carries the new wording, but seeds never overwrite existing rows, so update the three
-- synthetic compliments in place. Only rows that still hold the old wording change; English is untouched.
update public.compliments set message = jsonb_set(message, '{th}', to_jsonb(v.new_th))
from (values
  ('keep-exploring', 'ลองไอเดียต่อไปของคุณกัน', 'ลองไอเดียต่อไปกัน'),
  ('debugging', 'ทุกการแก้ไขช่วยให้คุณเรียนรู้', 'ทุกการแก้ไขช่วยให้ได้เรียนรู้'),
  ('creative', 'คุณกำลังสร้างสิ่งใหม่ในแบบของคุณ', 'กำลังสร้างสิ่งใหม่ในแบบของตัวเอง')
) as v(id, old_th, new_th)
where compliments.id = v.id and compliments.message->>'th' = v.old_th;
