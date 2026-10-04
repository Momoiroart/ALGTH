Status: DRAFT r1 for the Owner and the school's PDPA adviser. Not approved, not delivered.

# Cross-border transfers: processors, locations, basis

DATA_RULES rule 34 gate, before any real data goes to the cloud: a cross-border basis for Singapore storage and Supabase's US sub-processors (s.28 adequacy or s.29 safeguards such as the DPA's standard clauses); Supabase's DPA signed and Netlify's terms accepted (s.40); and the Owner's check with the adviser that staff and pupil data may be stored there. This page gathers the facts. **The adviser chooses and confirms the basis.**

## Processors
| Service | Role for the school | Personal data it handles | Where | Company and sub-processors | Contract | Status |
| --- | --- | --- | --- | --- | --- | --- |
| Supabase | Database, sign-in (Auth), server functions (Edge Functions), daily backups, logs | Every platform record (record of processing P1-P7): staff login emails, display names, reports, pay estimates; pupil display names, memberships, attendance, comments; sign-in records | Project region: Singapore, for both test and production (D10). Server functions: [Edge Functions region]. Backups: [backup location] | US company; sub-processors per [Supabase sub-processor list] | Data processing agreement (DPA) with standard clauses | To sign (O2, Wed 30 Sep): [date Supabase DPA signed], version [ ] |
| Netlify | Serves the web app's files | No platform records: the app connects only to Supabase (the CSP `connect-src` allows only the Supabase project). Like any web host, it receives visitors' IP addresses and browser details | [Netlify data locations] | US company; [Netlify sub-processor list] | Netlify's terms of service [and its DPA, if offered: Owner checks] | To accept (O2): [date Netlify terms accepted] |

## Not transfers under this pack
| What | Why | Open point |
| --- | --- | --- |
| AI coding assistants (Claude, GPT, helper agents) | They get no personal data (record of processing, "AI assistants") | Adviser question 12 (platform record IDs in problem reports; counts-only scripts on the originals; no technical block) |
| learn.algonova.id | A separate platform; the school's platform copies nothing from it and sends nothing to it | The school enters new enrolments there as before (MIGRATION_PLAN 8.8): adviser question 14 |
| The old Google system (fees sheet, late-report form) | Existing processing, outside the platform | [Owner: account type and data location]; adviser question 14 |
| Payroll | The payroll file goes to [payroll person or firm] by an Owner-approved channel | If an outside firm: adviser question 9 |

## Basis options (the adviser decides)
| Option | What it rests on | Adviser checks |
| --- | --- | --- |
| s.28: adequate destination | The destination has adequate data protection standards under the PDPC's rules | Is Singapore covered? Are the US and the other sub-processor countries covered, for onward transfers? |
| s.29: appropriate safeguards | Safeguards such as the standard clauses in Supabase's DPA | Do the DPA's clauses meet the PDPC's requirements as they are, or must something be added? Is Netlify covered by its terms? |
| Other | [adviser] | Does any other ground apply, and which one should the record name? |

**Chosen basis:** [cross-border basis], confirmed by the adviser on [date]. This goes into both notices and the record of processing.

## Safeguards already planned (MIGRATION_PLAN 8.1, DATA_RULES)
- Minimal data: pupils as display names with no login; no parent data; no staff phones, ages, education, bank details or addresses.
- The Supabase organisation is held by the Owner alone, with MFA. No support-access grants. The dashboard AI assistant has no project-data access. Direct database connections are restricted except while dumping.
- Paid plan with daily backups; Security Advisor at 0 errors, with each warning reviewed by the Owner.
- No service-role key on the school PC, in env files or on Netlify. The Owner runs every cloud command, then logs out.
- Web app headers: `connect-src` limited to the Supabase project, `Referrer-Policy: no-referrer`, `frame-ancestors 'none'`.
- Under the DPA, Supabase must tell the school about a breach on its side (rule 36).

## Owner checks before go/no-go 1 (Sat 3 Oct 18:00)
1. [ ] Sign Supabase's DPA (O2); keep the signed copy with the school's records; note the date and version.
2. [ ] Accept Netlify's terms (and its DPA, if offered); note the date and version.
3. [ ] Save dated copies of both sub-processor lists.
4. [ ] Confirm that the test and production projects are in Singapore (D10).
5. [ ] Find out where Supabase's Edge Functions run and where its backups are stored; note both here.
6. [ ] Note Netlify's data locations and how long it keeps request logs; note Supabase's hosted log retention (retention T6).
7. [ ] Record the adviser's chosen basis and its date in the record of processing and in both notices.
