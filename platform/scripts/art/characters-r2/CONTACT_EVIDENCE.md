# A1 offline contact evidence

From edb53e26 final packed bytes. Decode each actor using decode_for_inspection.mjs; run Blender background with contact_poses.py --file decoded.glb --out actor-directory --size 160; then python contact_sheets.py --review containing-directory --assets apps/web/src/features/auth/journey/assets.

Outputs include start/key/end frames for every actual embedded clip, fixed-camera 160px colour and alpha-derived silhouette sheets, source hashes and literal missing-clip labels. Morph and object animation slots are both active. Review output: review/2026-10-13_cast-a1/contact-final. No assets modified. Missing names are not silently substituted: Wun uses count/hop/wave, young uses hop/wave, Mok uses hold.

Concrete finding: Mok's current happy/calm facial difference is too weak at this scale. CPU confirms happy=1 for fits/celebrate; this is not a missing animation slot. Follow-up authoring is required. Evidence is not app acceptance.

Baseline http://127.0.0.1:5231/login?look=cel. Student choice demo.student.ready; adult choice demo.parent.a@example.test / demo.teacher.a@example.test / demo.admin.a@example.test. All passwords LocalDemo!2026. Browser/auth flows unverified; Relief owns app/device review.
