import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage, OperationType, handleFirestoreError } from './config';
import { LIMITS, clampStr, clampStringArray, sanitizeId } from './blueprintConstraints';
import { DEMO_ORGANISATIONS, DEMO_OPPORTUNITIES, DEMO_MENTORS, DEMO_MENTORSHIP_PROGRAMMES } from '../data/demoData';

function mapDocs(snapshot) {
  return snapshot.docs.map((d) => ({ ...d.data(), id: d.id }));
}

function sortByCreatedDesc(items) {
  return [...items].sort((a, b) => {
    const tA = a.createdAt?.toMillis ? a.createdAt.toMillis() : new Date(a.createdAtIso || a.createdAt || 0).getTime();
    const tB = b.createdAt?.toMillis ? b.createdAt.toMillis() : new Date(b.createdAtIso || b.createdAt || 0).getTime();
    return tB - tA;
  });
}

export function newId(prefix = 'zc') {
  const rand = Math.random().toString(36).slice(2, 8);
  return sanitizeId(`${prefix}_${Date.now()}_${rand}`);
}

export async function uploadProtectedFile(folder, userId, file) {
  if (!file) return { url: '', name: '' };
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
  const path = `${folder}/${userId}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, path);
  try {
    await uploadBytes(storageRef, file);
    const url = await getDownloadURL(storageRef);
    return { url, name: clampStr(file.name, 200) };
  } catch (err) {
    const msg = err?.message || 'Storage upload failed';
    throw new Error(
      `File upload unavailable (${msg}). Ensure Firebase Storage is initialized and storage.rules are published, or paste an external document URL instead.`
    );
  }
}

export async function writeAuditLog({ actorId, actorRole, action, targetType, targetId, summary }) {
  if (!actorId) return;
  const id = newId('log');
  try {
    await setDoc(doc(db, 'auditLogs', id), {
      id,
      actorId: sanitizeId(actorId),
      actorRole: clampStr(actorRole, 40),
      action: clampStr(action, 100),
      targetType: clampStr(targetType, 60),
      targetId: sanitizeId(targetId),
      summary: clampStr(summary, LIMITS.SUMMARY_MAX),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `auditLogs/${id}`);
  }
}

export async function createNotification({ userId, type, title, body, link = '' }) {
  if (!userId) return;
  const id = newId('notif');
  try {
    await setDoc(doc(db, 'notifications', id), {
      id,
      userId: sanitizeId(userId),
      type: clampStr(type, 60),
      title: clampStr(title, LIMITS.TITLE_MAX),
      body: clampStr(body, 500),
      link: clampStr(link, 200),
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `notifications/${id}`);
  }
}

export async function getUserNotifications(userId) {
  if (!userId) return [];
  try {
    const q = query(collection(db, 'notifications'), where('userId', '==', userId), limit(40));
    const snap = await getDocs(q);
    return sortByCreatedDesc(mapDocs(snap));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'notifications');
  }
}

export async function markNotificationRead(notificationId) {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

export async function markAllNotificationsRead(notifications) {
  const unread = notifications.filter((n) => !n.read);
  if (unread.length === 0) return;
  try {
    const batch = writeBatch(db);
    unread.slice(0, 40).forEach((n) => {
      batch.update(doc(db, 'notifications', n.id), { read: true });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'notifications/batch');
  }
}

/* ==================== USERS & PROFILES ==================== */
export async function getUserDoc(uid) {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? { ...snap.data(), id: snap.id } : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }
}

export async function createUserDoc(uid, payload) {
  try {
    await setDoc(doc(db, 'users', uid), {
      uid: sanitizeId(uid),
      email: clampStr(payload.email, 200),
      displayName: clampStr(payload.displayName || 'Zee Connect User', LIMITS.NAME_MAX),
      photoURL: clampStr(payload.photoURL || '', 500),
      role: payload.role,
      onboardingCompleted: Boolean(payload.onboardingCompleted),
      accountStatus: 'active',
      emailNotifications: payload.emailNotifications ?? true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
  }
}

export async function updateUserDoc(uid, updates) {
  const allowed = {};
  if (updates.displayName !== undefined) allowed.displayName = clampStr(updates.displayName, LIMITS.NAME_MAX);
  if (updates.photoURL !== undefined) allowed.photoURL = clampStr(updates.photoURL, 500);
  if (updates.role !== undefined) allowed.role = updates.role;
  if (updates.onboardingCompleted !== undefined) allowed.onboardingCompleted = Boolean(updates.onboardingCompleted);
  if (updates.emailNotifications !== undefined) allowed.emailNotifications = Boolean(updates.emailNotifications);
  if (updates.accountStatus !== undefined) allowed.accountStatus = updates.accountStatus;
  allowed.updatedAt = serverTimestamp();

  try {
    await updateDoc(doc(db, 'users', uid), allowed);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function checkIsAdminRecord(uid) {
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function getTalentProfile(uid) {
  try {
    const snap = await getDoc(doc(db, 'talentProfiles', uid));
    return snap.exists() ? { ...snap.data(), id: snap.id } : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `talentProfiles/${uid}`);
  }
}

export async function saveTalentProfile(uid, data, isExisting) {
  const payload = {
    userId: sanitizeId(uid),
    fullName: clampStr(data.fullName, LIMITS.NAME_MAX),
    headline: clampStr(data.headline || '', LIMITS.HEADLINE_MAX),
    country: clampStr(data.country, LIMITS.COUNTRY_MAX),
    location: clampStr(data.location, LIMITS.LOCATION_MAX),
    bio: clampStr(data.bio || '', LIMITS.BIO_MAX),
    experienceLevel: data.experienceLevel || 'student',
    remotePreference: data.remotePreference || 'flexible',
    interests: clampStringArray(data.interests, 20, 80),
    skills: clampStringArray(data.skills, 30, 60),
    preferredOpportunityTypes: clampStringArray(data.preferredOpportunityTypes, 10, 60),
    education: Array.isArray(data.education) ? data.education.slice(0, 15) : [],
    experience: Array.isArray(data.experience) ? data.experience.slice(0, 20) : [],
    portfolioLinks: clampStringArray(data.portfolioLinks, 10, 300),
    cvUrl: clampStr(data.cvUrl || '', LIMITS.URL_MAX),
    cvFileName: clampStr(data.cvFileName || '', 200),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isExisting) {
      const updatePayload = { ...payload };
      delete updatePayload.userId;
      await updateDoc(doc(db, 'talentProfiles', uid), updatePayload);
    } else {
      await setDoc(doc(db, 'talentProfiles', uid), {
        ...payload,
        isDemo: false,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, `talentProfiles/${uid}`);
  }
}

/* ==================== ORGANISATIONS & VERIFICATION ==================== */
export async function getOrganisationByOwner(ownerId) {
  try {
    const q = query(collection(db, 'organisations'), where('ownerId', '==', ownerId), limit(5));
    const snap = await getDocs(q);
    return snap.empty ? null : { ...snap.docs[0].data(), id: snap.docs[0].id };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'organisations');
  }
}

export async function getOrganisationById(orgId) {
  try {
    const snap = await getDoc(doc(db, 'organisations', orgId));
    return snap.exists() ? { ...snap.data(), id: snap.id } : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `organisations/${orgId}`);
  }
}

export async function getApprovedOrganisations() {
  try {
    const q = query(collection(db, 'organisations'), where('verificationStatus', '==', 'approved'), limit(50));
    const snap = await getDocs(q);
    return sortByCreatedDesc(mapDocs(snap));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'organisations');
  }
}

export async function saveOrganisationProfile(ownerId, orgId, data, isExisting) {
  const docId = sanitizeId(orgId || `org_${ownerId}`);
  const payload = {
    name: clampStr(data.name, LIMITS.ORG_NAME_MAX),
    orgType: data.orgType || 'Startup',
    industry: clampStr(data.industry, LIMITS.INDUSTRY_MAX),
    website: clampStr(data.website || '', 300),
    officialEmail: clampStr(data.officialEmail, 200),
    country: clampStr(data.country, LIMITS.COUNTRY_MAX),
    location: clampStr(data.location || '', LIMITS.LOCATION_MAX),
    description: clampStr(data.description, LIMITS.ORG_DESC_MAX),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isExisting) {
      if (data.verificationStatus) {
        payload.verificationStatus = data.verificationStatus;
      }
      await updateDoc(doc(db, 'organisations', docId), payload);
    } else {
      await setDoc(doc(db, 'organisations', docId), {
        id: docId,
        ownerId: sanitizeId(ownerId),
        ...payload,
        verificationStatus: data.verificationStatus || 'not_submitted',
        isDemo: false,
        createdAt: serverTimestamp(),
      });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, `organisations/${docId}`);
  }
}

export async function submitVerificationRequest(data) {
  const id = newId('ver');
  try {
    await setDoc(doc(db, 'verificationSubmissions', id), {
      id,
      targetType: data.targetType,
      targetId: sanitizeId(data.targetId),
      submittedBy: sanitizeId(data.submittedBy),
      targetName: clampStr(data.targetName, LIMITS.ORG_NAME_MAX),
      registrationNumber: clampStr(data.registrationNumber || '', 120),
      documentUrl: clampStr(data.documentUrl || '', LIMITS.URL_MAX),
      documentName: clampStr(data.documentName || '', 200),
      notes: clampStr(data.notes || '', 1000),
      status: 'pending_review',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (data.targetType === 'organisation') {
      await updateDoc(doc(db, 'organisations', data.targetId), {
        verificationStatus: 'pending_review',
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'mentorProfiles', data.targetId), {
        verificationStatus: 'pending_review',
        updatedAt: serverTimestamp(),
      });
    }

    await writeAuditLog({
      actorId: data.submittedBy,
      actorRole: data.targetType,
      action: 'VERIFICATION_SUBMITTED',
      targetType: data.targetType,
      targetId: data.targetId,
      summary: `${data.targetName} submitted verification credentials for review.`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `verificationSubmissions/${id}`);
  }
}

export async function getOrgMembers(ownerId) {
  try {
    const q = query(collection(db, 'organisationMembers'), where('ownerId', '==', ownerId), limit(50));
    const snap = await getDocs(q);
    return sortByCreatedDesc(mapDocs(snap));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'organisationMembers');
  }
}

export async function inviteOrgMember({ organisationId, ownerId, email, fullName, memberRole }) {
  const id = newId('mem');
  try {
    await setDoc(doc(db, 'organisationMembers', id), {
      id,
      organisationId: sanitizeId(organisationId),
      ownerId: sanitizeId(ownerId),
      userId: '',
      email: clampStr(email, 200),
      fullName: clampStr(fullName, LIMITS.NAME_MAX),
      memberRole,
      status: 'invited',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `organisationMembers/${id}`);
  }
}

export async function removeOrgMember(memberId) {
  try {
    await deleteDoc(doc(db, 'organisationMembers', memberId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `organisationMembers/${memberId}`);
  }
}

/* ==================== MENTORS & MENTORSHIP ==================== */
export async function getMentorProfile(uid) {
  try {
    const snap = await getDoc(doc(db, 'mentorProfiles', uid));
    return snap.exists() ? { ...snap.data(), id: snap.id } : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `mentorProfiles/${uid}`);
  }
}

export async function getApprovedMentors() {
  try {
    const q = query(collection(db, 'mentorProfiles'), where('verificationStatus', '==', 'approved'), limit(50));
    const snap = await getDocs(q);
    return sortByCreatedDesc(mapDocs(snap));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'mentorProfiles');
  }
}

export async function saveMentorProfile(uid, data, isExisting) {
  const payload = {
    fullName: clampStr(data.fullName, LIMITS.NAME_MAX),
    professionalTitle: clampStr(data.professionalTitle, 140),
    organisationName: clampStr(data.organisationName || '', 140),
    country: clampStr(data.country || '', LIMITS.COUNTRY_MAX),
    yearsExperience: Number(data.yearsExperience || 0),
    bio: clampStr(data.bio, LIMITS.MENTOR_BIO_MAX),
    expertise: clampStringArray(data.expertise, 20, 80),
    categories: clampStringArray(data.categories, 10, 80),
    portfolioLinks: clampStringArray(data.portfolioLinks, 10, 300),
    credentialsSummary: clampStr(data.credentialsSummary || '', 1000),
    availability: clampStr(data.availability || '', 120),
    feeInfo: clampStr(data.feeInfo || 'Free mentorship', 120),
    avatarUrl: clampStr(data.avatarUrl || '', LIMITS.URL_MAX),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isExisting) {
      if (data.verificationStatus) {
        payload.verificationStatus = data.verificationStatus;
      }
      await updateDoc(doc(db, 'mentorProfiles', uid), payload);
    } else {
      await setDoc(doc(db, 'mentorProfiles', uid), {
        userId: sanitizeId(uid),
        ...payload,
        verificationStatus: data.verificationStatus || 'not_submitted',
        isDemo: false,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, `mentorProfiles/${uid}`);
  }
}

export async function getActiveMentorshipProgrammes() {
  try {
    const q = query(collection(db, 'mentorshipProgrammes'), where('status', '==', 'active'), limit(50));
    const snap = await getDocs(q);
    return sortByCreatedDesc(mapDocs(snap));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'mentorshipProgrammes');
  }
}

export async function getMentorProgrammes(mentorId) {
  try {
    const q = query(collection(db, 'mentorshipProgrammes'), where('mentorId', '==', mentorId), limit(50));
    const snap = await getDocs(q);
    return sortByCreatedDesc(mapDocs(snap));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'mentorshipProgrammes');
  }
}

export async function createMentorshipProgramme(mentorId, mentorName, mentorTitle, data) {
  const id = newId('mp');
  try {
    await setDoc(doc(db, 'mentorshipProgrammes', id), {
      id,
      mentorId: sanitizeId(mentorId),
      mentorName: clampStr(mentorName, LIMITS.NAME_MAX),
      mentorTitle: clampStr(mentorTitle, 140),
      mentorVerified: true,
      title: clampStr(data.title, LIMITS.TITLE_MAX),
      description: clampStr(data.description, 2500),
      expertiseArea: clampStr(data.expertiseArea, 120),
      duration: clampStr(data.duration, LIMITS.DURATION_MAX),
      format: data.format || 'Individual',
      capacity: Number(data.capacity || 3),
      meetingFrequency: clampStr(data.meetingFrequency, 100),
      isPaid: Boolean(data.isPaid),
      feeDescription: clampStr(data.feeDescription || (data.isPaid ? 'Paid programme' : 'Free'), 120),
      requirements: clampStr(data.requirements || '', 1000),
      status: 'active',
      isDemo: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `mentorshipProgrammes/${id}`);
  }
}

export async function submitMentorshipRequest(data) {
  const id = sanitizeId(`${data.programmeId}__${data.talentId}`);
  try {
    await setDoc(doc(db, 'mentorshipRequests', id), {
      id,
      programmeId: sanitizeId(data.programmeId),
      programmeTitle: clampStr(data.programmeTitle, LIMITS.TITLE_MAX),
      mentorId: sanitizeId(data.mentorId),
      mentorName: clampStr(data.mentorName, LIMITS.NAME_MAX),
      talentId: sanitizeId(data.talentId),
      talentName: clampStr(data.talentName, LIMITS.NAME_MAX),
      learningGoals: clampStr(data.learningGoals, 1500),
      status: 'pending',
      feedback: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await createNotification({
      userId: data.mentorId,
      type: 'mentorship_request',
      title: 'New Mentorship Request',
      body: `${data.talentName} requested to join "${data.programmeTitle}".`,
      link: '/dashboard/mentor',
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `mentorshipRequests/${id}`);
  }
}

export async function getMentorshipRequestsByUser(uid, role) {
  const field = role === 'mentor' ? 'mentorId' : 'talentId';
  try {
    const q = query(collection(db, 'mentorshipRequests'), where(field, '==', uid), limit(50));
    const snap = await getDocs(q);
    return sortByCreatedDesc(mapDocs(snap));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'mentorshipRequests');
  }
}

export async function respondMentorshipRequest(request, status, feedback = '') {
  try {
    await updateDoc(doc(db, 'mentorshipRequests', request.id), {
      status,
      feedback: clampStr(feedback, 1500),
      updatedAt: serverTimestamp(),
    });
    await createNotification({
      userId: request.talentId,
      type: 'mentorship_status',
      title: status === 'accepted' ? 'Mentorship Request Accepted' : 'Mentorship Request Updated',
      body: `${request.mentorName} marked your request for "${request.programmeTitle}" as ${status}.`,
      link: '/dashboard/talent',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `mentorshipRequests/${request.id}`);
  }
}

export async function getMentorshipSessions(uid, role) {
  const field = role === 'mentor' ? 'mentorId' : 'talentId';
  try {
    const q = query(collection(db, 'mentorshipSessions'), where(field, '==', uid), limit(50));
    const snap = await getDocs(q);
    return sortByCreatedDesc(mapDocs(snap));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'mentorshipSessions');
  }
}

export async function createMentorshipSession(data) {
  const id = newId('ms');
  try {
    await setDoc(doc(db, 'mentorshipSessions', id), {
      id,
      requestId: sanitizeId(data.requestId),
      programmeId: sanitizeId(data.programmeId),
      mentorId: sanitizeId(data.mentorId),
      talentId: sanitizeId(data.talentId),
      talentName: clampStr(data.talentName, LIMITS.NAME_MAX),
      topic: clampStr(data.topic, 200),
      scheduledDate: clampStr(data.scheduledDate, 60),
      meetingNote: clampStr(data.meetingNote || '', 1000),
      status: 'scheduled',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `mentorshipSessions/${id}`);
  }
}

export async function updateMentorshipSession(sessionId, updates) {
  try {
    await updateDoc(doc(db, 'mentorshipSessions', sessionId), {
      status: updates.status,
      meetingNote: clampStr(updates.meetingNote || '', 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `mentorshipSessions/${sessionId}`);
  }
}

/* ==================== OPPORTUNITIES & APPLICATIONS ==================== */
export async function getPublishedOpportunities() {
  try {
    const q = query(collection(db, 'opportunities'), where('status', '==', 'published'), limit(80));
    const snap = await getDocs(q);
    return sortByCreatedDesc(mapDocs(snap));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'opportunities');
  }
}

export async function getOpportunityById(opportunityId) {
  try {
    const snap = await getDoc(doc(db, 'opportunities', opportunityId));
    return snap.exists() ? { ...snap.data(), id: snap.id } : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `opportunities/${opportunityId}`);
  }
}

export async function getPublisherOpportunities(publisherId) {
  try {
    const q = query(collection(db, 'opportunities'), where('publisherId', '==', publisherId), limit(60));
    const snap = await getDocs(q);
    return sortByCreatedDesc(mapDocs(snap));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'opportunities');
  }
}

export async function createOpportunity(data) {
  const id = newId('opp');
  try {
    await setDoc(doc(db, 'opportunities', id), {
      id,
      publisherType: data.publisherType,
      organisationId: clampStr(data.organisationId || '', 128),
      organisationName: clampStr(data.organisationName, LIMITS.ORG_NAME_MAX),
      organisationVerified: true,
      publisherId: sanitizeId(data.publisherId),
      title: clampStr(data.title, LIMITS.TITLE_MAX),
      category: data.category,
      industry: clampStr(data.industry, LIMITS.INDUSTRY_MAX),
      country: clampStr(data.country, LIMITS.COUNTRY_MAX),
      location: clampStr(data.location, LIMITS.LOCATION_MAX),
      workArrangement: data.workArrangement,
      isPaid: Boolean(data.isPaid),
      compensation: clampStr(data.compensation, LIMITS.COMPENSATION_MAX),
      experienceLevel: data.experienceLevel,
      duration: clampStr(data.duration || '', LIMITS.DURATION_MAX),
      workingHours: clampStr(data.workingHours || '', 80),
      deadline: clampStr(data.deadline, LIMITS.DEADLINE_MAX),
      shortDescription: clampStr(data.shortDescription, LIMITS.SHORT_DESC_MAX),
      fullDescription: clampStr(data.fullDescription, LIMITS.FULL_DESC_MAX),
      responsibilities: clampStringArray(data.responsibilities, 20, 240),
      requirements: clampStringArray(data.requirements, 20, 240),
      requiredSkills: clampStringArray(data.requiredSkills, 25, 60),
      benefits: clampStringArray(data.benefits, 20, 200),
      status: 'published',
      isDemo: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `opportunities/${id}`);
  }
}

export async function updateOpportunityStatus(opportunityId, status) {
  try {
    await updateDoc(doc(db, 'opportunities', opportunityId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `opportunities/${opportunityId}`);
  }
}

export async function submitApplication(data) {
  const id = sanitizeId(`${data.opportunityId}__${data.applicantId}`);
  try {
    const existing = await getDoc(doc(db, 'applications', id));
    if (existing.exists()) {
      throw new Error('You have already applied for this opportunity.');
    }

    await setDoc(doc(db, 'applications', id), {
      id,
      opportunityId: sanitizeId(data.opportunityId),
      opportunityTitle: clampStr(data.opportunityTitle, LIMITS.TITLE_MAX),
      opportunityCategory: clampStr(data.opportunityCategory || '', 80),
      organisationId: clampStr(data.organisationId || '', 128),
      organisationName: clampStr(data.organisationName, LIMITS.ORG_NAME_MAX),
      publisherId: sanitizeId(data.publisherId),
      applicantId: sanitizeId(data.applicantId),
      applicantName: clampStr(data.applicantName, LIMITS.NAME_MAX),
      applicantEmail: clampStr(data.applicantEmail || '', 200),
      message: clampStr(data.message, LIMITS.MESSAGE_MAX),
      cvUrl: clampStr(data.cvUrl || '', LIMITS.URL_MAX),
      cvFileName: clampStr(data.cvFileName || '', 200),
      supportingDocUrl: clampStr(data.supportingDocUrl || '', LIMITS.URL_MAX),
      supportingDocName: clampStr(data.supportingDocName || '', 200),
      status: 'submitted',
      privateNotes: '',
      isDemo: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await createNotification({
      userId: data.publisherId,
      type: 'application_submitted',
      title: 'New Application Received',
      body: `${data.applicantName} applied for "${data.opportunityTitle}".`,
      link: '/dashboard/organisation',
    });

    await createNotification({
      userId: data.applicantId,
      type: 'application_submitted',
      title: 'Application Submitted',
      body: `Your application for "${data.opportunityTitle}" at ${data.organisationName} has been submitted.`,
      link: '/dashboard/talent',
    });
    return id;
  } catch (error) {
    if (error.message && error.message.includes('already applied')) throw error;
    handleFirestoreError(error, OperationType.CREATE, `applications/${id}`);
  }
}

export async function getApplicationsForApplicant(applicantId) {
  try {
    const q = query(collection(db, 'applications'), where('applicantId', '==', applicantId), limit(60));
    const snap = await getDocs(q);
    return sortByCreatedDesc(mapDocs(snap));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'applications');
  }
}

export async function getApplicationsForPublisher(publisherId) {
  try {
    const q = query(collection(db, 'applications'), where('publisherId', '==', publisherId), limit(100));
    const snap = await getDocs(q);
    return sortByCreatedDesc(mapDocs(snap));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'applications');
  }
}

export async function updateApplicationStatus(application, status, privateNotes) {
  try {
    await updateDoc(doc(db, 'applications', application.id), {
      status,
      privateNotes: clampStr(privateNotes !== undefined ? privateNotes : application.privateNotes || '', LIMITS.NOTES_MAX),
      updatedAt: serverTimestamp(),
    });

    const labelMap = {
      under_review: 'Under Review',
      shortlisted: 'Shortlisted',
      interview: 'Invited to Interview',
      accepted: 'Accepted',
      rejected: 'Not Selected',
      withdrawn: 'Withdrawn',
    };

    if (application.applicantId && status !== 'withdrawn') {
      await createNotification({
        userId: application.applicantId,
        type: `application_${status}`,
        title: `Application ${labelMap[status] || status}`,
        body: `Your application for "${application.opportunityTitle}" at ${application.organisationName} is now ${labelMap[status] || status}.`,
        link: '/dashboard/talent',
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `applications/${application.id}`);
  }
}

export async function withdrawApplication(applicationId) {
  try {
    await updateDoc(doc(db, 'applications', applicationId), {
      status: 'withdrawn',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `applications/${applicationId}`);
  }
}

export async function getSavedOpportunities(userId) {
  try {
    const q = query(collection(db, 'savedOpportunities'), where('userId', '==', userId), limit(50));
    const snap = await getDocs(q);
    return sortByCreatedDesc(mapDocs(snap));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'savedOpportunities');
  }
}

export async function toggleSaveOpportunity(userId, opportunity, currentlySaved) {
  const id = sanitizeId(`${userId}__${opportunity.id}`);
  try {
    if (currentlySaved) {
      await deleteDoc(doc(db, 'savedOpportunities', id));
      return false;
    }
    await setDoc(doc(db, 'savedOpportunities', id), {
      id,
      userId: sanitizeId(userId),
      opportunityId: sanitizeId(opportunity.id),
      opportunityTitle: clampStr(opportunity.title, LIMITS.TITLE_MAX),
      organisationName: clampStr(opportunity.organisationName, LIMITS.ORG_NAME_MAX),
      category: clampStr(opportunity.category, 80),
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `savedOpportunities/${id}`);
  }
}

/* ==================== INTERNSHIP WORKSPACE & CERTIFICATES ==================== */
export async function getInternshipProgrammes(ownerId) {
  try {
    const q = query(collection(db, 'internshipProgrammes'), where('ownerId', '==', ownerId), limit(50));
    const snap = await getDocs(q);
    return sortByCreatedDesc(mapDocs(snap));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'internshipProgrammes');
  }
}

export async function createInternshipProgramme(data) {
  const id = newId('iprog');
  try {
    await setDoc(doc(db, 'internshipProgrammes', id), {
      id,
      organisationId: sanitizeId(data.organisationId),
      organisationName: clampStr(data.organisationName, LIMITS.ORG_NAME_MAX),
      ownerId: sanitizeId(data.ownerId),
      supervisorId: sanitizeId(data.supervisorId || data.ownerId),
      supervisorName: clampStr(data.supervisorName, LIMITS.NAME_MAX),
      title: clampStr(data.title, LIMITS.TITLE_MAX),
      description: clampStr(data.description || '', 2500),
      category: clampStr(data.category || 'Internship', 80),
      startDate: clampStr(data.startDate, 40),
      expectedEndDate: clampStr(data.expectedEndDate, 40),
      status: 'active',
      isDemo: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `internshipProgrammes/${id}`);
  }
}

export async function enrollInternParticipant(data) {
  const id = newId('part');
  try {
    await setDoc(doc(db, 'programmeParticipants', id), {
      id,
      programmeId: sanitizeId(data.programmeId),
      programmeTitle: clampStr(data.programmeTitle, LIMITS.TITLE_MAX),
      organisationId: sanitizeId(data.organisationId),
      organisationName: clampStr(data.organisationName, LIMITS.ORG_NAME_MAX),
      ownerId: sanitizeId(data.ownerId),
      supervisorId: sanitizeId(data.supervisorId || data.ownerId),
      supervisorName: clampStr(data.supervisorName || 'Programme Supervisor', LIMITS.NAME_MAX),
      talentId: sanitizeId(data.talentId),
      talentName: clampStr(data.talentName, LIMITS.NAME_MAX),
      applicationId: clampStr(data.applicationId || '', 128),
      startDate: clampStr(data.startDate, 40),
      expectedEndDate: clampStr(data.expectedEndDate, 40),
      completionDate: '',
      status: 'active',
      progressPercent: 0,
      certificateId: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await createNotification({
      userId: data.talentId,
      type: 'programme_enrolled',
      title: 'Internship Workspace Ready',
      body: `You have been enrolled in "${data.programmeTitle}" at ${data.organisationName}.`,
      link: `/workspace/${id}`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `programmeParticipants/${id}`);
  }
}

export async function getProgrammeParticipants(uid, role = 'talent') {
  const field = role === 'organisation' ? 'ownerId' : 'talentId';
  try {
    const q = query(collection(db, 'programmeParticipants'), where(field, '==', uid), limit(50));
    const snap = await getDocs(q);
    return sortByCreatedDesc(mapDocs(snap));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'programmeParticipants');
  }
}

export async function getParticipantRecord(participantId) {
  try {
    const snap = await getDoc(doc(db, 'programmeParticipants', participantId));
    return snap.exists() ? { ...snap.data(), id: snap.id } : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `programmeParticipants/${participantId}`);
  }
}

export async function getInternshipTasks(uid, role = 'talent') {
  const field = role === 'organisation' ? 'ownerId' : 'talentId';
  try {
    const q = query(collection(db, 'internshipTasks'), where(field, '==', uid), limit(100));
    const snap = await getDocs(q);
    return sortByCreatedDesc(mapDocs(snap));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'internshipTasks');
  }
}

export async function createInternshipTask(data) {
  const id = newId('task');
  try {
    await setDoc(doc(db, 'internshipTasks', id), {
      id,
      programmeId: sanitizeId(data.programmeId),
      participantId: sanitizeId(data.participantId),
      organisationId: sanitizeId(data.organisationId),
      ownerId: sanitizeId(data.ownerId),
      talentId: sanitizeId(data.talentId),
      title: clampStr(data.title, LIMITS.TITLE_MAX),
      description: clampStr(data.description || '', 2000),
      deadline: clampStr(data.deadline, 40),
      status: 'not_started',
      supervisorFeedback: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await createNotification({
      userId: data.talentId,
      type: 'task_assigned',
      title: 'New Internship Task Assigned',
      body: `New task "${data.title}" (due ${data.deadline}) has been assigned in your workspace.`,
      link: `/workspace/${data.participantId}`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `internshipTasks/${id}`);
  }
}

export async function updateTaskAsIntern(taskId, status) {
  try {
    await updateDoc(doc(db, 'internshipTasks', taskId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `internshipTasks/${taskId}`);
  }
}

export async function reviewTaskAsSupervisor(task, status, supervisorFeedback) {
  try {
    await updateDoc(doc(db, 'internshipTasks', task.id), {
      status,
      supervisorFeedback: clampStr(supervisorFeedback || '', 1500),
      updatedAt: serverTimestamp(),
    });

    await createNotification({
      userId: task.talentId,
      type: 'task_feedback',
      title: 'Supervisor Feedback Received',
      body: `Task "${task.title}" updated to ${status.replace('_', ' ')}.`,
      link: `/workspace/${task.participantId}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `internshipTasks/${task.id}`);
  }
}

export async function recalculateParticipantProgress(participantId, ownerId) {
  try {
    const tasks = await getInternshipTasks(ownerId, 'organisation');
    const mine = tasks.filter((t) => t.participantId === participantId);
    if (mine.length === 0) return;
    const completedCount = mine.filter((t) => t.status === 'completed').length;
    const percent = Math.round((completedCount / mine.length) * 100);
    await updateDoc(doc(db, 'programmeParticipants', participantId), {
      progressPercent: percent,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `programmeParticipants/${participantId}`);
  }
}

export async function submitTaskWork(task, summary, workUrl, attachmentName = '') {
  const id = newId('sub');
  try {
    await setDoc(doc(db, 'taskSubmissions', id), {
      id,
      taskId: sanitizeId(task.id),
      programmeId: sanitizeId(task.programmeId),
      ownerId: sanitizeId(task.ownerId),
      talentId: sanitizeId(task.talentId),
      summary: clampStr(summary, 2500),
      workUrl: clampStr(workUrl || '', LIMITS.URL_MAX),
      attachmentName: clampStr(attachmentName || '', 200),
      createdAt: serverTimestamp(),
    });
    await updateTaskAsIntern(task.id, 'submitted');
    await createNotification({
      userId: task.ownerId,
      type: 'task_submitted',
      title: 'Intern Submitted Work',
      body: `Work was submitted for "${task.title}".`,
      link: `/workspace/${task.participantId}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `taskSubmissions/${id}`);
  }
}

export async function getTaskSubmissions(uid, role = 'talent') {
  const field = role === 'organisation' ? 'ownerId' : 'talentId';
  try {
    const q = query(collection(db, 'taskSubmissions'), where(field, '==', uid), limit(100));
    const snap = await getDocs(q);
    return sortByCreatedDesc(mapDocs(snap));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'taskSubmissions');
  }
}

export async function submitEvaluationAndIssueCertificate({
  targetType,
  programmeId,
  participantRecordId,
  evaluatorId,
  evaluatorName,
  issuerName,
  talentId,
  talentName,
  programmeTitle,
  programmeCategory,
  startDate,
  rating,
  competencies,
  summary,
  approvedCompletion,
}) {
  const evalId = newId('eval');
  const today = new Date().toISOString().slice(0, 10);
  try {
    await setDoc(doc(db, 'evaluations', evalId), {
      id: evalId,
      targetType,
      programmeId: sanitizeId(programmeId),
      participantRecordId: sanitizeId(participantRecordId),
      evaluatorId: sanitizeId(evaluatorId),
      evaluatorName: clampStr(evaluatorName, LIMITS.NAME_MAX),
      talentId: sanitizeId(talentId),
      talentName: clampStr(talentName, LIMITS.NAME_MAX),
      rating: Number(rating),
      competencies: clampStringArray(competencies, 15, 80),
      summary: clampStr(summary, 2000),
      approvedCompletion: Boolean(approvedCompletion),
      createdAt: serverTimestamp(),
    });

    let issuedCertId = '';
    if (approvedCompletion) {
      const certId = `ZC-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
      issuedCertId = certId;
      await setDoc(doc(db, 'certificates', certId), {
        certificateId: certId,
        participantId: sanitizeId(talentId),
        participantName: clampStr(talentName, LIMITS.NAME_MAX),
        issuerId: sanitizeId(evaluatorId),
        issuerName: clampStr(issuerName, LIMITS.ORG_NAME_MAX),
        issuerType: targetType === 'mentorship' ? 'mentor' : 'organisation',
        programmeId: sanitizeId(programmeId),
        programmeTitle: clampStr(programmeTitle, LIMITS.TITLE_MAX),
        programmeCategory: clampStr(programmeCategory || (targetType === 'mentorship' ? 'Mentorship' : 'Internship'), 80),
        startDate: clampStr(startDate || today, 40),
        completionDate: today,
        issuedAt: today,
        verificationUrl: `/verify/${certId}`,
        status: 'valid',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (targetType === 'internship') {
        await updateDoc(doc(db, 'programmeParticipants', participantRecordId), {
          status: 'completed',
          progressPercent: 100,
          completionDate: today,
          certificateId: certId,
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(doc(db, 'mentorshipRequests', participantRecordId), {
          status: 'completed',
          feedback: clampStr(summary, 1500),
          updatedAt: serverTimestamp(),
        });
      }

      await writeAuditLog({
        actorId: evaluatorId,
        actorRole: targetType === 'mentorship' ? 'mentor' : 'organisation',
        action: 'CERTIFICATE_ISSUED',
        targetType: 'certificate',
        targetId: certId,
        summary: `Issued certificate ${certId} to ${talentName} for "${programmeTitle}".`,
      });

      await createNotification({
        userId: talentId,
        type: 'certificate_issued',
        title: 'Verified Certificate Issued',
        body: `${issuerName} approved your completion of "${programmeTitle}" and issued Certificate ${certId}.`,
        link: `/verify/${certId}`,
      });
    }

    return { evalId, certificateId: issuedCertId };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'evaluations/certificates');
  }
}

export async function getCertificatesForUser(uid, field = 'participantId') {
  try {
    const q = query(collection(db, 'certificates'), where(field, '==', uid), limit(50));
    const snap = await getDocs(q);
    return sortByCreatedDesc(mapDocs(snap));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'certificates');
  }
}

export async function getCertificateById(certificateId) {
  const clean = sanitizeId(certificateId);
  try {
    const snap = await getDoc(doc(db, 'certificates', clean));
    return snap.exists() ? { ...snap.data(), id: snap.id } : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `certificates/${clean}`);
  }
}

export async function getEvaluationsForUser(uid, field = 'talentId') {
  try {
    const q = query(collection(db, 'evaluations'), where(field, '==', uid), limit(50));
    const snap = await getDocs(q);
    return sortByCreatedDesc(mapDocs(snap));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'evaluations');
  }
}

/* ==================== MESSAGING, REPORTS & REVIEWS ==================== */
export async function getUserConversations(uid) {
  try {
    const q = query(collection(db, 'conversations'), where('participantIds', 'array-contains', uid), limit(40));
    const snap = await getDocs(q);
    return sortByCreatedDesc(mapDocs(snap));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'conversations');
  }
}

export async function startOrGetConversation({ currentUserId, currentUserName, otherUserId, otherUserName, subject }) {
  const sorted = [sanitizeId(currentUserId), sanitizeId(otherUserId)].sort();
  const id = sanitizeId(`conv_${sorted[0]}_${sorted[1]}`);
  try {
    const existing = await getDoc(doc(db, 'conversations', id));
    if (existing.exists()) return { ...existing.data(), id: existing.id };
    const payload = {
      id,
      participantIds: sorted,
      participantNames: {
        [sorted[0]]: sorted[0] === currentUserId ? clampStr(currentUserName, 100) : clampStr(otherUserName, 100),
        [sorted[1]]: sorted[1] === currentUserId ? clampStr(currentUserName, 100) : clampStr(otherUserName, 100),
      },
      subject: clampStr(subject || 'Direct Message', 160),
      lastMessage: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'conversations', id), payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `conversations/${id}`);
  }
}

export async function getConversationMessages(conversationId, currentUid) {
  try {
    const q = query(
      collection(db, 'messages'),
      where('conversationId', '==', conversationId),
      where('participantIds', 'array-contains', currentUid),
      limit(100)
    );
    const snap = await getDocs(q);
    return mapDocs(snap).sort((a, b) => {
      const tA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
      const tB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
      return tA - tB;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'messages');
  }
}

export async function sendConversationMessage({ conversation, senderId, senderName, body }) {
  const id = newId('msg');
  const trimmed = clampStr(body, 2000);
  if (!trimmed) return;
  try {
    await setDoc(doc(db, 'messages', id), {
      id,
      conversationId: sanitizeId(conversation.id),
      participantIds: conversation.participantIds,
      senderId: sanitizeId(senderId),
      senderName: clampStr(senderName, LIMITS.NAME_MAX),
      body: trimmed,
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'conversations', conversation.id), {
      lastMessage: clampStr(trimmed, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `messages/${id}`);
  }
}

export async function submitReport(data) {
  const id = newId('rep');
  try {
    await setDoc(doc(db, 'reports', id), {
      id,
      reporterId: sanitizeId(data.reporterId),
      targetType: data.targetType,
      targetId: sanitizeId(data.targetId),
      targetTitle: clampStr(data.targetTitle || '', LIMITS.TITLE_MAX),
      reason: clampStr(data.reason, LIMITS.REASON_MAX),
      details: clampStr(data.details || '', 1500),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reports/${id}`);
  }
}

export async function getTargetReviews(targetType, targetId) {
  try {
    const q = query(
      collection(db, 'reviews'),
      where('targetType', '==', targetType),
      where('targetId', '==', targetId),
      limit(30)
    );
    const snap = await getDocs(q);
    return sortByCreatedDesc(mapDocs(snap));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reviews');
  }
}

export async function submitReview(data) {
  const id = newId('rev');
  try {
    await setDoc(doc(db, 'reviews', id), {
      id,
      targetType: data.targetType,
      targetId: sanitizeId(data.targetId),
      authorId: sanitizeId(data.authorId),
      authorName: clampStr(data.authorName, LIMITS.NAME_MAX),
      rating: Number(data.rating),
      comment: clampStr(data.comment, 1000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reviews/${id}`);
  }
}

/* ==================== ADMIN SERVICES ==================== */
export async function adminFetchCollection(colName, maxLimit = 80) {
  try {
    const snap = await getDocs(query(collection(db, colName), limit(maxLimit)));
    return sortByCreatedDesc(mapDocs(snap));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colName);
  }
}

export async function adminReviewVerification({ submission, decision, reviewNotes, adminId }) {
  try {
    await updateDoc(doc(db, 'verificationSubmissions', submission.id), {
      status: decision,
      reviewedBy: sanitizeId(adminId),
      reviewNotes: clampStr(reviewNotes || '', 600),
      updatedAt: serverTimestamp(),
    });

    if (submission.targetType === 'organisation') {
      await updateDoc(doc(db, 'organisations', submission.targetId), {
        verificationStatus: decision,
        verificationNote: clampStr(reviewNotes || '', 500),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'mentorProfiles', submission.targetId), {
        verificationStatus: decision,
        verificationNote: clampStr(reviewNotes || '', 500),
        updatedAt: serverTimestamp(),
      });
    }

    await writeAuditLog({
      actorId: adminId,
      actorRole: 'admin',
      action: `VERIFICATION_${decision.toUpperCase()}`,
      targetType: submission.targetType,
      targetId: submission.targetId,
      summary: `Admin ${decision} verification for ${submission.targetName}.`,
    });

    await createNotification({
      userId: submission.submittedBy,
      type: 'verification_updated',
      title: `Verification ${decision === 'approved' ? 'Approved' : 'Update'}`,
      body:
        decision === 'approved'
          ? `${submission.targetName} is now verified on Zee Connect. You can publish opportunities immediately.`
          : `Verification for ${submission.targetName} was updated to ${decision}. ${reviewNotes || ''}`,
      link: submission.targetType === 'organisation' ? '/dashboard/organisation' : '/dashboard/mentor',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `verificationSubmissions/${submission.id}`);
  }
}

export async function adminModerateOpportunity(opp, newStatus, adminId) {
  try {
    await updateDoc(doc(db, 'opportunities', opp.id), {
      status: newStatus,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      actorId: adminId,
      actorRole: 'admin',
      action: 'OPPORTUNITY_MODERATED',
      targetType: 'opportunity',
      targetId: opp.id,
      summary: `Changed opportunity "${opp.title}" status to ${newStatus}.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `opportunities/${opp.id}`);
  }
}

export async function adminToggleUserSuspension(userRecord, adminId) {
  const nextStatus = userRecord.accountStatus === 'suspended' ? 'active' : 'suspended';
  try {
    await updateDoc(doc(db, 'users', userRecord.id), {
      accountStatus: nextStatus,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      actorId: adminId,
      actorRole: 'admin',
      action: nextStatus === 'suspended' ? 'USER_SUSPENDED' : 'USER_REACTIVATED',
      targetType: 'user',
      targetId: userRecord.id,
      summary: `${nextStatus === 'suspended' ? 'Suspended' : 'Reactivated'} account ${userRecord.email}.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${userRecord.id}`);
  }
}

export async function adminResolveReport(report, status, resolutionNote, adminId) {
  try {
    await updateDoc(doc(db, 'reports', report.id), {
      status,
      resolutionNote: clampStr(resolutionNote || '', 500),
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      actorId: adminId,
      actorRole: 'admin',
      action: 'REPORT_UPDATED',
      targetType: 'report',
      targetId: report.id,
      summary: `Marked report ${report.id} as ${status}.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reports/${report.id}`);
  }
}

export async function adminRevokeCertificate(cert, reason, adminId) {
  try {
    await updateDoc(doc(db, 'certificates', cert.certificateId), {
      status: 'revoked',
      revokedReason: clampStr(reason || 'Revoked by administrator', 400),
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      actorId: adminId,
      actorRole: 'admin',
      action: 'CERTIFICATE_REVOKED',
      targetType: 'certificate',
      targetId: cert.certificateId,
      summary: `Revoked certificate ${cert.certificateId}: ${reason || 'Administrative review'}.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `certificates/${cert.certificateId}`);
  }
}

export async function adminGrantAdminAccess({ targetUid, targetEmail, adminId }) {
  const cleanUid = sanitizeId(targetUid);
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      uid: cleanUid,
      email: clampStr(targetEmail, 200),
      grantedBy: sanitizeId(adminId),
      createdAt: serverTimestamp(),
    });
    await writeAuditLog({
      actorId: adminId,
      actorRole: 'admin',
      action: 'ADMIN_GRANTED',
      targetType: 'admin',
      targetId: cleanUid,
      summary: `Granted administrator privileges to ${targetEmail} (${cleanUid}).`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `admins/${cleanUid}`);
  }
}

export async function adminSeedDemoRecords(adminId) {
  try {
    const sentinel = await getDoc(doc(db, 'meta', 'demoSeed'));
    if (sentinel.exists()) {
      return { alreadySeeded: true, count: 0 };
    }

    const batch = writeBatch(db);
    // 1. Seed TechNova Labs demo organisation (<= 10 total docs in batch!)
    const techNova = DEMO_ORGANISATIONS[0];
    batch.set(doc(db, 'organisations', techNova.id), {
      id: techNova.id,
      ownerId: sanitizeId(adminId),
      name: techNova.name,
      orgType: techNova.orgType,
      industry: techNova.industry,
      website: techNova.website,
      officialEmail: techNova.officialEmail,
      country: techNova.country,
      location: techNova.location,
      description: techNova.description,
      verificationStatus: 'approved',
      isDemo: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // 2. Seed 5 sample opportunities
    DEMO_OPPORTUNITIES.forEach((opp) => {
      batch.set(doc(db, 'opportunities', opp.id), {
        id: opp.id,
        publisherType: opp.publisherType,
        organisationId: opp.organisationId || '',
        organisationName: opp.organisationName,
        organisationVerified: true,
        publisherId: sanitizeId(adminId),
        title: opp.title,
        category: opp.category,
        industry: opp.industry,
        country: opp.country,
        location: opp.location,
        workArrangement: opp.workArrangement,
        isPaid: opp.isPaid,
        compensation: opp.compensation,
        experienceLevel: opp.experienceLevel,
        duration: opp.duration,
        workingHours: opp.workingHours,
        deadline: opp.deadline,
        shortDescription: opp.shortDescription,
        fullDescription: opp.fullDescription,
        responsibilities: opp.responsibilities,
        requirements: opp.requirements,
        requiredSkills: opp.requiredSkills,
        benefits: opp.benefits,
        status: 'published',
        isDemo: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    // 3. Seed David Morgan demo mentor profile + 1 mentorship programme
    const david = DEMO_MENTORS[0];
    batch.set(doc(db, 'mentorProfiles', david.userId), {
      userId: david.userId,
      fullName: david.fullName,
      professionalTitle: david.professionalTitle,
      organisationName: david.organisationName,
      country: david.country,
      yearsExperience: david.yearsExperience,
      bio: david.bio,
      expertise: david.expertise,
      categories: david.categories,
      portfolioLinks: david.portfolioLinks,
      credentialsSummary: david.credentialsSummary,
      availability: david.availability,
      feeInfo: david.feeInfo,
      avatarUrl: david.avatarUrl,
      verificationStatus: 'approved',
      isDemo: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const prog = DEMO_MENTORSHIP_PROGRAMMES[0];
    batch.set(doc(db, 'mentorshipProgrammes', prog.id), {
      id: prog.id,
      mentorId: sanitizeId(adminId),
      mentorName: prog.mentorName,
      mentorTitle: prog.mentorTitle,
      mentorVerified: true,
      title: prog.title,
      description: prog.description,
      expertiseArea: prog.expertiseArea,
      duration: prog.duration,
      format: prog.format,
      capacity: prog.capacity,
      meetingFrequency: prog.meetingFrequency,
      isPaid: prog.isPaid,
      feeDescription: prog.feeDescription,
      requirements: prog.requirements,
      status: 'active',
      isDemo: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Sentinel doc (total = 9 docs, well within <= 10 limit)
    batch.set(doc(db, 'meta', 'demoSeed'), {
      seededBy: sanitizeId(adminId),
      seededAt: serverTimestamp(),
    });

    await batch.commit();
    return { alreadySeeded: false, count: 8 };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'meta/demoSeed');
  }
}
