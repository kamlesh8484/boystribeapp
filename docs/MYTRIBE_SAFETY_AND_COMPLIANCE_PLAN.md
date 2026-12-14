# MYTRIBE Safety, Child Protection & India Compliance Preparation Plan

> Draft internal product preparation checklist. This is not legal advice, does not certify compliance, and is not a substitute for review by qualified Indian counsel. Requirements must be checked against the laws and rules in force on the actual launch date.

## Product decision
- Product brand: MYTRIBE.
- Audience goal: students of all ages, genders, and backgrounds.
- Initial community launch: messaging/DMs disabled.
- Product purpose: daily-life assistance and helping students settle safely in a new city, not primarily academic study.

## Non-negotiable launch gates for child users
Do not enable account creation or child-facing production features for under-18 users until the following are implemented, independently reviewed, and tested:
1. Age assurance/age-band flow that collects only what is necessary and does not publicly display date of birth.
2. Applicable verifiable parental/guardian consent process before processing child personal data where required; secure records of consent, scope, timestamp, revocation, and guardian verification.
3. Child-specific privacy notice in plain language, guardian information, consent withdrawal, and account/data deletion workflow.
4. No targeted advertising or behavioral profiling of children; no tracking or collection beyond necessary, lawfully permitted purposes.
5. Age-appropriate UX, safety risk assessment, abuse reporting, trained moderation/escalation, and a documented incident response process.
6. Legal review of applicable DPDP Act 2023 and DPDP Rules 2025 commencement/transition dates and obligations, IT Act/Intermediary Rules applicability, consumer/service rules, and any other relevant law.
7. A documented DPIA/privacy and child-safety review, with launch approval recorded by responsible operators.

Until those gates are passed, keep child access disabled or restrict the pilot to an appropriately defined adult audience. A checkbox alone is not verifiable parental consent.

## Initial safety architecture
- Messaging and direct messages: disabled at first release; do not add chat tables, realtime channels, or user-to-user DM routes until safety review.
- Identity: verify student status proportionately; do not promise that every profile or listing is “verified” unless verification method and review are operational.
- Profiles: private-by-default; show minimal profile fields; no public phone, email, residential address, or exact location.
- Location: use approximate locality for discovery; exact location sharing is opt-in, time-limited, with explicit recipient and revoke control. Avoid continuous background tracking.
- Roommate/accommodation: do not reveal contact details before user-controlled consent; provide listing report/flag, review, moderation and anti-scam warnings; no claims of guaranteed safety.
- Community UGC: publish Community Guidelines; report/block, moderation queues, appeal/review, repeat-abuser actions and documented response SLAs.
- Emergency features: clearly state that app SOS is not an emergency service and may fail; show region-appropriate official emergency contacts, user confirmation, and privacy-safe sharing. Do not represent the app as dispatching police/ambulance unless an actual verified integration exists.
- Admin access: least privilege, role-based access, MFA for privileged accounts, audit logging, restricted exports, periodic access review.
- Data: minimize collection; purpose and retention schedule; secure transport and storage; secrets only server-side; RLS policies tested; backups and incident response.
- User controls: privacy settings, consent/preferences, report/block, account deletion and data-rights request path, grievance contact.
- Accessibility: inclusive language, Marathi/Hindi/English localization review, keyboard/screen-reader usability.

## Proposed feature safety requirements
### City and service directory
- Listings have a source, last-checked date, and report option.
- Do not call providers “safe/verified” absent meaningful vetting and recurring review.
- Clearly identify sponsored/paid placements.

### Student community (no messaging at launch)
- Initial scope may include moderated posts or groups only after report/block and moderation workflow exists.
- Do not expose member lists to the public or enable unrestricted private messaging.
- Restrict contact-sharing posts and prohibit doxxing, harassment, grooming, sexual content involving minors, threats, and scams.

### Budget and daily-life tools
- Do not request bank credentials, payment PINs, or card details.
- Treat budget entries as sensitive; private by default; offer deletion/export as applicable.

### Roommate, PG, mess and local deals
- Clearly disclose platform role: directory/marketplace versus booking/payment intermediary.
- Terms should define provider responsibilities, cancellations/refunds where relevant, and complaint process.
- Avoid collecting deposits/payments until legal, fraud, payment-security, and consumer-protection review is completed.

## Documentation required before public launch
- Terms of Use and age-appropriate terms
- Privacy Notice (including data categories, purposes, lawful basis/consent, sharing, retention, rights, grievance/contact)
- Child/Guardian Privacy and Consent notice, as applicable
- Community Guidelines and moderation policy
- Safety policy and reporting/escalation process
- Listing/provider terms, disclaimers and refund/cancellation rules if relevant
- Grievance Officer/contact details where legally required
- Incident response, breach notification and law-enforcement request SOP
- Data retention/deletion schedule, vendor/processor inventory, security test results

## Release checklist
- [ ] Child access remains gated until all child-safety gates are completed and legally reviewed.
- [ ] Messaging remains disabled.
- [ ] RLS and authorization tests cover all user data and privileged actions.
- [ ] Report/block/moderation and appeals are operational before UGC rollout.
- [ ] Privacy notice, terms, consent, deletion, and grievance workflows are implemented—not merely linked as placeholders.
- [ ] Security review (including dependency scan, secret scan, and penetration test appropriate to scope) completed.
- [ ] Indian legal/privacy counsel reviewed the actual product, flows, vendors, and launch geography.
- [ ] Claims about verification, SOS, safety, and compliance are substantiated and accurate.
