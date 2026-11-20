# Ops style fix: look changes for the Old | New switch (rule 16)

Old = gate relief/combined-review-1117 @ b44f4693. New = gpt/t1-ops-where-1120.

| # | Part | Old | New | Measured by |
|---|---|---|---|---|
| 1 | Class wizard footer buttons (Save for later, Back, Next / Create class) | words weight 500 (the ops page's button style beat the kit's) | weight 700, the kit's own look and the mocks' (w11, t1) | style-diff.cjs; sweep: the 24 changed pairs are the wizard footer only |
| 2 | Class wizard footer, 110% zoom laptop, after Save | (would have become two rows with the bold buttons) | one row; the long "Saved on this computer…" status wraps to two lines inside it, under the 56 px Next | wizard capture r2: footer heights equal to r9 in 240/240 views |
| 3 | Class wizard footer, 375 phone, with a problem | (count would have taken three lines with the bold Save) | Save 2 px narrower each side, gap 8 px: the count stays on two lines as before | wizard capture r2 |
| 4 | Thai confirm status on phones | "สร้าง / คลาส" could split across lines | "สร้างคลาส" kept whole (word joiner) so it reads like the button | wizard-shots-th-phone/confirm-th-390.png, -375.png |
| 5 | Every other admin and teacher page | - | no change (0 changed pixels, 29 pages x 12 sizes x TH+EN) | sweep.cjs + recheck.cjs |
