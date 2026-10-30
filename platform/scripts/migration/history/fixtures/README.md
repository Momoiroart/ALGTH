# History fixtures

- `note-links-v1.json`: the single definition of a link in history text (H0 revision 5, sections 5 and 6.1); H1 and H0b both read it.
- `history-v1.json`: GPT's frozen H1 cross-language vectors, copied byte for byte from `gpt/history-projection` e694a5b8 (blob b7da0ef3); `history-apply-contract.test.ts` reads its wire keys and values. Replace it only with a newer copy from GPT's branch.
