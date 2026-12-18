# Zee Connect Security Specification & Threat Model

## 1. Data Invariants
1. **Identity & Privilege Escalation Prevention**: Users can never set `role: 'admin'` on their own `users/{uid}` document or write to `admins/{uid}` unless already an authorised administrator.
2. **Organisation Verification Gate**: Organisations cannot publish documents to `opportunities` unless their `organisations/{orgId}` document has `verificationStatus == 'approved'` and `ownerId == request.auth.uid`.
3. **Applicant Privacy**: `applications` are strictly readable only by `applicantId == request.auth.uid`, `publisherId == request.auth.uid`, or an administrator. Applicants cannot read other applicants' records or `privateNotes`.
4. **Certificate Integrity**: Only the issuing organisation owner (`issuerId == request.auth.uid` with approved verification), verified mentor (`issuerId == request.auth.uid`), or administrator can issue a certificate; participants (`participantId`) can never issue or modify their own completion certificates. Public certificate verification (`get` on `/certificates/{certificateId}`) exposes only verification metadata (`participantName`, `issuerName`, `programmeTitle`, `programmeCategory`, `startDate`, `completionDate`, `issuedAt`, `status`) without private user PII.
5. **PII Isolation**: `users/{uid}` (containing personal email and account metadata) is readable only by `request.auth.uid == userId` or `isAdmin()`.
6. **Internship Workspace Scoping**: Interns (`talentId == request.auth.uid`) can only read their own `programmeParticipants`, `internshipTasks`, and `taskSubmissions` records and can only update task status to `'in_progress'` or `'submitted'`. Only the organisation owner/supervisor (`ownerId == request.auth.uid`) can create tasks, request revisions, mark tasks `'completed'`, or submit evaluations.
7. **Temporal Integrity**: `createdAt` and `updatedAt` are validated against `request.time` on creation/mutation, and `createdAt` is immutable on update.
8. **Audit Trail Immutability**: `auditLogs` are append-only (`update` and `delete` are denied for all users).

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Self-Promotion to Admin**: `setDoc(doc(db, 'users', uid), { ..., role: 'admin' })` by non-admin user.
2. **Admin Allowlist Injection**: `setDoc(doc(db, 'admins', uid), { uid, email, createdAt })` by non-admin user.
3. **Unverified Organisation Publishing**: `addDoc(collection(db, 'opportunities'), { organisationId: unverifiedOrgId, ... })` by organisation owner whose `verificationStatus == 'pending_review'`.
4. **Self-Verification of Organisation**: `updateDoc(doc(db, 'organisations', orgId), { verificationStatus: 'approved' })` by organisation owner.
5. **Self-Verification of Mentor**: `updateDoc(doc(db, 'mentorProfiles', uid), { verificationStatus: 'approved' })` by mentor user.
6. **Cross-Applicant Snooping**: `getDocs(query(collection(db, 'applications'), where('opportunityId', '==', oppId)))` executed by a talent user who is not the publisher.
7. **Self-Issued Certificate**: `setDoc(doc(db, 'certificates', 'ZC-FAKE-1'), { participantId: uid, issuerId: uid, ... })` by a talent user.
8. **Certificate Tampering**: `updateDoc(doc(db, 'certificates', certId), { participantName: 'Altered Name' })` by the participant.
9. **Unverified Email Admin Spoof**: Read/write attempt using an email claim matching admin email where `email_verified == false`.
10. **Shadow Field Injection**: `updateDoc(doc(db, 'users', uid), { displayName: 'Test', isVerified: true })` introducing an unlisted shadow field.
11. **Oversized ID Poisoning**: Creating a document with a 500-character ID or invalid characters (`../admin`).
12. **Audit Log Deletion**: `deleteDoc(doc(db, 'auditLogs', logId))` attempted by any user, including admins.
