# FixMyCity rebuild

**Phase 2 approved.** The owner selected [SQL migrations and typed Drizzle queries](docs/database.md). See [verification and limits](docs/phase-02.md) and [decisions](docs/decisions.md). Hosting remains provisional. Ask before Phase 3. Revisit visual realism in Phase 13.

Rebuild FixMyCity as a web app where citizens can report local problems and follow repairs from inspection to final review. Use the working system and measured results to update the original résumé entry.

The [proposed implementation phases](./IMPLEMENTATION_PHASES.md) connect the requirements below to delivery order, verification and handoff. The database phase has a separate verification guide. Refine each later phase using the preceding results.

**Owner choice at every phase.** Before implementation in each of the 15 phases, explain the recommended path, realistic alternatives and tradeoffs for every affected area, including frontend, backend, ML and database work. Ask the owner to choose and wait for the answer. Record the choice in the phase handoff. Ask again if a material decision changes. Follow the [phase decision process](./IMPLEMENTATION_PHASES.md#owner-review-at-every-phase).

**Zero-cost constraint.** Use only local tools and services that cannot bill the owner for this project. Exclude paid plans, automatic upgrades, expiring trials that convert to paid service and metered overages. This applies to development, training, CI, hosting, email, maps, storage, backups and monitoring. Prefer a safe refusal or delayed operation at quota exhaustion. If free capacity cannot meet a requirement, report the limit and offer a free alternative. Preserve privacy and safety checks even when the only viable demonstration is local.

For review, start with the [scope](#in-scope), [two private timelines](#how-private-reports-progress) and [23 acceptance scenarios](#first-release-acceptance-checks). For implementation, use the [role rules](#authentication-by-role), [image pipeline](#rebuilding-the-image-classifier), [deployment architecture](#portfolio-deployment-architecture) and [interface design](#homepage-and-interaction-design). Check the [deferred decisions](#deferred-decisions) before enabling real intake.

## Release boundary

**First release.** Publish a working portfolio application with simulated municipal operations. Exercise the complete reporting, assignment, inspection, work approval and closure process. A demo receipt or completed case must make clear that no government office has received a request or confirmed a repair.

**Private submissions.** After the Phase 14 release checks pass, citizens can register, submit their own photos and the precise location of the issue, receive a real classification result when available and follow a private demonstration of the resolution process. Explain the simulation before submission. Staff access requires a separate request for each eligible complaint. Never send a demo report to a municipal office.

**Public map.** Show only sample incidents. Reports stay private in both workflows, including after closure. Other visitors cannot retrieve a report, its photos or coordinates through a shared link, search, dashboard or direct request.

**Coverage across India.** Allow private simulations anywhere in India. Configure approved demo teams by service area and issue category. Offer staff review only when a team covers both the incident pin and category. Explain gaps before sharing evidence. Use the incident location even when the citizen lives elsewhere.

**First demonstration area.** Use New Barrackpore Municipality, North 24 Parganas, West Bengal, near Kolkata for the configured regional demo and example staff queues. Keep the homepage and its illustrated map city-neutral. Keep incidents, staff names and performance figures fictional and label the demonstration. The eight departments represent the FixMyCity workflow. No municipal affiliation is assumed.

**Launch language.** Use English across public pages, registration, all four dashboards, status updates, moderation notices, notifications, emails and policy pages. Keep interface copy separate from application logic so translations can be added later.

**Long-term goal.** Prepare for a local municipality to adopt FixMyCity and for other government departments to use it later. Demonstrate how quickly and accurately it classifies local photos. A separate locality pilot is optional. Before live intake, agree with the receiving authority on coverage, ownership, privacy, service expectations and operating costs. Government adoption remains a future possibility.

**Two deployment options.** A municipality can install the complete reporting platform with classification included. A department that keeps its current portal can install the image classification service independently. Both options must be testable without the developer’s personal accounts or private demo data.

**Project identity.** Keep the existing folder and repository spelling `Fixmycity`. Use FixMyCity as the working title. The original résumé credits the SIH 25031 team project and describes authentication, admin tracking and image classification. Document the independent rebuild separately and credit the original team. Keep the personal résumé outside the public repository.

## In scope

- Require a category, a precise incident location confirmed by the citizen and one to three photos for every new complaint. At least one must be a [firsthand photo](#photo-source-and-incident-verification) the citizen took of the reported site. Cover damaged roads, potholes, streetlights, drainage and other issues. Explain photo rejections and how to try again.
- Let a citizen explain why a safety-cleared firsthand photo marked unrelated supports their complaint. Allow registration and an opt-in OIC review even when it is the only photo.
- Suggest separate drafts when photos show distinct problems. The citizen reviews the grouping and confirms each complaint before submission. Track and resolve each submitted complaint independently.
- Give each role its own dashboard. Keep changes in sync and enforce access rules even when someone opens another role’s URL directly.
- Retain a minimal private complaint summary throughout the citizen account’s lifetime. Limit ordinary citizen access to original evidence to 90 days after staff closure.
- Automatically withdraw unresolved demo complaints when the citizen deletes their personal account. End routine case access and keep withdrawals separate from successful repairs.
- Support email and password plus Google sign-in for one citizen profile. Let Google-first users set a password through verified recovery.
- Require staff applications, admin approval and email activation. Start with an owner-designated admin. Require a special key for new admins and restrict admin access by IP.
- Let the officer in charge (OIC) assign workers by division. Workers inspect the site, record its location, list resources and submit a repair plan for approval.
- Workers report progress with evidence. The OIC verifies each stage with strong authentication and submits a completion report for admin review. Workers and OICs cannot overwrite earlier updates.
- Let admins audit divisions, block repeat abuse and suspend staff temporarily or permanently. Require evidence review and two-factor confirmation for enforcement.
- Design public pages, role portals, privacy notices and terms. Include responsive layouts, motion, 3D interactions and search optimization.
- Aim for zero recurring cost. Evaluate hosting, email, storage, caching and image classification against real limits. Keep future mobile clients in mind.
- Evaluate OpenStreetMap for locating incidents and showing how reports reach the responsible division.
- Maintain phase tasks, agent instructions, test evidence, decisions and handoff notes in Markdown. Verify each phase before planning the next in detail. Keep the [GitHub repository](https://github.com/debmalyo-hub07/Fixmycity), setup guide and security documentation current. Request configuration when needed and keep secrets out of Git.

## Citizen accounts and sign-in

**One citizen profile.** Support registration by email and password or Google. Collect the citizen’s name, phone number and address. Allow an optional profile picture and later profile edits. Keep the same citizen ID, reports, review permissions and account restrictions when sign-in methods change.

**Password first.** Verify the email with a one-time code before activating the account. When a citizen later signs in or signs up through Google with the same Gmail address, verify the Google identity and ask for the existing FixMyCity password once. Offer verified recovery if forgotten. Link only after successful confirmation. Future Google sign-ins open the same dashboard without another linking prompt.

**Google first.** For a new citizen registering through Google with a Gmail address, accept the verified Google sign-in without sending a separate email code. Require email OTP verification through the recovery flow before setting the first FixMyCity password. An ordinary registration attempt using the same address cannot set or replace a password on that account. Preserve the existing Google sign-in.

**Scope of the Gmail exception.** Verify the Google ID token on the server, including its signature, issuer, audience and expiry. Check the verified email claim and Gmail domain on the validated token. Identify a returning Google user by the stable Google subject identifier. An address typed into the password form never qualifies for the exception. Keep the existing password check for linking, enrolled citizen 2FA and all staff checks.

### Email verification and recovery

Use email one-time passwords (OTPs) for email verification and sensitive email-related actions. Keep existing password confirmation for first-time linking. A code verifies the stated action only. A code sent to a mailbox cannot grant a staff role or approve a repair.

| Flow | Verification policy |
| --- | --- |
| Citizen signup | Verify password signup by email OTP, including Gmail addresses. Skip the extra OTP for verified Google signup with Gmail. For other Google email domains, the proposed default is to send a separate code. |
| Password setup or reset | Send a code to the registered address. A successful code authorizes one password setup or reset. Preserve existing restrictions and require normal sign-in afterward. |
| Routine email change | Proposed flow. Reauthenticate first. Verify the current and proposed addresses with separate codes. Keep the current address active until both succeed. Notify both addresses and keep the linked Google identity unchanged. |
| Staff activation | After approval, verify the invited address by OTP. Confirm the approved application is still valid and enroll the required authentication factors before granting staff access. |
| Routine complaint emails | Send a notification with a link to the signed-in dashboard. Keep photos, voice notes, codes and private coordinates out of status messages. |

**Proposed defaults.** Use a short expiry, one successful use and limited attempts. Bind each code to the intended account or pending signup, email, action and request. Resending invalidates the previous code for that request without resetting the attempt limit. Throttle sends and retries. Keep codes out of logs and analytics. Use a neutral recovery response. If delivery fails, keep the action pending and allow a safe retry.

**Verification plan.** With email delivery disabled, a new citizen with a valid Google sign-in for Gmail can finish registration. Password signup with the same type of address still requires a code. Reject an invalid Google token before creating a profile. Test late delivery, resend, expiry, wrong purpose, concurrent use, changed address and delivery quota exhaustion. Confirm that only one attempt can succeed. Verify that no code from an email change can reset a password or bypass a staff approval.

### Citizen recovery after losing mailbox access

**Prepare in advance.** Give each citizen a single-use recovery code to save offline at enrollment. Offer an optional backup email and verify it before use. Explain that losing a Google account can also cut off access to Gmail. Recommend an independently accessible mailbox. A backup email grants no login rights. See [recovery guidance](./PLANNING_RESEARCH.md#citizen-sign-in).

**Prove ownership.** Require the saved code plus either fresh authentication with a previously enrolled sign-in method or a code sent to the previously verified backup mailbox. A citizen who lost Google and Gmail together can use the saved code and backup mailbox. Verify the replacement address separately. Two saved codes, personal details, an open session or access to a newly supplied mailbox cannot satisfy both checks. If the citizen lacks either proof, direct them to recover the original mailbox through its provider. Staff and owner recovery remain separate.

**Protect the account.** Store only a salted hash of the recovery code, limit attempts and replace it after use. Require fresh authentication to add or replace a backup mailbox, notify existing contacts and exclude changes made during recovery from the current request. On success, revoke citizen sessions, disable the lost login method and notify existing contacts. Ensure a working sign-in method is in place before completing the switch. Keep existing 2FA requirements, report history and restrictions. Never link a new Google identity based on an email match alone.

**Recovery checks.** Test losing both Gmail and Google sign-in with and without a backup. Reject an already registered replacement address without merging profiles or revealing its owner. Submit two valid concurrent attempts with one recovery code. Only one can succeed. Confirm that replay fails, the replacement code works, the lost Google login stays disabled and professional permissions remain unchanged.

### Additional checks for linking

| Situation | Proposed behavior |
| --- | --- |
| An unverified password signup already uses that Gmail address | Do not carry the pending password or sessions into the verified profile. Invalidate the pending signup before completing verified onboarding. |
| Google was linked previously | Look up the verified Google account by its stable provider identifier. Keep the verified profile and sign-in restrictions. |
| Google identity already belongs to a different profile | Stop the link. Preserve both histories and provide a recovery path. |
| The email is associated with a staff role | Never use citizen account linking to grant staff access. Staff activation and authorization remain separate. |

**Verification plan.** Exercise both signup orders and both login and registration buttons. Check canceled linking, simultaneous attempts, an invalid password and a blocked account. Verify that no private records appear before ownership is proved and that a password from an abandoned signup never works. See [sign-in research](./PLANNING_RESEARCH.md#citizen-sign-in).

## Authentication by role

| Role | Sign-in requirement |
| --- | --- |
| Citizen | Password or linked Google identity. Offer optional two-factor authentication on both paths. |
| Worker | Password plus a passkey or a rotating authenticator app code (TOTP). |
| OIC | Password plus a passkey verified by a device PIN or biometrics. |
| Admin | Password plus a passkey verified by a device PIN or biometrics. Apply the admin IP restriction as well. |

**Protected decisions.** Require fresh passkey verification for protected OIC and admin approvals. Associate the challenge with the exact action, target and record version. Reject stale or repeated approvals. Signing in earlier does not approve an action.

**Recovery.** Include backup enrollment and secure recovery for lost devices. Email verification alone cannot replace a required staff factor. Test recovery for the first admin before enforcing the policy.

**Acceptance checks.** Verify each role’s sign-in methods. Confirm that a worker’s authenticator code cannot approve an OIC action, an email OTP cannot authorize a suspension, and linking Google cannot bypass optional citizen 2FA once enabled. Test a canceled passkey prompt and reuse of an approval on another case.

### Portal access and session duration

**One active profile per browser session.** Keep the active profile through refreshes and navigation. A signed-out visitor sees public pages or a sign-in prompt for protected pages. A signed-in user who opens another role’s URL keeps the current role. Deny access before serving private data and provide a route back to the correct dashboard. Require explicit sign-out and fresh authentication to switch between personal and professional profiles, even when both belong to the same person.

**Role-based limits.** Preserve sign-in across refreshes, navigation and browser restarts within the limits below. Lock the dashboard after inactivity and hide private data until the same user authenticates again. Require full sign-in at the maximum duration even if the dashboard is active. Unlocking or renewing a session cannot extend that deadline.

| Role | Inactive period before locking | Maximum time before full sign-in |
| --- | --- | --- |
| Citizen on a trusted device | 7 days | 30 days |
| Worker | 30 minutes | 12 hours |
| OIC | 15 minutes | 8 hours |
| Admin | 10 minutes | 8 hours |

**Renewal and revocation.** Rotate session credentials securely within the original lifetime. Only user activity resets the inactivity timer. Dashboard polling, background sync and renewal never keep a session awake. Sign-out ends the current session across tabs. Suspension or password reset revokes all affected sessions immediately. Enforce access on the server for every request and stop live updates to revoked sessions.

**Acceptance checks.** Test just before and at each limit with an active background feed. Restore a saved draft only to its owner after authentication. Verify sign-out across tabs, suspension during renewal, an expired browser session and direct requests for another role’s records. A delayed renewal response must never revive a revoked session. See [session research](./PLANNING_RESEARCH.md#session-limits).

### Staff applications and administrator enrollment

**Invitation-only staff access.** Admins invite OICs and workers through separate application portals. Applicants complete the form for their invited role. Submitting an application grants no access to private reports. Use a shared review and activation process, with a separate owner-only path for creating admins.

**Interactive public demonstration.** Visitors can explore either application form with sample personal details and practice on isolated sample cases. A simulated approval cannot create an active staff account, send a real invitation or grant access to a citizen’s private submission. Reserve live review for invited, verified and approved staff.

**Invited OICs and workers.** Require six details at launch. Each applicant provides their full name and phone number and verifies the invited email address. They review their assigned department, designation and service area. Show these assignments from the invitation and let the applicant report mistakes to the admin. A designation describes the job. Only an approved role and assignment grant permissions.

**Future municipal verification.** Reserve date of birth, home address, employee ID and supporting documents for a municipality that needs them. Agree on the purpose, reviewer access and retention period for each added field before enabling it. Keep these fields and document uploads out of the portfolio staff forms and API. Never copy a home address from the applicant’s citizen profile.

| Portal | Proposed entry point | Information specific to the role |
| --- | --- | --- |
| Officer in charge | `/oic/apply` | Show the invited division and the scope of supervision. |
| Worker | `/worker/apply` | Show the assigned work area and primary OIC. |

**Proposed invitation and activation flow**

1. The admin selects the contact email, intended role, municipality, department, designation and service area. For a worker, identify the primary OIC. Send an expiring, revocable, single-use link. The server determines the permitted form from the invitation. Editing a URL or form cannot change the role or jurisdiction.
2. The recipient proves control of the invited mailbox before claiming the invitation. Opening the email link alone cannot consume it. Associate one application with the claimed invitation. Let the applicant flag incorrect assignment details for admin review.
3. The admin verifies the person, appointment and division, checks for conflicts and approves with fresh passkey confirmation. Return incomplete applications for correction or record a reason for rejection.
4. After approval, send a separate activation email. Verify the mailbox, complete role-specific authentication enrollment and activate the professional profile. Recheck that the approval is still valid. Preserve the citizen profile and require a separate staff sign-in.

**Acceptance checks.** Complete each form with just the six required details. Check that an unverified mailbox or missing field prevents completion. Reject attempts to add identity documents, alter an assignment or use a worker link on the OIC form. Test a forwarded link, an expired or revoked invitation, concurrent claims and a withdrawn approval. Confirm the walkthrough uses sample cases exclusively and no application exposes private reports before activation.

**Owner-only administrator creation.** Only the seeded owner can invite and approve additional administrators. Other admins can manage citizens, workers and OICs within their authority. They cannot issue admin invitations, approve an admin application, grant themselves owner powers or use a role change to create an admin. Enforce this on every administrative action and API request.

**First-admin setup.** Configure the owner’s chosen email and allowed network during deployment. Use the restricted portal to verify the address and set a password. Register and test two independent passkeys on separate devices. Avoid relying on one synchronization account for both. Give the owner a single-use emergency recovery code to store offline, separate from the password and devices. Disable setup after success. A restart or redeployment must never re-enable it.

**Owner recovery.** Normal sign-in requires the owner password, either enrolled passkey and an allowed IP address. Keep the emergency code separate from admin invitation keys and citizen recovery codes. Store only a salted hash, limit attempts and keep credentials out of logs.

| Situation | Required proof | Permitted action |
| --- | --- | --- |
| One passkey lost | Password and remaining passkey from an allowed IP address | Revoke the missing credential, enroll a replacement and test it. |
| Both passkeys lost | Password and unused emergency code from an allowed IP address | Open a short-lived session restricted to restoring the two passkeys. Deny access to dashboards, records, approvals, invitations and network settings. |
| Missing required proof or outside the allowed network | Requirements unmet | Deny recovery. Keep the original owner and the one-time setup lock intact. |

**Proposed emergency enrollment.** Reserve the code for one short-lived recovery attempt, revoke owner sessions, disable the lost passkeys and notify the owner. Stage both replacements and test them before granting access. Show the next offline code once and require confirmation that the owner saved it. In one transaction consume the old code, activate the new credentials, close recovery and record the event. Require a fresh normal sign-in before any admin action.

**Interrupted recovery.** If the attempt expires before that transaction, discard all staged credentials and release the reservation. Keep the lost passkeys disabled. Restart only with all required proofs and the still-unused code. Test interruption before and after the transaction. The old and new codes must never be valid together.

**Owner recovery checks.** Test loss of one device and both devices. Race two requests using the same code and verify only one session starts. Check the IP restriction on every recovery action. Reject citizen codes, admin invitation keys and email alone. Try a staff approval through the API during recovery. Confirm that no recovery path creates another owner, changes the IP allowlist or reopens first-time setup.

**Proposed special admin key.** The owner issues a different expiring, revocable, single-use key per invited email and deployment. Require it to submit an admin application. Keep the invitation separate from final approval. The owner inspects the application and confirms approval with a fresh passkey. An invitation, URL or email code alone grants no admin permissions.

**Proposed portal protections.** Use HTTPS and restrict admin registration, sign-in, dashboards and APIs to allowed IP addresses. Use an opaque invitation reference and keep long-lived secrets out of URLs and logs. Record who invited, reviewed and activated each account and when. Test expired, revoked, reused and wrong-address invitations as well as concurrent attempts to claim the first admin.

### Changing an approved role

**Require a separate review for each person.** Every change involving a citizen, worker or OIC requires multiple checks and fresh admin 2FA, including changes by the owner. The current role stays in force until approval. Profile edits, bulk updates and ordinary account management cannot change a role directly. Keep suspensions separate so admins can revoke unsafe access during a pending review.

**Proposed review sequence**

1. Identify the person, current and proposed roles, municipality and division. Record the reason and supporting authorization. For new staff access, verify the required staff application and identity details.
2. Check the acting admin’s authority and the person’s current status. Show exactly which permissions will be gained or lost. Identify open assignments and arrange handover without altering historical authorship. Prevent self-approval, including approval of work the person submitted under a previous role.
3. Have the admin review the final details and confirm with fresh passkey-based 2FA. Bind approval to that person, change and scope. Restart review if the details, assignments or authority change before approval.
4. Apply the approved change once, revoke affected sessions and notify the person. Require fresh sign-in and enrollment of the new role’s required factors before access. Preserve the prior role, new role, reviewer, reason and timestamps in the audit history.

**Acceptance checks.** Test a worker becoming an OIC while a task is open. Confirm the old session loses access, the task remains accounted for and the new OIC cannot verify their own earlier submission. Verify that canceling approval leaves the role unchanged. Reject a reused confirmation, a changed target, a direct profile edit and an ordinary admin’s attempt to grant administrator access.

### One verified identity with separate profiles

**Personal profile.** Preserve the citizen’s reports, drafts, evidence and history when the person joins a division or changes jobs. A personal sign-in, Google link or password reset cannot activate professional access.

**Professional profile.** Associate the approved staff appointment with the same verified person. Keep work assignments, privileges, notifications and approvals separate. Verify the staff application and the link to the existing identity before granting access. Matching a name or email address alone cannot establish employment.

**Conflicts of interest.** Check the underlying person when routing and authorizing each case. A worker, OIC or admin cannot use professional access to inspect, assign, verify, close or decide a dispute on their own citizen complaint. The restriction follows the person across promotions, transfers and sign-in methods.

**Proposed fallback.** Route the case to another eligible reviewer. When none is available, show the citizen that independent review is pending. Keep the simulation available. Do not give a conflicted employee special access or send private evidence outside the authorized municipality.

**Acceptance checks.** Have a citizen submit a report and later join its department. Verify the report remains visible in the citizen profile and absent from that employee’s staff map, queue, search and notifications. Check direct case and media access. Sign back in as the citizen and confirm there is no staff data in the session. Repeat with the seeded owner as the only admin.

### Worker assignments and temporary supervision

**Primary OIC.** Each worker belongs to a department and reports to a primary OIC. Allow authorized temporary reassignment for leave, emergencies or workload balancing. Record the reason and preserve the worker’s permanent appointment and prior task history.

**Routine handovers.** The primary OIC nominates an eligible covering OIC in the same division. Identify the workers, tasks, reason and start and end times. Each officer confirms the same request with a fresh passkey. A change to the scope or dates requires both confirmations again. No routine admin approval is needed. Notify the admin of the handover and give the admin authority to revoke it. Permanent appointments and role changes follow their own approval process.

**Activation and scope.** Before acceptance, share only the summary needed to decide whether to cover the work. No case access passes through the handover until both confirmations are recorded and the start time arrives. Verify current assignments, coverage, conflicts and account status when activating and before every decision. Only one OIC may supervise a task at a time. Reject overlapping handovers. Preserve deadlines, previous authorship and all evidence. Workers see only their own assigned tasks.

**Admin oversight and emergencies.** For a suspension, conflict or unexpected absence, an authorized admin can assign an eligible replacement directly. Require a reason and fresh admin 2FA for an override or revocation. Notify the affected officers and workers. Record nominations, confirmations, activation, revocation, expiry and reassignment in the audit history. Suspending an officer immediately removes that officer’s access, even while a handover is pending.

**Example.** A Drainage OIC arranges two days of coverage for one inspection. If the case transfers to Sanitation, end the temporary Drainage assignment immediately. The end of the two days cannot return that case to Drainage.

**End of coverage.** Remove temporary permissions on expiry, revocation or loss of eligibility. Return unfinished tasks only if they still belong to the original team and the primary OIC is eligible and available. Otherwise alert an authorized admin to appoint a replacement. Keep pending work visible for reassignment and preserve its current stage and evidence. A late notification or timer cannot extend access.

**Acceptance checks.** Give a worker two tasks and transfer supervision of only one. Check permissions before acceptance, before the start time and during active coverage. Edit a confirmed handover and reject the old confirmations. End coverage while a review is open and reject the late approval. Test simultaneous requests, suspension of either officer, admin revocation and transfer to another department. Verify that no suspended account regains access and no task has two supervisors.

## Required incident location

**Submission rule.** A citizen can save an incomplete draft. Before registering any complaint, including a private simulation or a linked recurrence, require the citizen to confirm the precise spot where the issue exists. A city, postal code, approximate landmark, profile address, default map center or embedded photo location alone cannot satisfy this requirement. A street name or landmark can help a worker find the exact spot.

**Proposed interaction.** Let the citizen place a pin on a zoomable map, adjust it with touch or keyboard, or enter coordinates directly. Offer “Use my current location” only on request. If used, show the estimated accuracy radius and allow correction. Someone reporting from home can select the affected drain across town without sharing their current position. Show the chosen point on a final review screen with “Confirm issue location.” Moving the pin clears the confirmation. Keep manual entry available when device permission is denied, map tiles fail or address lookup is unavailable. See [maps and search](./PLANNING_RESEARCH.md#maps-and-search).

**Validation and privacy.** Check for a valid, explicitly confirmed point on the server before issuing a receipt. Reject missing, nonnumeric or out-of-range coordinates and stale confirmations. Keep the draft on error. Store the selected incident point in PostGIS with the confirmation time and source. Discard unused device readings. Keep exact coordinates out of public maps, analytics, model inputs and notification emails. Limit access to the reporter and people authorized for this case or a requested boundary review.

**Field verification.** A confirmed pin tells workers where to inspect. It cannot prove that the citizen visited the site or that the fault exists. Record the worker’s observed location separately. If it differs, preserve the original point, flag the discrepancy for the OIC and recheck coverage before assigning work at the corrected location. Record corrections as new entries with the reason, actor and time.

## New Barrackpore demonstration

**Map and coverage.** Use the [municipal location references](./PLANNING_RESEARCH.md#new-barrackpore) to center the map. Confirm ward geometry, currency and permission to reuse it before displaying official boundaries. Until then, use clearly labeled demonstration areas. Never infer a ward from the map center or a Kolkata postal address alone.

**Proposed walkthrough.** Use a fictional blocked drain near New Barrackpore railway station. A citizen adds a photo and a voice note. Staff can demonstrate routing, a transfer to Sanitation, reassignment of a worker and the seven-day verification window. Keep the scenario separate from real reports.

**Acceptance checks.** Start with location access denied. Verify that the homepage shows a fictional neighborhood without a city label. Open the regional demo separately and check that its map centers on the configured area. Test a point inside a configured service area, a point at an ambiguous boundary and one elsewhere in India. Keep simulation available in all three cases. Offer staff review only for a confirmed match and with consent.

**Citizen submissions.** Preserve the original wording of typed reports and voice notes. Test that a Bengali street name entered in an English form survives saving, reopening and authorized staff review. Play back recordings in the language spoken. The English launch does not depend on a transcription or translation service.

## Departments and reporting categories

All eight departments accept private reports from the first release. Staff coverage depends on the incident location and category. The final column identifies the initial training targets. Each category must pass evaluation before automatic suggestions are enabled.

| Department | Citizen reporting categories | First ML targets |
| --- | --- | --- |
| Roads and Infrastructure | Potholes, damaged roads, broken footpaths | Potholes, damaged roads |
| Electrical | Broken streetlights, exposed wiring | Later evaluation |
| Sanitation | Garbage accumulation, overflowing dustbins | Garbage accumulation |
| Drainage | Blocked drains, waterlogging, open manholes | Later evaluation |
| Water Supply | Pipeline leakage, water wastage | Later evaluation |
| Environment | Fallen trees, illegal dumping | Later evaluation |
| Public Infrastructure | Damaged public property, broken signage | Later evaluation |
| General | Other civic issues | Manual assessment |

**Coverage check.** Submit a safe, relevant example for each category. Verify that missing model support never forces the citizen to select one of the three training targets. Confirm that each supported suggestion can be traced to an evaluated model version.

## How private reports progress

**One complaint, two independent timelines.** A citizen can start the guided simulation immediately and request staff review before, during or after the walkthrough. Both timelines refer to the same original submission. Neither path dispatches a real municipal crew.

**Staff review starts on request.** For a covered case, show “Review not requested” and keep it out of staff queues until the citizen opts in. Explain which municipality and department will receive the report, what evidence they can view and how transfers within that municipality work. Record that authorization. Start the review at “Awaiting review” using the original report and current evidence. If simulation-only evidence has expired, require fresh safety-cleared evidence including a firsthand photo and a newly confirmed pin before routing. A repeated request returns the existing review without creating a duplicate or resetting progress.

**When coverage changes.** An uncovered report remains private and displays “Staff review unavailable for this location or category.” Adding coverage makes a review request possible. The citizen still has to opt in. No government office gains access to existing demo reports through a change in coverage.

### Ambiguous service boundaries

**Admin review first.** A precise point can still fall on a shared boundary or match overlapping areas. Register the private complaint if all required information is present. Leave simulation-only cases private. When a citizen wants staff review and routing is unclear, explain that an authorized admin needs the pin and category to check coverage. Ask permission for this limited review before sharing those details. Show “Service area under review.” Keep photos, voice notes and unrelated personal information out of the routing queue.

**Resolve jurisdiction.** The admin first checks the confirmed pin against the relevant boundary records and category. Ask the citizen for a landmark or corrected pin only if those records are insufficient. Never require moving an accurate pin to force a match. Record the reason, service area version and decision. Keep unresolved cases pending and allow the private walkthrough to continue. When resolved, identify the destination and obtain staff review consent before granting the receiving team access.

**Active cases.** If a boundary changes during an inspection, continue work where the current team remains authorized. If its authority becomes uncertain, pause affected access and refer the routing details to an authorized admin. Preserve the assignment history, deadlines, evidence and progress. The outgoing team stays accountable for its previous work. Do not share evidence with competing teams. After the admin resolves coverage, apply the existing rules for transfers within and across municipalities.

### Independent timeline permissions

| Decision | Guided simulation | Staff review |
| --- | --- | --- |
| Who moves the case forward? | The citizen steps through a labeled simulation without gaining staff permissions. | The OIC assigns work, workers submit evidence, the OIC verifies each stage and an admin reviews completion. |
| Who sees the evidence? | Starting a walkthrough does not share the case with demonstration staff. | Explain what staff will see and record the citizen’s explicit choice before granting access to authorized staff for this case. |
| What counts as approval? | Simulated steps illustrate the process and cannot authorize staff actions. | Staff use their own accounts and required two-factor checks. The case waits if nobody acts. |
| What does closure mean? | The walkthrough ended. | After admin approval, the citizen confirmed the demo outcome or the seven-day window expired without confirmation. Neither outcome certifies a real repair. |

Keep both histories visible to the citizen. An action on one timeline cannot advance, close, reset or overwrite the other. Clearly label simulated activity and exclude it from staff performance measures.

For example, a citizen reports a pothole and tries the walkthrough while an OIC reviews the case.

| Action on the same complaint | Walkthrough | Staff review |
| --- | --- | --- |
| Citizen starts the walkthrough | Simulated inspection | Review not requested |
| Citizen requests staff review | Simulated inspection | Awaiting review |
| OIC assigns a worker | Simulated inspection | Worker assigned |
| Citizen finishes the walkthrough | Simulation complete | Worker assigned |

### Transfers between departments

**Within the authorized municipality.** The current OIC can redirect a case to an eligible department with a recorded reason. The initial staff review request covers this transfer. Recheck the destination’s service area and category, then transfer responsibility and notify the citizen of the reason and destination. A model suggestion alone cannot trigger a transfer.

**Across municipalities.** Show the citizen the proposed municipality, receiving team, reason and evidence to be shared. Require fresh approval for that destination before granting access. Recheck coverage at the time of transfer. While approval is pending, declined or absent, the current team remains responsible. Unclear boundaries or missing coverage must never expand access automatically.

**Preserve responsibility and history.** Transfer one case, end the outgoing team’s active assignments and revoke its ordinary case access. Keep the original receipt time, prior assignments, deadlines and time spent with each department visible for audit. A transfer cannot erase delays, reset elapsed time or count as a resolution. Neither path turns a demonstration into an official complaint.

### Hierarchical approval for corrections

**Preserve every submission.** A worker who discovers that part of a reported repair remains unfinished can submit a correction linked to the original update. Keep the original status, evidence, author and time. Record the reason and supporting evidence separately. An OIC correcting their own decision follows the same process.

| Record being corrected | Required reviewer | Example of an approved correction |
| --- | --- | --- |
| Worker update awaiting verification | Assigned OIC | Record a new decision requesting further work. |
| Worker update already verified by an OIC | Admin | Identify the stage that needs further work and flag affected approvals. |
| OIC decision, including a verification or rejection | Admin | Append the corrected decision and its justification. |

**Approve with fresh 2FA.** Check the reviewer’s current authority and the stage’s current state when saving the decision. Prevent self-approval. Record the reviewer, time, outcome and reason for approval or rejection. A rejection leaves the prior status in effect. An approval adds a new entry and preserves the entire chain.

**Handle simultaneous actions.** A pending correction blocks verification of the affected update and final closure. If verification was recorded first, send the correction to an admin. An OIC cannot use an older dashboard view to approve a correction after verification.

### Seven-day citizen verification window

**Start the window on admin approval.** Once an admin approves the OIC’s completion report, mark the staff case “Awaiting citizen verification.” Notify the reporting citizen and show the completion evidence, deadline and options to confirm or dispute. Identify the demonstration clearly. Only the reporting citizen can provide citizen confirmation.

| Response | Staff timeline | Reporting |
| --- | --- | --- |
| Citizen confirms within seven days | Close immediately as “Citizen confirmed” | Count as confirmed once. |
| Citizen disputes within seven days | Pause closure and send the dispute for admin investigation. Allow a reason and optional supporting evidence. | Keep the case out of closed totals during investigation. |
| No response after seven days | Close automatically as “Closed without citizen confirmation” unless a dispute or correction is pending. | Report separately from confirmed outcomes. |

**Preserve prior decisions.** If further work is required, continue on the same case and retain the original completion report. Record a new approval and deadline for the revised completion. An earlier timer cannot close a later review. Investigate suspected false completion separately from the citizen’s request for further work.

### Reopening a complaint or reporting a recurrence

**Incomplete work.** From a closed case, the reporting citizen can explain why the original problem remains and provide supporting evidence. An admin investigates and records a reasoned decision. If upheld, reopen the same complaint ID, retain the original closure and any evidence still within its retention period, and return the affected stage for further work. If declined, preserve the closure and show the citizen the decision and reason.

**Recurring problem.** If the repair succeeded and the issue later returned, create a new report linked to the original. Require fresh evidence, a newly confirmed pin and a new staff review opt-in. Preserve the old resolution and its dates. Linking cases must never grant access to the other case’s private evidence or extend the original evidence window.

**Performance measures.** Count a reopened case once in the current workload and remove it from current closed totals. Preserve the original closure event for audit. Count a recurrence as a separate incident. Keep simulated events out of both measures. Remove withdrawn cases from active queues, count them separately and exclude them from successful repair totals.

### Closed cases and minimum complaint history

**90 days of evidence access.** The reporting citizen can view the case photos, voice notes and precise incident pin for 90 days after staff closure. Start at the recorded closure time, either when the citizen confirms or when the seven-day verification period ends without an outstanding dispute or correction. Admin approval alone does not start the 90 days. Display the expiry date. Enforce expiry on the server even if cleanup runs late. Ending a simulation cannot start or shorten the staff case window.

**Account-lifetime history.** Retain the minimal private summary of each registered complaint for as long as the citizen account exists. Preserve it through inactivity, changes of sign-in method, recovery and staff appointments. Enforce access restrictions during a suspension. An authorized citizen can still identify past work, request reopening or report a recurrence years after the evidence window expires. Distinguish a simulated outcome, a citizen-confirmed repair and a closure without confirmation. Retain original decisions separately in a restricted audit record under its own retention rules.

| Proposed fields in the citizen’s summary | Reason to keep them |
| --- | --- |
| Complaint ID, category and responsible department | Identify the original case and team. |
| Broad service area, where needed to distinguish reports | Distinguish two reports of the same type without retaining a street address in the summary. |
| Report date, key status dates, closure date and confirmation outcome | Establish what happened and when. |
| Short resolution summary and authorized references to reopenings or recurrences | Explain the work done and connect later cases. |

**Keep the summary small.** Reference the citizen account for access control without copying contact details. Exclude photos, thumbnails, file links, audio, transcripts, raw descriptions, full reports, staff personal details, exact coordinates and precise landmarks. Generate the resolution summary from approved non-sensitive fields. Keep simulation and staff events distinguishable. Future analysis should use aggregate outcomes and recurrence counts wherever possible.

**Example after expiry.** A drain blocks again four months after a confirmed repair. The citizen can find the old Drainage record by its ID, area and dates. They can attach current evidence and confirm a new pin for a linked recurrence. If the original work was never completed, they can request reopening instead. Neither action restores old media automatically.

**Ongoing work.** Preserve access needed for active disputes, investigations and approved reopenings. Check the current role and assignment before each staff request. Do not extend a worker’s access just because the citizen can still see the record. A citizen can provide new evidence after the original media leaves the dashboard. Keep each closure time associated with the evidence for that work cycle. When a reopened case closes again, the new 90-day window covers the new cycle and cannot silently restore expired files from the earlier one.

**Storage and deletion.** Ending dashboard access and deleting a file are separate actions. Define storage and deletion rules for abandoned drafts, simulation-only cases, account records, case evidence, abuse records, training copies and backups before public intake. Pause deletion for a valid preservation requirement. Keep restricted copies outside normal dashboards and training. Test shared photos, reopening, withdrawal of training consent and backup restoration. See [retention research](./PLANNING_RESEARCH.md#retention-and-access).

### Automatic cleanup for drafts and simulations

**Balanced retention.** Display the expiry date and warn the citizen before access ends. Use the last deliberate action on the specific record. Background processing, notification delivery, sign-in and automatic refreshes never reset a timer.

| Record | Expiry rule | What remains available |
| --- | --- | --- |
| Unsubmitted draft | Expire 7 days after creation or the last saved edit, whichever is later. | No complaint ID or summary exists. Remove the draft and clean up eligible attachments. |
| Registered complaint without staff review | Expire access to photos, voice notes and the exact pin 90 days after registration or the last deliberate simulation action, whichever is later. | Keep the complaint ID and minimal private history for the account’s lifetime. Preserve simulation progress without embedded evidence. |
| Pending or active staff review | Stop the simulation-only timer when the authorized request is recorded. Protect evidence needed for pending reviews, disputes and investigations. | Apply the [staff closure window](#closed-cases-and-minimum-complaint-history) after resolution. Simulation activity cannot reset it. |

**Safe cleanup.** Enforce expiry when serving a request, even if the cleanup job runs late. Before expiring a record, recheck its current version, last activity, review status and any preservation requirement in the same transaction. Mark eligible attachments for cleanup. Before physical removal, verify that no other authorized case or protected record still needs the file. Retrying cleanup must be safe. Record the outcome without copying the evidence.

**Late staff review.** If staff review is recorded before the deadline, cancel the pending simulation cleanup. If evidence access has already expired, ask for fresh photos and confirmation of the incident pin on the existing complaint. Recheck the firsthand photo requirement, safety, coverage and sharing consent. Preserve the ID and previous history. Never silently restore an expired attachment.

### Citizen account deletion and automatic withdrawal

**Before confirmation.** Show the citizen how many unresolved complaints will be withdrawn. Explain what happens to their history and pending work. Require fresh authentication before deletion. Keep a separate professional appointment and its work records intact. Deleting the citizen profile cannot remove staff responsibilities or change professional permissions.

**Withdraw every unresolved complaint.** On confirmed deletion, revoke citizen sessions, stop routine notifications and append “Withdrawn by reporter” once to every unresolved complaint. This covers requests awaiting routing, assigned tasks, repairs in progress, pending approvals, reopened cases and cases awaiting citizen verification. Close outstanding review requests on previously completed cases without rewriting the original outcome. Retain the original authorship and dates of prior work. Discard unfinished drafts under the cleanup policy without creating a complaint. A municipality adopting the platform must define its own continuity policy.

**Stop pending actions.** End ordinary staff access to withdrawn complaints and their evidence. Cancel outstanding assignments, handovers, transfer requests, approvals and seven-day timers. Remove cases from staff maps and queues. Reject a later update from an open dashboard or queued job. Recheck the current case state before committing any late action. A repeated deletion request cannot create a second withdrawal. A withdrawal cannot confirm a repair.

**Separate withdrawal from deletion.** Remove the citizen’s private history from routine access. Delete or de-identify personal records when permitted. A later account using the same address or phone must never inherit previous cases. Continue any required independent investigation under restricted access. Preserve any evidence needed by a separate authorized case. Proposed default for optional training contributions is to stop further use on account deletion and apply the existing withdrawal process.

**Restricted records.** Keep unresolved investigations, documented enforcement decisions and required preservation records separate from everyday access. Account closure cannot erase a recorded suspension or automatically lift an approved registration block. Establish the allowed identifiers, review period, appeal process and deletion conditions before relying on a block. Confirm storage schedules and urgent escalation contacts before real uploads.

### Privacy and operational readiness

**Phase 4 builds the safeguards.** Use fictional cases and benign fixtures during development. Keep public registration and real intake disabled by default. Enforce that setting on the server, including routes that grant upload permission, accept media or finalize drafts. Keep sample cases available. Configure access, retention, holds and deletion by record type. Test with an adjustable clock and separate reviewer permissions. Use independently approved datasets for model evaluation.

**Phase 14 verifies readiness.** Resolve the [deferred decisions](#deferred-decisions) with the operator before opening real intake. Use simulated events to exercise an urgent report, a handoff to the backup contact and a preservation hold through release and deletion. Record the policy version, responsible role, test results and release decision. Store private contact details outside the repository. Verify that missing approval or a disabled intake setting prevents direct submissions and new upload grants, including from a previously opened form. Rehearse closing intake while preserving existing users’ access to history and appeals. Keep the sample walkthrough available if any prerequisite fails.

## First release acceptance checks

1. Sign in as a citizen and submit a pothole report with a safety-cleared firsthand photo and a confirmed pin. Repeat with a personal gallery photo missing location metadata. Test the form and API with only forwarded photos and verify no receipt, assignment or strike. Add a qualifying photo and retry. Expect one receipt for that draft. Check the classification response and the private receipt. Verify that refreshing the page preserves the case.
2. Open the map as a guest and then as a second citizen. Check that the report never appears, including in counts or clusters. Verify that both users are denied access to the first citizen’s report and evidence.
3. Follow the case to simulated closure. Check that the timeline distinguishes actual uploads and classification from simulated fieldwork, preserves earlier entries and never claims a real repair.
4. Confirm that starting a simulation creates no staff assignment. Verify that a citizen cannot submit an OIC approval through the walkthrough.
5. Explicitly request staff processing on an eligible case. Confirm that an authorized OIC can receive it and an unrelated worker cannot see it. With no staff action, the request stays pending. Complete a separate test with all staff roles and verify the approval history.
6. Request review after simulated closure. Retry the request from two tabs. Verify one complaint, one review and an unchanged simulation history. Confirm staff see only original evidence and staff records.
7. Complete the walkthrough while an OIC assigns a worker. Refresh both dashboards and verify that both actions persist in their own timelines. Repeat in reverse order and check that staff closure leaves an unfinished walkthrough available.
8. Configure one area for roads only. Check a pothole inside the area, a drain at the same pin and a pothole outside the area. All three support simulation. Only the first offers staff review. Extend coverage and verify that no existing case enters a queue automatically.
9. Transfer an overdue Drainage case to Sanitation in the same municipality. Check that the citizen gets a notice without a second approval prompt, the previous worker loses access and the new team sees the original deadline. Verify that the delay remains attributed to the previous team and the resolution count stays unchanged.
10. Repeat with a different municipality. Verify that its staff cannot view the case or photos before approval. Test refusal, missing coverage and an unanswered request. After approval with valid coverage, retry the transfer and confirm a single handover.
11. Submit a worker correction before and after verification. Verify the assigned OIC can approve only the first and an admin must approve the second. Check that correcting an OIC decision always requires an admin. Try self-approval, missing 2FA and repeated requests. Confirm the original evidence and all recorded decisions remain intact.
12. Submit a correction and a stage verification from separate sessions in both orders. Verify that a pending correction prevents verification and closure, while a completed verification routes the correction to an admin. Confirm that neither action affects the simulation.
13. Test confirmation on day one, a dispute just before expiry and no reply for seven days. Verify the three outcomes and their separate counts. A dispute recorded before expiry must prevent automatic closure even when the scheduled check runs concurrently.
14. Run the expiry check twice and again after simulated downtime. Verify a single closure per eligible case, a single notification and no automatic closure during a pending correction or dispute. Test that a stale timer cannot close a newly approved work cycle.
15. Challenge both a citizen-confirmed closure and a closure without a response. Test approved and declined requests. An approved reopening preserves the same ID, records the reason and prevents double counting. A subsequent completion starts a fresh seven-day window.
16. Report a repair that failed later. Verify a new linked ID, fresh review consent, a separate timeline and unchanged original completion. Confirm that a user authorized for only one case cannot read the other through the link.
17. Save a draft with valid photos and no pin. Confirm the form and API both prevent registration. Deny device location, select a precise incident point away from the reporter’s address and confirm it. Move the pin and verify submission requires a new confirmation. Test invalid coordinates, an inaccurate device reading and unavailable map tiles.
18. Submit a confirmed point on a shared edge. Keep it private until the citizen requests routing help. Resolve one case from boundary records alone and another after clarification. Verify that neither candidate team gets evidence before authorization. Repeat after a boundary change during inspection and verify the existing history, deadlines and transfer consent rules.
19. Start with two views of one pothole and one photo of a separate garbage pile. Accept the suggested split, confirm each pin and submit only the pothole. Verify one receipt and one editable private draft. Submit the second later and request staff review for just one complaint. Confirm independent tracking, access, assignments and closure. Repeat with a failed submission, a retry and a rejected split suggestion. Move the only firsthand photo to the first draft. Verify that the second stays editable without a receipt until it has its own qualifying evidence.
20. Stop only the category classifier and submit a complaint with a safety-cleared firsthand photo. Verify a separate draft containing only downloaded third-party images stays unregistered during the outage. Verify an immediate receipt after the database commit, manual category selection, optional staff review and a visible pending status. Close the browser. Restore classification and deliver the result twice. Confirm one complaint, one recorded result and no automatic change to routing or a completed OIC decision. Repeat with safety screening offline and verify that unchecked photos stay in a draft without a complaint ID.
21. For each closure outcome, check the instant before and at 90 days after closure. Confirm expired evidence disappears from the dashboard, API, downloads, thumbnails, map and exports even if cleanup has not run. Advance the test clock by several years. Sign in again and verify the summary remains private and usable for reopening or a linked recurrence with fresh evidence. Check a dispute, a shared photo and a second closure on the same case. Verify that neither a new closure nor an audit hold makes expired evidence visible again. Close the account and verify that a different account using the same email cannot inherit its history.
22. Test draft expiry at 7 days and simulation evidence expiry at 90 days. Save an edit just before expiry and confirm only that draft gets a new deadline. Race staff opt-in against cleanup in both orders. Confirm that a timely request preserves the files and a later request requires fresh evidence on the same ID. Run cleanup twice with an attachment shared by two cases and verify the other case remains intact.
23. Delete a citizen profile with an assigned inspection, a complaint awaiting citizen confirmation, a previously closed complaint and a separate professional appointment. Retry deletion and run the expired confirmation timer. Verify exactly two withdrawals, no additional successful repair, unchanged historical closure and no ordinary case access. Reject pending worker updates and late OIC approvals. Verify the professional appointment, unrelated tasks, restricted investigation and enforcement records remain intact.

## Rebuilding the image classifier

**Start fresh.** No original datasets, notebooks, training code, trained models or personal collection of civic photographs are available. Build the first baseline from reviewed, licensed public datasets. No personal photography or live complaints are needed to start. The original project has no available benchmark for a performance comparison.

### Training without personal photos

| Context | Eligible images | Boundary |
| --- | --- | --- |
| Baseline training | Approved files from versioned datasets, including phone photos published by their creators | Record origins, licenses, labels and review status. Exclude unresolved rights, sensitive content and all citizen contributions. |
| Evaluation | Independent scenes reserved before fitting. Include published phone photographs, transformed copies and distinct sources where possible. | Keep every variant of a scene together. A downloaded phone photo can test visual classification. A file-picker upload alone cannot test the live camera workflow. |
| Development and sample walkthrough | Synthetic cases and separately cleared sample images with appropriate display rights and credits | Run source declarations as fictional test inputs. A sample cannot create a citizen complaint, enter a staff queue or become a training contribution. |
| Real submissions | At least one safety-cleared photo the citizen took at the site, plus permitted supporting images | Registration rules remain unchanged. Processing an image to answer a complaint gives no permission to train on it. |

**Dataset intake.** Start with the [public dataset shortlist and review procedure](./PLANNING_RESEARCH.md#public-dataset-review). Check the source record and the files before approval. Track each source and version, creator, attribution, original file ID, checksum, scene group, capture context if known, category labels including unknowns, rights, privacy checks, review status, rejection reason and split in a machine-readable manifest. Keep file paths and checksums private when appropriate. Maintain a reproducible import procedure and attribution file. Do not commit raw archives or publish restricted examples.

**What accuracy means.** Score visual categories independently of where the file came from. Compare performance by source, phone viewpoint, light, weather, compression and category. Test the same approved image through equivalent preprocessing paths to detect rotation, color or resize differences. For device tests, use benign fixtures to verify permissions and capture. Report local live-scene accuracy as unmeasured until independently labeled local examples are available. A successful camera test or a public benchmark cannot establish that result.

**Training environment.** Use Google Colab Free for Phase 5 baseline training with approved, non-sensitive images. Free GPU access varies. Save resumable checkpoints outside the temporary runtime after every epoch. If GPU access ends, pause and resume later or use a small CPU run for verification. Never buy compute units or upgrade. Keep private citizen submissions and enhanced models out of the baseline notebook. Use the development laptop for small data checks, ONNX export checks and CPU inference. Measure deployment performance separately on the target service. See [training and evaluation notes](./PLANNING_RESEARCH.md#photo-evidence).

**Phase 5 recommendation for owner review.** Start with PyTorch transfer learning on MobileNetV3 Small. Give each visible issue its own score so one photo can support multiple categories. Ignore unannotated labels during training. Compare a frozen feature extractor with fine-tuning, then select thresholds per category on validation data. Require a reproducible calculation check, independent evaluation, confidence calibration and a comparison against exported CPU results. Review the [training formulas and worked example](./PLANNING_RESEARCH.md#training-math-and-verification) with the owner before training. Keep safety screening separate. A category score cannot prove a photograph is authentic or a repair has occurred.

### Learning methods and scope

| Method | Status for Phase 5 | Use in FixMyCity |
| --- | --- | --- |
| Supervised learning | Planned baseline | Train the classifier on reviewed labels. A photograph can show both a pothole and garbage. Measure each category separately on unseen incidents. |
| Unsupervised learning | Planned dataset review experiment | Group visually similar images using image embeddings without category labels. Inspect candidate duplicates before splitting the dataset. Compare against a simple duplicate check and record missed duplicates, false matches and review time. Grouping alone cannot merge complaints or reject evidence. |
| Active learning | Planned labeling experiment | Select uncertain training examples for human labeling. Compare with randomly selected examples at an equal labeling budget. Keep test images out of selection and require explicit consent for citizen contributions. |
| Reinforcement learning | Future research only | Category verification provides a supervised label. There is no defined sequence of decisions and rewards for this task. Reconsider only for a separate problem with a measurable objective, safe offline evaluation and a simpler baseline. |

Retrain offline on approved, versioned data. Keep new weights out of production until evaluation and release review pass. Citizen choices and OIC actions never update the live model automatically.

### First ML milestone

**Expand one category at a time.** Begin training and evaluation with potholes, damaged roads and garbage accumulation. Track support separately for each category in both deployments. When a class is unsupported, explain the limitation and preserve the unverified reporting path after safety screening. Test each additional category before enabling it.

**Proposed label definitions.** Distinguish visible potholes from other road damage such as cracks and surface deterioration. Allow both labels on the same scene if both are visible. Include examples of damaged roads without potholes. A “no pothole” label alone cannot establish that a road is undamaged. A garbage pile can support a sanitation report without establishing that someone dumped it illegally.

### Proposed evaluation steps

| Step | Evidence needed to proceed |
| --- | --- |
| Check sources | Document the version, origins, labels, reuse terms, required credits and limits for each source. Exclude material with unresolved permissions. |
| Review examples | Check for incorrect labels, duplicates and private details. Treat “no pothole” and “no garbage” as separate labels. A photo may show both issues or neither. |
| Prepare an independent test | Group photos from the same incident or scene together. Reserve licensed phone photos from different scenes and, where feasible, an independent source. Include unrelated images. Document missing geographic coverage. |
| Compare lightweight models | Try transfer learning with an approved pretrained model to limit training cost. Measure mistakes per category, how often review is needed and response time for one and three photos. |
| Decide which classes to enable | Document performance on unseen examples, limitations and unsupported classes. Enable suggestions only for categories that meet agreed criteria. Record the results before planning the next training phase. |

See [candidate datasets and model research](./PLANNING_RESEARCH.md#photo-evidence). Choosing a public dataset does not authorize training on private citizen submissions.

### Optional photo contributions for model improvement

**Controlled improvement cycle.** Classify each new submission using the current approved model. Only separately opted-in, rights-cleared, de-identified copies may enter a restricted review pool. Keep third-party supporting photos out of that pool. Review labels independently of the prediction, resolve disagreements and exclude uncertain examples from supervised targets. When enough new reviewed examples exist, propose a versioned offline training run for the hosted enhanced model. Never treat the model's own guess, a user's category or a completed repair as the ground truth for an image.

Compare the candidate with the deployed model on the same independent benchmark and on disjoint, reviewed local cases when available. Check category errors, calibration, review rates, memory and latency. Record any regressions. Require release approval and a tested rollback before promotion. If consent, secure free compute or evaluation coverage is insufficient, retain the current approved model. Do not upload citizen photos to the public baseline notebook.

**Ask separately for each photo.** Keep contributions off by default. A citizen can choose individual photographs for model improvement. Submitting a report, receiving a classification or requesting staff review gives no training permission. Declining has no effect on access, priority, review or resolution. A replacement image needs its own consent.

**Review before training.** Check usage rights, image safety and labels. Remove location metadata and screen for faces, number plates, visible addresses and other identifying details. Redact or reject unsuitable examples. Exclude private account details, precise coordinates, voice notes and simulated decisions. Only reviewed copies with a verified label can enter a versioned training set.

**Proposed consent record.** Show the purpose and intended deployments before consent. Record the exact photo version, permission scope, notice version and time separately from the training copy. Keep a restricted record of which datasets and model versions used each contribution. The standalone classification service cannot collect training examples from incoming requests.

**Proposed withdrawal process.** Let citizens withdraw permission for a selected photo without changing their complaint or either timeline. Stop new training use, remove the training copy and its derivatives from active datasets, and check for training runs or releases that used it. Affected models may need replacement or retraining. Explain the limits of withdrawal before opt-in. See [consent and model research](./PLANNING_RESEARCH.md#photo-contributions-and-withdrawal).

**Acceptance checks.** Submit three photos, opt in for only the second and confirm that only its reviewed copy is eligible. Replace it and check that the replacement is excluded. Withdraw before a training run and verify exclusion from the next run while the report remains available. Repeat after a test run and verify the affected model versions can be identified.

### Separate baseline and enhanced models

| Model | Permitted training sources | Deployment |
| --- | --- | --- |
| Baseline | Approved public datasets and independently collected examples with suitable rights | External installations of the full platform or standalone service. Also the starting model and fallback for hosted FixMyCity. |
| Enhanced | Baseline sources plus reviewed photographs with explicit contribution consent | Hosted FixMyCity only, after evaluation shows a benefit. |

**Keep releases separate.** Maintain independent version histories and training records. A baseline update must never use citizen contributions, enhanced model weights or predictions from the enhanced model as training labels. Exclude private uploads, contribution records and enhanced artifacts from public repositories and handover packages.

**Verify every release.** Compare both models on the same independently sourced test set. Report errors, review rates and processing time by category and model version. A release check must reject an external package that includes an enhanced model or lacks a traceable baseline source. Test a clean installation with no access to the hosted project. Verify that the hosted service can revert to a known baseline.

## Independent classification service

An existing portal must be able to submit civic photos and receive classification results without creating a FixMyCity account or complaint. The receiving portal controls registration, assignment, access and closure. Keep the classifier independent of the platform’s user database and staff permissions.

### Proposed interface

- Use a documented, versioned API with credentials issued by the operator of the service. Share image preparation and inference code across deployments. The operator’s release configuration controls model availability. External callers cannot select the hosted enhanced model.
- Accept one to three photos and an optional category selected by the reporter. Omit the reporter’s name, phone number, account and exact coordinates. Remove embedded location metadata before sending images.
- Return per-photo findings keyed to the submitted photo references, an overall assessment, reasons for uncertainty and a model version. Allow several candidate labels and a possible split suggestion instead of forcing a single winning label across all photos. Distinguish an unsupported category, unclear evidence, invalid input and a temporary service failure. Do not infer the truth, date or exact location of an incident from a category score. The receiving application manages drafts, consent and submission.
- Keep inference separate from training. Process photos without storing them in service logs or adding them to a training set. Track operational metrics without personal data.
- Package the same classifier for on-demand use in the portfolio and independent operation by a department. Benchmark deployment options before selecting hosting.

### Proposed handover tests

Use clean environments to show that another team can operate each option. Give the team installation instructions, a sample area and synthetic cases. Keep portfolio accounts, credentials, complaints and media out of the handover.

1. Have the team create its own administrator, configure a division, assign staff and complete a sample report without access to the developer’s cloud accounts. Test backup, restore and rollback.
2. Run the same versioned classifier on the new machine with approved test images. Record hardware, model version and category definitions. Measure time spent processing images separately from upload and queue delays.
3. Compare one and three photos, first request and repeat requests. Report median and 95th percentile response times, memory, throughput, per-category errors and manual review rates. Agree on targets using real measurements before claiming suitability.
4. Start only the classifier with locally issued service credentials. Keep the FixMyCity website, account service and complaint database offline. Send the same test set from a sample client. Compare categories, reasons and review decisions against the full platform running the same baseline version.
5. Test a missing credential, empty input, a fourth photo, a damaged file and an unsupported category. Verify that callers can distinguish each outcome, no report is created, and logs contain no photo content. Test a failed model update and restore the previous version.

## Photo review and fault verification

**Register relevant, safe evidence even when the fault is uncertain.** For example, a daylight photo can show the reported streetlight without establishing a nighttime outage. Issue a private receipt marked “Fault unverified” and explain what the photo could not establish. Allow the walkthrough and offer staff review under the existing coverage and consent rules.

**Verify before repairs.** Workers can inspect the site while the fault remains unverified. Require a documented inspection and OIC approval before repair work begins. A classification score or simulated inspection cannot authorize work. Where coverage is unavailable, explain that no staff member is reviewing the case.

**Acceptance check.** Register a safe daytime streetlight photo, confirm the private receipt, then attempt to start repairs before inspection. Verify that the work remains blocked, including after the citizen completes a simulated repair.

### Photo source and incident verification

**At least one firsthand photograph per complaint.** Ask the citizen to confirm “I took this photo myself at the reported site.” Accept a live shot or a previously taken photo from their gallery, including their own photo retrieved from a backup. The declaration concerns who photographed the scene. Taking a screenshot or photographing another person's image does not qualify. A camera button, filename, timestamp or classification score alone cannot establish authorship. Record the declaration against the specific photo version. Keep the fault unverified until inspection.

**Supporting images.** Of the one to three photos, up to two may be downloaded or forwarded third-party images with permission to share and an explanation of their relevance. An unknown source cannot satisfy the firsthand requirement. If permission is unclear, ask the citizen to remove or replace the file. A written explanation can challenge a category decision but cannot replace a firsthand photograph.

**Enforce at registration.** Check the current attachments and declarations in the form and again on the server when committing the complaint. Require a safety-cleared firsthand photo for every new report, including each split draft and linked recurrence. Recheck after removal, replacement, reassignment between drafts and retries. A replacement needs a new declaration and screening. If none qualify, preserve the draft and valid attachments, issue no receipt and show “Add at least one photo you took at the site. You can take one now if it’s safe or choose one from your gallery.” This rule also applies during a category service outage. It does not require an active camera or device location permission.

**Evaluate each of the one to three attachments separately.** Record the upload route, the citizen's description of the source, safety decision, visible categories, unresolved questions about the place or time and any later inspection outcome separately. An image can clearly show a pothole while the incident at the confirmed pin remains unverified. Never assign a percentage to authenticity based on category confidence.

| Source | Ask or observe | What the result means |
| --- | --- | --- |
| Take a photo now | Request camera permission only when selected. Record use of the in-app camera flow and server receipt time. Stop the camera after capture or cancellation. | The app received an image during this session. The scene, physical camera and time of the pictured event remain unverified. |
| Choose an existing photo | Allow a camera roll or file upload, including after camera denial. Ask whether the citizen took it and when they last observed the issue, allowing “unsure”. | A genuine photo taken earlier can support a report from home. Missing metadata cannot establish reuse. |
| Downloaded, forwarded or third-party image | Ask whether the citizen has permission to share it and how it relates to the incident pin. Allow a source description without fetching any URL. Offer replacement if sharing permission is absent. | Mark the source as declared by the citizen. An online copy might show the same issue, a different location or only a similar problem. Third-party images qualify as supporting evidence only. |

**Uncertainty and privacy.** A gallery file can be a citizen's own photograph or a download. Keep “source unknown” available. An optional capture time or location, if present and approved for processing, is a clue only. Compare location with the incident pin only when appropriate and account for uncertainty. Never require device location or infer the incident from the uploader's current position. Strip private metadata from derivatives and model inputs. Keep the confirmed pin in the application. Never send photos to public reverse-image search services. A local similarity check cannot search the internet.

**Review safeguards.** Screen all routes before category analysis. Handle source uncertainty separately from safety violations. A possible reuse, missing metadata or declared download alone cannot cause a strike, cooldown, forced merge or account sanction. Preserve valid attachments when another needs replacing. Explain what is uncertain and offer clarification or a site photo when safe. Keep staff access subject to opt-in and coverage. An assigned worker's site inspection and OIC decision remain distinct from automated checks. The portfolio workflow must label simulated findings as such.

**Evaluation.** Use an authorized set with known origins. Test the same scene through the camera and gallery, a delayed upload from home, a consented photo downloaded from a test website, a different city's pothole, a screenshot, a crop, a recompressed copy, stripped metadata and a mixed submission. Include different views of the same site and similar but distinct sites. Check false reuse flags, missed copies, unknown-source rate and category precision and recall by source. Verify no unauthorized case details appear in the result. See [photo source tests](./PLANNING_RESEARCH.md#photo-source-checks).

### Category disagreements and routing

**AI recommends.** When a safe civic photo suggests another category, explain the suggestion and flag the disagreement. A prediction cannot change the category, grant staff access or trigger an abuse penalty.

**The citizen decides.** Let the citizen keep the original category or accept the suggestion. Check coverage against the confirmed category and incident pin. Show the receiving division before the citizen requests staff review. A second possible label creates no extra assignment.

**The OIC verifies.** After opt-in, the authorized OIC can confirm the category or initiate a redirect with a recorded reason. Preserve the original selection, model suggestion and version, citizen’s final choice and officer’s decision as separate records. Append each redirect to the staff timeline with the officer, time, source and destination. Keep the same complaint ID and earlier history. Verifying the category does not establish that the fault exists or authorize repairs.

| Citizen’s choice | Visible evidence | Example response |
| --- | --- | --- |
| Damaged road | A pothole surrounded by cracks | Offer the more specific pothole label. Keep the report within Roads and Infrastructure. |
| Blocked drain | Rubbish covering a drain | Ask whether the primary problem is drainage or garbage collection. Recheck coverage after the citizen confirms. |
| Streetlight | A streetlight the current model cannot classify | Explain the coverage limit. Allow an unverified report without forcing a different category. |

**Acceptance check.** Show a garbage suggestion for a blocked drain. Test both choices. Keeping Drainage must leave Sanitation without access. Accepting the suggestion must recheck Sanitation coverage before offering staff review. Verify that an unrelated OIC and a redirect without a reason are both rejected. No staff action changes the simulation.

### AI-assisted complaint splitting

**Suggest groups.** After safety screening, assess each cleared photo separately. If the evidence suggests distinct problems, show the proposed groups and explain why. Keep several views of the same fault together. Multiple labels on one scene, such as rubbish blocking a drain, do not by themselves establish that two repairs are needed. A model suggestion cannot register a case or contact a department.

**Let the citizen decide.** Show which photos belong to each proposed draft. Let the citizen move photos between groups, combine related views, add a missing category manually or decline the split. Keep manual grouping available for unsupported categories such as streetlights during the first ML milestone. Never claim a model recognized an issue it cannot classify.

**Confirm each draft.** On acceptance, prepare separate private drafts. For each, require one to three safety-cleared photos including a firsthand photograph, a confirmed category and a precise, separately confirmed incident location. Apply the relevance challenge rules separately to each draft. Offer to reuse the same pin for a shared crossing, but never infer a second location. Let the citizen choose which draft receives the description or voice note. Keep each draft editable and allow independent submission or deletion.

**Example.** Two photos show one pothole and a third shows a broken streetlight at the same crossing. Keep the pothole photos together. The citizen can identify the streetlight manually if that category is unsupported. After confirmation, the Roads complaint and Electrical complaint receive separate IDs. Each has its own staff review consent, coverage check, simulation, staff timeline, deadlines, verification window and reopening history. Closing one leaves the other unchanged.

**Proposed handling of a shared photo.** If one cleared photo shows two distinct faults, offer explicit reuse in both drafts. It satisfies the firsthand requirement in both only if the reporter personally photographed both issues at that site and confirms its use for each. Explain which teams could receive the same image. Never copy it automatically. Check access through each complaint separately. Removing a photo from one draft must preserve evidence still attached to another. Exclude shared copies of the same scene from different training and evaluation splits.

**Failure and privacy checks.** Retry submission using a distinct request identifier per draft. A successful retry must return the original receipt. A failed second submission leaves the first intact. Verify that staff cannot discover another complaint, another photo or a voice note through the original upload group. Confirm that a stale model result cannot regroup a draft after the citizen moves or replaces a photo. Test one fault with two plausible labels, two separate faults of the same category and a single photo deliberately reused for two reports.

### Unrelated photos and classification outages

**When a photo appears unrelated.** Identify the photo and explain the mismatch. Offer removal, replacement, a separate draft for another civic issue or “Explain how this photo helps.” Preserve the other photos and draft fields. An unsupported category, a disagreement about the category or an uncertain fault is insufficient to label a photo unrelated. A relevance flag never counts toward an upload cooldown.

**Citizen explanation.** Accept a written explanation tied to the specific safety-cleared photo and complaint. For example, a resident might explain that a shop entrance in a wide shot marks the spot where a drain overflows. Mark the evidence “Relevance disputed.” Issue a private receipt when all other submission requirements pass, even if this is the only photo. Keep the model result, evidence version and explanation together. A replacement needs fresh screening and cannot inherit the earlier explanation.

**Manual review.** After the citizen requests staff review, show the assigned OIC the cleared photo, explanation and reported issue. The OIC records a reasoned decision to accept the context or request clearer evidence. Notify the citizen and preserve the original record. Where no relevant evidence is accepted, keep the complaint open for clarification. Resolve outstanding relevance challenges before approving repairs. Accepting relevance does not verify the fault or replace inspection. If the citizen declines staff review or no eligible team exists, keep the walkthrough available and show that no officer is reviewing the evidence.

**Safety takes priority.** An unchecked, uncertain or safety-blocked attachment cannot enter the relevance review. A safety appeal follows [administrative review](#appeals-and-administrative-review) using decision records only. If a later safety decision restricts an image, stop serving it to the OIC and invalidate any pending review of that version.

**Acceptance checks.** Challenge a single cleared firsthand photo, register privately and verify no officer sees it before opt-in. Repeat without coverage. Request staff review on a covered case and test acceptance, a request for a better photo and a replacement arriving while the old review is open. Reject a stale decision or one by an unrelated OIC. Try attaching an explanation to a safety-blocked file and confirm it stays inaccessible. Verify that no relevance decision increments the abuse counter.

**Register immediately after safety clearance.** When category classification is slow or unavailable, allow manual grouping and category selection. Once the citizen confirms each complaint, save it with the confirmed pin, selected category, cleared photos and a pending classification job. Issue its ID after the transaction commits. Show “Classification pending” and let the citizen request staff review under normal coverage and consent rules. No category service response is required for a receipt. Never register an unchecked photo or waive other submission requirements.

**Staff review continues.** Flag the case for the assigned OIC to verify category and relevance. The OIC can proceed with inspection while classification is pending. Keep the classification state separate from both timelines, safety clearance and fault verification. A later model suggestion can inform the citizen and OIC. It cannot split, reroute, reject, reopen or resubmit an existing complaint, undo a human decision or count as a safety incident.

**Proposed retry design.** Save the job and complaint in one PostgreSQL transaction. Send only an opaque job reference to a background processor. Use the complaint ID, evidence revision and model version to recognize duplicate work. Verify access and safety clearance again before reading files. Retry temporary failures with increasing delays and a cap. When the service quota is exhausted, wait until it can run again. Show “Classification unavailable” if retries run out and keep manual review available. Record stale or duplicate callbacks without applying them twice. A scheduled check should recover missed jobs even after the browser closes.

### Mixed uploads

**Block the flagged photo and preserve the rest of the draft.** Screen each attachment separately. Identify the affected slot and explain how to remove or replace it. Keep cleared photos, location, category and description intact. Record the moderation event separately from the complaint history.

**Resume submission after correction.** Require the citizen to remove or replace every flagged attachment. Screen each replacement before accepting it. Allow submission with one to three cleared photos if the evidence meets the reporting rules. If removal leaves only supporting photos, keep the draft and ask for a firsthand replacement.

**Acceptance check.** Upload two valid photos and a third that triggers a simulated safety flag. Verify the server rejects submission while the third remains. Try a replacement that also fails. During the resulting cooldown, remove the blocked photo and submit the two cleared photos. In a separate test, let the pause expire and submit three photos after a cleared replacement. Only cleared photos may appear in either timeline or reach case staff.

### Progressive upload cooldowns

**Limit new uploads only.** Warn the citizen when an attachment is blocked. Repeated distinct flags trigger a temporary pause on new uploads. Further qualifying incidents can lengthen the pause. Show when uploads will resume and restore access automatically at expiry. Keep dashboards, complaint tracking, draft editing and appeals available.

**Count incidents fairly.** Count network retries and repeated scans of one upload once. Exclude service failures, inconclusive checks and overturned flags. After a successful appeal, recalculate the restriction and lift it if it no longer applies. Retain the correction in the audit history.

**Counting rule.** Screen each photo separately. Count at most one incident per distinct submission attempt with at least one high-confidence safety block. Three flagged photos submitted together count once. A deliberate new upload after the warning counts separately. Keep category disagreements, blurry photos, duplicate reports and unrelated civic photos out of the safety counter. Use a rolling seven-day window per citizen. Each incident ages out individually. Ignore attempts during a pause.

**Standard schedule for launch.** Count the new incident and the preceding qualifying incidents within seven days. The pause begins when the server records the safety decision. Show the exact time when uploads can resume. At the fourth incident, open an admin review. Add later incidents to any open review for that citizen without duplicating alerts.

| Incident in the rolling window | Effect on new uploads |
| --- | --- |
| First | Warning only |
| Second | 15-minute pause |
| Third | 1-hour pause |
| Fourth and each later incident | 24-hour pause and admin review |

**Appeals.** Recalculate immediately after a successful appeal. Remove an incident from the count when all qualifying flags for that attempt are overturned. Use the original decision times so a successful appeal never restarts or lengthens a pause. Correct any pending escalation and retain a record of what changed. A reversal of a penalty does not by itself clear an attachment for use.

**Example.** A citizen uploads two valid photographs and one blocked photo. Preserve both valid photos and show a warning. A network retry leaves the count at one. Under the standard schedule, a second distinct flagged upload within seven days pauses new uploads for 15 minutes. The citizen can still remove the blocked attachment and submit the two cleared photos. If the first flag is overturned during the pause, lift the pause immediately.

**Keep account sanctions under admin control.** A cooldown cannot suspend or permanently block an account. Escalate persistent suspected abuse to an admin for evidence review and fresh two-factor confirmation before an account sanction.

**Acceptance checks.** Use a test clock to check just before, at and after each expiry. Exclude incidents exactly seven days old from the next count. Test three simultaneous results from one submission, replayed callbacks and multiple tabs. Confirm one incident per submission, one open review per escalation and no extension from blocked retries. Overturn the first of three incidents 20 minutes into the one-hour pause. The revised 15-minute pause has already elapsed, so restore uploads immediately. Test a partial appeal when another blocked image still qualifies.

### Proposed moderation safeguards

Apply the same screening to profile pictures and worker evidence. The “Fault unverified” path applies only to photos that pass safety checks.

1. Limit upload frequency, file size and decoded dimensions. Validate and decode files on the server in private temporary storage. Keep unchecked content out of previews served by the app, notifications and staff queues.
2. Run a dedicated safety check before civic classification. Bind the result to the exact image processed. Repeat screening when the bytes change. Apply the same policy to direct requests and the independent service.
3. Require one to three safety-cleared photos. Tell the citizen which photo needs attention and preserve the rest of the draft. At least one must be firsthand. A cleared firsthand photo with a written relevance challenge can satisfy the minimum. Follow the [relevance and outage rules](#unrelated-photos-and-classification-outages) when a check is disputed or classification is unavailable.

| Safety outcome | Citizen experience | Staff and account impact |
| --- | --- | --- |
| Likely explicit content or nudity | Block that attachment. Offer removal, replacement or a way to report a mistake. | Keep it out of ordinary dashboards, email and training. A prediction alone cannot establish intent. |
| Safety uncertain | Withhold the attachment and offer another photo or an appeal. | No automatic strike or ordinary field review. |
| Safety check unavailable | Keep the draft. Explain the delay and allow retry or removal of the unchecked file. | No penalty. Never treat a timeout as approval. |
| Safety passed, relevance disputed | Attach a written explanation and register privately. | Only an authorized OIC can review the cleared evidence after opt-in. No safety incident. |
| Safety passed, fault uncertain | Register as “Fault unverified” when the photo is relevant. | Apply the normal review and inspection rules. |

### Appeals and administrative review

**Decision records only.** Let citizens appeal from the first warning even if the draft is gone. Apply the same access rules to appeals and automatic referrals after repeated incidents. Admins can review the decision reference, time, reason, model version, classification result, retry history, related incidents and the citizen’s written explanation. Never display the flagged image to an admin, including the owner. Keep unrelated case details private.

**Prevent indirect access.** Exclude flagged files, thumbnails, embedded previews, object keys and download links from dashboards, API responses, exports, email, analytics and logs. Neither an appeal nor fresh 2FA can authorize a download. Deny access at the storage layer. Keep appeals text-only and avoid fetching links in the explanation. Exclude blocked images from training even when a citizen has opted in.

**Decide the penalty separately.** Record the reviewer, decision, reason and time. A reviewer may uphold a supported finding or reverse an unsupported penalty. Recalculate the cooldown and notify the citizen. The original attachment stays blocked in either case. Let the citizen submit other cleared photos or add a new photo when uploads resume. Explain that the reviewer assessed the decision record and made no visual finding about the photo. Account sanctions still require a separate admin decision with fresh 2FA.

**Acceptance checks.** Simulate a duplicate incident that incorrectly caused a pause. Reverse it and verify immediate restoration of uploads. Confirm the original file stays blocked after the appeal. Test the owner, another admin, the reporter and case staff against direct file requests, preview endpoints and exported data. Check that earlier upload permissions grant no read access. Verify the appeal still works after the file is removed under the retention policy.

**Urgent cases.** Route suspected child exploitation and other urgent safety concerns to a separate restricted process immediately, regardless of incident count. Keep such material out of ordinary appeals and staff tools. Do not ask anyone to resend it. Before live uploads, confirm applicable reporting and preservation duties, responsible contacts, access controls and deletion rules. Test with simulated events only. See [moderation research](./PLANNING_RESEARCH.md#image-moderation).

**Safety tests.** Use mock moderation results and benign test photos for routine tests. Cover one flagged attachment among three, false alarms, timeouts, retries, replacement after screening, direct service calls and duplicate abuse alerts. Check that blocked files are inaccessible and no model decision alone suspends an account. Separately evaluate the detector on an appropriate, authorized benchmark before public use.

## SIH features for the first release

Include all six capabilities from the [SIH scope comparison](./PLANNING_RESEARCH.md#sih-25031) in the first complete release. Implement and verify each in a dedicated phase, then check their interactions. Use the following checks when planning each phase.

| Feature | How it would work | What to verify |
| --- | --- | --- |
| Text or voice description | Let a citizen type or record a short private note alongside the required photos. Allow playback and deletion before sending. | Denying microphone access leaves text entry available. Audio follows the same access rules as photos. |
| Live map and staff filters | Show authorized cases on the staff map with filters for area, category, status and priority. Group nearby reports visually. | A transfer updates the old and new teams’ views. The public map and its counts stay limited to samples. |
| Automatic routing | After opt-in, use the confirmed category and pin to find an eligible division. The OIC assigns workers. | Ambiguous boundaries do not send evidence to multiple teams. |
| Priority and delays | Use visible rules for severity, public impact, time waiting and related incidents. Require a reason when an OIC changes priority. | Explain the position in the queue and retain the original waiting time after transfer. |
| Progress notifications | Notify the citizen in the app and by email at receipt, acknowledgment and key decisions. Keep evidence behind sign-in. | Retrying delivery does not repeat a case action or reveal photos in email. |
| Department analytics | Track response times, overdue work, disputes, confirmed and unconfirmed closures, withdrawals, reopenings and recurring issues. | Reconcile dashboard figures with a known case history. Exclude guided simulations and keep withdrawals out of successful repair totals. |

**Integration check.** Submit a private report with a photo and voice note. Request staff review, check the receiving queue and map, transfer the case and change its priority with a recorded reason. Verify citizen notifications, complete the approval and confirmation cycle, and reconcile dashboard totals. Confirm that the public sample map never reveals the case or its location.

## Portfolio deployment architecture

**Deployment decision.** Host the Next.js frontend and the TypeScript application API together on Vercel for the portfolio demo. Reserve one Render Free web service for the independently deployable Python ML service. Keep the database and private evidence outside both application filesystems. Validate free-tier suitability with benchmarks before exposing real intake.

**Failure boundaries.** Sign-in, drafts, tracking and dashboards must work when Render is asleep or offline, provided Vercel and their own dependencies are healthy. Keep ML calls out of routine requests. A Vercel deployment failure or quota exhaustion can affect both the website and API. Keep rollback instructions, durable jobs, evidence and database backups independent of the current deployment. Test migrations against both the previous and current application versions.

**Proposed separation of responsibilities.** Keep Next.js request handlers small. Put role checks, transfers, approvals, case history and notifications in TypeScript modules that do not depend on page rendering. Expose versioned endpoints for web and future mobile clients. Run the same business rules through a NestJS API if deployment requirements later justify an extra service. See [backend tradeoffs](./PLANNING_RESEARCH.md#backend-deployment-options).

**Example submission.** A citizen chooses three photos and a voice note. The web app checks the session and issues short-lived upload permissions for private storage. The browser sends each file directly to storage. The server validates the exact uploaded files and keeps them unavailable until screening succeeds. The photo classifier receives the photos only. The web app records the results, offers grouping where appropriate and saves each confirmed complaint once.

| Component | Technology and hosting options | Responsibility |
| --- | --- | --- |
| Website | Next.js and TypeScript on Vercel | Public pages, dashboards and reporting interface |
| Application API | Next.js Route Handlers with TypeScript on Vercel | Permissions, case history, notifications and future mobile API |
| Database | Supabase Free PostgreSQL with PostGIS for the first trial | Transactional updates, assignments, consent records and service area queries |
| Evidence | Cloudflare R2 local simulation for Phase 1. Private Supabase Free Storage is the proposed hosted fallback. | Isolate unchecked and blocked files. Only cleared evidence can enter case views. Moderation reviewers receive decision records only. |
| Bot protection | Cloudflare Turnstile Free | Validate challenges on the server. Retain independent rate limits, safety screening and 2FA. |
| Classification | Python, FastAPI and ONNX Runtime on one Render Free CPU instance, subject to resource tests | Same documented service interface for hosted inference and a separately installable container |

### Phase 1 provider trial

**Selected for evaluation.** Start with Supabase PostgreSQL and PostGIS, Cloudflare R2 and Turnstile Free. Keep Vercel responsible for the application API and access decisions. Keep the Python service independently deployable. Consider Supabase Queues, Cron and Realtime only after testing recovery, permissions and usage. Preserve the existing password confirmation for Google linking and server-enforced role session limits. Selecting Supabase for data leaves the authentication provider open.

**Storage boundary.** Use local R2 simulation with remote bindings disabled. Hosted R2 incurs metered charges beyond its allowance and stays disabled. Keep the storage interface portable. For a hosted trial recommend a private Supabase Free bucket, subject to the owner's choice and measured capacity. Test the actual hosted provider independently before any release. Measure file growth under the retention rules, reserve room for existing work and stop new grants before exhaustion. Avoid shortening retention or deleting evidence to fit. See [provider comparison and billing evidence](./PLANNING_RESEARCH.md#supabase-and-cloudflare-for-fixmycity).

### Vercel backend checks

**Requests and sessions.** Keep the browser and API on the same origin. Enforce authentication and authorization in each handler. Keep session revocation, task ownership, rate limits, cooldowns and operation history in shared storage. A request may reach a different process after a refresh or deployment. Never depend on process memory or local files for those records. Keep private responses out of shared caches.

**Database and media.** Locate the Vercel functions near PostgreSQL where supported and use a pooled connection for application traffic. Keep transactions short. Never hold a database connection while waiting for an upload, email provider or Render response. Pass media references through the API. Test three photos plus a voice note above the default function body limit using direct private uploads. Verify ownership, object version, size and safety clearance before attaching evidence.

**Live dashboards.** After a successful change, update the initiating view with the committed record. Notify other authorized clients that their view has changed. Have them fetch current data under their own permissions. Keep the last confirmed version and reload after reconnect or tab resume. Test WebSocket reconnection across function timeouts and deployments. Use periodic refresh on active screens when push delivery is unavailable. No reconnect may restore a revoked role or reset session inactivity.

**Durable work.** Store a pending job in the same database transaction as the event requiring it. Deliver jobs through a queue with retries and a recovery sweep. Keep job processing independent of the original request, browser tab and in-memory timers. Deduplicate work by event and purpose. Enforce seven-day deadlines from the stored timestamp even when a scheduled job runs late.

**Release checks.** Stop Render during sign-in, tracking and photo upload. Verify that only operations needing a new safety result wait for screening. Restart an API instance after a database commit but before its response arrives. Retry and verify a single receipt. Disconnect two dashboards during a reassignment, then reconnect on different instances and check that only the new team sees the case. Exercise duplicate job delivery and a rollback with pending work. Measure latency, usage and failure rates at representative concurrency. See [Vercel backend constraints](./PLANNING_RESEARCH.md#vercel-backend-constraints).

### Public portfolio workload

**Initial target.** Design and test for 25 simultaneously active users, including five citizens submitting complaints at once. This is a benchmark target. Publish capacity claims only after reproducing the result.

**Proposed test mix.** Use 25 distinct test accounts in a controlled environment. Five citizens submit reports, ten other citizens track complaints, five workers update assigned tasks, four OICs review work and one admin monitors the queues. Start with one submission, then synchronize five submissions. Run once with one photo each and again with three distinct, safe photos each. The second run sends 15 photos in one burst. Include an optional voice note, one task reassignment and a dashboard reconnect.

**Expected results.** In a healthy run, five valid, single-issue submissions produce five private receipts. Every photo belongs to the right case. Retrying one request does not create a sixth receipt. Check that the other 20 users can keep working, the new supervisor sees the assignment and the former supervisor loses access. Repeat during cold start and separate category and safety outages. Apply the outage policy and count pending drafts separately from saved complaints.

**Measurement.** Record time from final submission to receipt, upload and safety delays, classification queue time, dashboard update delay, request failures, peak memory and quota consumption. Measure waiting time for the last of the five citizens as well as the first. Repeat bursts and report sample counts before interpreting percentiles. If the queue grows across runs, record its drain time and investigate before claiming sustained capacity. Estimate monthly usage separately using real file sizes, activity and retention assumptions.

### ML hosting checks

**Render feasibility.** Treat Render Free as a portfolio test environment. Benchmark one process with one inference request at a time, packaged model files and bounded image decoding. Measure peak memory across startup and three photos processed sequentially. Reject the configuration if either model fails its quality tests, memory exceeds 512 MB or response times on 0.1 CPU are unacceptable. Keep training off the web service. Retain on-demand Python and an eligible Oracle VM as fallback candidates. See [Render capacity and scheduling](./PLANNING_RESEARCH.md#render-capacity-and-scheduling).

**Cold-start proposal.** Start the ML service when a citizen opens the reporting form. Start safety screening as each private upload completes while the citizen enters the description and confirms the pin. Never run category inference on an unchecked photo. Load compact models once per running process and reuse ONNX Runtime sessions. On startup, check readiness with a benign local test input. Avoid loading the model during each health check. Verify that a category model failure cannot prevent a healthy safety check from completing.

**Scheduled monitoring experiment.** Compare on-demand startup with a free external scheduler checking one Render service every 10 minutes during agreed demo hours. Use a lightweight endpoint that reveals only readiness. Exclude photos, credentials, model runs, database queries and messages from the check. Keep the schedule optional. Test a missed check, an external timeout, a restart, and exhausted monthly hours. A warm service can still be slow or unavailable. Use durable jobs for classification retries and deadlines independently of the monitoring schedule.

**Fallback proposal.** When both models share one Render instance, a service outage affects both. Benchmark an independent on-demand safety endpoint before sending any real data there. It must meet the same safety and privacy requirements. If no approved safety endpoint is healthy, keep the draft and retry. For a category-only outage, use the immediate registration path above. Do not require a second host to register an already screened draft.

**Feasibility check before committing to a host.** Test a cold start, concurrent submissions, one and three photos, a voice attachment, delayed processing and exhausted quotas. Measure cost per report, memory, bundle size, transfer and time until the citizen sees a result. Confirm no raw photo, voice file or enhanced model becomes publicly accessible. Preserve the draft if screening fails. Keep the public sample walkthrough available during a service outage.

**Benchmark plan.** Start with synthetic cases and cleared test photos. Compare a fresh container, the first request after 15 minutes and overnight inactivity, and repeat requests. Measure upload, database wake-up, safety processing, category inference and receipt latency separately. Report the median and 95th percentile for each with sample counts and hardware. Simulate Render downtime, an unresponsive worker and a zero remaining quota. Verify the fallback does not double-submit or start paid usage. Revisit deployment only if measured results, model accuracy, storage location, maintenance effort or eligibility require a change.

### Primary database

**Decision.** Use PostgreSQL with PostGIS for identities, profiles, jurisdictions, complaints, assignments, approvals, consent and history. PostGIS supports queries about which service area covers a pin and which reports are nearby. Hosting remains open. See the [comparison with MongoDB](./PLANNING_RESEARCH.md#database-comparison).

**Proposed data layout.** Use related tables for permissions and case history. Keep the citizen’s choice, the model recommendation and the OIC’s verified category separate. Put variable model details in JSONB, a PostgreSQL field for structured data. Keep media in private object storage. Save only the object reference, access rules and evidence metadata in PostgreSQL.

For a Drainage to Sanitation transfer, lock the current case during the change. Recheck the officer’s authority, the citizen’s consent and the receiving jurisdiction. End the old assignment, transfer ownership, append the event and queue the notification in one transaction. Deliver the notification after the transaction succeeds. Test failure at each step, concurrent reassignments and a dispute racing automatic closure.

For each confirmed incident point, check every matching service area against the confirmed category. Store coordinates as a WGS 84 point with longitude first and latitude second. Test shared edges, overlapping polygons, uncovered points and reversed coordinates. For multiple plausible destinations, follow [admin boundary review](#ambiguous-service-boundaries). Never choose a team by database result order.

## Homepage and interaction design

**Landing page.** Give visitors a view of everyday city life before the interactive neighborhood. Keep “Report an issue” and “Track a complaint” usable from the first frame. Render the heading and actions as page text. Omit city names from the opening, captions, sample pin and metadata. Keep the regional demonstration separate. Never request location access for the story.

**Opening sequence.** Combine the skyline, a street-level incident and the interactive map in one journey. Establish the city and river at dusk, follow the road into the neighborhood, then descend toward a visible fault. Use the same crossing and curb to guide the eye as the camera rises into the overhead view. Keep the demo location fictional. The sequence is optional for visitors who need to report or track an issue.

**Film proposal for Phase 13.** Test the same journey with original or rights-cleared footage and an original 3D render. Compare a silent film made from a 4K master with a real-time opening, including a mix of recorded footage and a live map. Keep complaint evidence private. Present sample frames, measured loading and playback results, license terms and the [media tool shortlist](./PLANNING_RESEARCH.md#cinematic-landing-page) for the owner's choice before building the final opening.

**First impression.** Use the [award references and motion studies](./PLANNING_RESEARCH.md#award-references-and-motion-studies) to judge how the opening leads into Explore. Keep the logo still and preserve one visual feature across the change. Check the direction of light, reflections, camera speed, mobile framing and the point where movement stops. Inspect both transitions at normal speed and frame by frame. Let people report or track a complaint immediately, even during a transition.

**Free delivery.** Load an optimized still first. Test smaller versions for phones and typical laptops. Reserve 4K playback for suitable displays and devices when transfer limits allow. Skip video if reduced motion, data saving, autoplay rules, decoding support or remaining free capacity call for a still. Keep the navigation and form independent of video. Verify the [delivery budget](./PLANNING_RESEARCH.md#delivery-and-cost-checks) again before launch.

**Camera decision.** Combine the neighborhood overview with a cinematic move toward a selected issue. Show the whole area first. On selection, highlight the site and ease closer while keeping the other markers and category list available. Let a second choice redirect the move immediately. Never advance a report just because the camera moved. Keep the selected point when transitioning to the overhead map. With reduced motion, change the highlight instantly and keep the camera still.

**Workflow story.** Follow one fictional report through a continuous camera move from the street to an overhead map. Keep the pin in view as the camera rises. Use each transition to explain a change of responsibility. Make the map interactive only after the visitor chooses to explore it. Leave normal page scrolling available throughout.

| Scene | What the visitor sees | What the scene explains |
| --- | --- | --- |
| Opening | The camera starts above the skyline and follows a road from the river toward a crossing. | Visitors can start a task at once or choose Explore to follow the fictional case. |
| Street | A resident spots a blocked drain near a station. Choosing it brings the camera closer while nearby streets remain visible. | The resident selects the category and can review a model suggestion after adding a photo. |
| Map | The camera rises above the same crossing. The pin stays on the drain. | The citizen confirms the location and can request staff review if covered. The walkthrough follows a fictional opt-in. |
| Inspect | A route leads a worker to the pin. The inspection record opens. | The OIC assigns the worker. The worker inspects the site and proposes a plan. |
| Repair | The camera returns to the site. Stage evidence appears in order. | The OIC approves the plan, verifies progress and sends a completion report to the admin. |
| Verify | Show a before-and-after view and a deadline. | Admin approval starts the seven-day window to confirm or dispute. Keep the demo label visible. |

**Continuous motion.** Keep playback buttons and a visible motion checkbox out of the scene. Follow device motion preferences immediately. For sustained automatic motion, propose a site preference under Accessibility to hide moving backgrounds. Verify that people can reach it by keyboard. Use a short opening that settles into a still if the control is unavailable. Preserve the same markers, details, navigation and forms in every mode.

**Across the platform.** Carry the same lighting, grid and motion through public pages, sign-in, reporting and role dashboards. Use smaller areas of motion on task screens so maps, evidence, tables and approval controls stay steady. Reuse one scene where possible across navigation. Provide a static alternative if assets load slowly or rendering fails. Stop rendering offscreen and in hidden tabs. Review accessibility of persistent motion across the full site before release.

**Bridge and skyline.** Keep the opening independent of cursor movement. A bridge must meet its approach road, with the deck, supports, cables and banks aligned. Only a planned camera move may change their apparent positions together. Let traffic, birds and water move naturally. Use the [camera tests](./PLANNING_RESEARCH.md#first-impression-and-camera-tests) to check for drift and discontinuities.

**Environmental motion.** Give each tower a visible connection to the deck, paired piers and a foundation that meets the river. Use one current direction. Let the surface split around each pier, form a trailing wake and distort reflections of the city, sunlight and bridge. Keep distant ripples smaller than foreground ripples. Match changes in traffic scale, bird flight, wind and light across the skyline and street. Review at phone and desktop sizes before approving the final film.

**Interactive neighborhood only.** Use the latest pointer position as a target. Ease toward it using elapsed time in a single animation loop. Limit camera travel and ease back to center on pointer exit, cancellation or loss of focus. Avoid drawing once per mouse event. Keep each sample marker steady while its line follows the moving scene. Keep the overhead map camera steady for precise location work. Leave touch scrolling and gestures alone.

[Open the interactive planning storyboard](./HOMEPAGE_STORYBOARD.html). The opening uses an original animated illustration of a fictional riverside skyline. Choose “Report an issue” for the sample neighborhood, select a marker and follow it through “View on map”. Return with “Change issue”. This study tests bridge alignment, framing and the interactive map. The direct reveal is a placeholder for the planned street-level descent. It contains no production footage, live map, uploads or accounts. Its animation does not establish 4K playback performance.

**Sample category layout proposal.** Keep four choices beneath “What did you spot?” with icons, short examples and radio buttons. Show the illustration beside the choices or above them on narrow screens. Pair each row with a labeled marker. Hovering shows the connection without changing the choice. Clicking, tapping or using the keyboard selects the same example from either place. Keep the action below the list and restore the choice on return.

**Illustrative scene changes.** Show water at the market drain, a broken patch on Station Road, dusk at the park streetlight or rubbish at the station bin. Keep the selected site consistent through the map, inspection, repair and verification chapters. The sample locations and preselected category are fictional. A real report still requires the citizen to choose the category and confirm a precise location.

**Full reporting form.** Review the full set of categories in Phase 4. Show common options near the question and offer search or department groups for the rest. Keep any expanded choices attached to their field in the form column. Never open a detached panel over an illustration or map. Use wrapping labels, generous targets, keyboard selection and visible focus. Preserve the draft when navigating back or dismissing the chooser. Require explicit category confirmation for a real report.

**Design checks.** Test 320 px, tablet and desktop widths, 200% zoom, keyboard navigation, touch, both color schemes and reduced motion. Check that the controls work before the scene loads. Test opening a report from every chapter, returning with the same category, and reading the page without a GPU. Keep headings and workflow text in the page for accessibility and search. Verify the story loads only sample data.

**Motion checks.** Record frame times during rapid pointer sweeps, leave and re-entry, chapter changes, resizing and returning from a hidden tab. Inspect long frames, abrupt jumps and competing animation loops. Compare performance on the owner's laptop and a low-end phone. Check that markers remain easy to tap while the camera moves. Switch the system preference during a selection and verify that the camera, traffic and pulsing rings stop without losing the issue or focus. Switching back should resume a single animation loop.

**Role dashboards.** Use consistent form controls, clear case timelines, a map and list view, and explicit labels for private, simulated and staff-reviewed activity. Keep approval dialogs stable while records update. Verify that keyboard users and visitors who prefer reduced motion can complete every task.

**Component selection.** Review 21st.dev, Aceternity UI, Magic UI and React Bits for specific visual patterns. Evaluate shadcn/ui with Radix for the shared controls. Use GSAP for scroll sequences, React Three Fiber for 3D and Motion only where simpler transitions benefit. Inspect licenses, performance and accessibility before adopting each component. See the [frontend comparison and checks](./PLANNING_RESEARCH.md#frontend-references).

## Proposals to evaluate

- **Name.** Retain FixMyCity for continuity and use an original wordmark with the subtitle “Civic issue reporting and repair tracking” and a visible demo label. Check public branding before a live launch.
- **Availability.** Test all three photos on a cold start and at the free service limits. Keep sample cases readable during an outage. Show a receipt only after the system has saved a report.

See [research notes and source links](./PLANNING_RESEARCH.md) for the archived SIH requirements, naming overlap, map limits and proposed tests.

## Deferred decisions

**Phase 13 creative review.** Choose the final footage, rendering approach, motion libraries, responsive crops and delivery quality after comparing working samples and costs. Keep the agreed skyline, street and map sequence. The bridge design, camera path and timing remain open for review.

Finalize these during development and verify them in [Phase 14](./IMPLEMENTATION_PHASES.md#later-phases), before public deployment with real submissions.

- Identify the responsible operator, primary and backup escalation contacts, reporting procedure and applicable privacy and safety obligations.
- Approve who may access restricted records, which verified identifiers may support a registration block, how citizens can appeal, and how long each record type may be kept. Specify exceptions to deletion and who can authorize or release a hold.
- Reconcile the published notice, operator procedures and configured rules. Resolve any conflicts with the agreed draft, evidence and history schedules with the owner before launch. Retest the affected scenarios.

## Out of scope for the first release

- Native Android and iOS apps.
- Translated interface and email versions.
