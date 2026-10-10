# Lesson typography return (S3/S2)

Relief's 13:55 measurements on 8da07c8f showed no outer layout shift: focus scrolled the fitted scratch container by 14px. Its height was only 142px. The browser was trying to reveal the focused box beneath its sticky table head.

The app's S3 display selectors matched lesson headings too. They overrode the lesson's compact 22px/18px h1 and 22px h2 with 36px/26px display typography on desktop and 26px h1 on phones. S3 also changed inherited body leading from normal to 1.6 and overrode Thai heading leading. These changes consume the vertical space from which the course computes its fitted sheet. The phone's question link consequently also needs rechecking against the fixed tool bar.

The return excludes lesson descendants from app display sizing/Thai heading leading and restores their previous inherited normal leading. Explicit course leading remains authoritative. App focus rings, colours, audio, controls and staff/family typography remain unchanged. No course or SDK source differs from Claude afcc3307.

Five source contract checks cover typography isolation; four fail before the return. These are not a browser geometry reproduction. Relief must rerun crack.review steps 01/08 in Thai/English at 390/834/1440, record scratch height and focus/blur scroll offsets, and check the first-screen question link. The sound switch still uses its labelled 44px target; further header changes require evidence that typography isolation did not restore the accepted layout. Shared lesson isolation applies to HKICO, Python, POSN and Algorithmics players.
