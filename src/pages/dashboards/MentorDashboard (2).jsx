import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  User,
  BookOpen,
  PlusCircle,
  Inbox,
  Users,
  Calendar,
  Award,
  MessageSquare,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import {
  Button,
  Card,
  Input,
  Textarea,
  Select,
  StatusTag,
  VerifiedBadge,
  EmptyState,
  LoadingRows,
} from '../../components/ui/Primitives';
import { MessagesPanel } from '../../components/dashboards/SharedDashboardModules';
import { useAuth } from '../../context/AuthContext';
import {
  saveMentorProfile,
  submitVerificationRequest,
  getMentorProgrammes,
  createMentorshipProgramme,
  getMentorshipRequestsByUser,
  respondMentorshipRequest,
  getMentorshipSessions,
  createMentorshipSession,
  updateMentorshipSession,
  submitEvaluationAndIssueCertificate,
  createOpportunity,
  startOrGetConversation,
} from '../../firebase/services';
import { INDUSTRIES } from '../../firebase/blueprintConstraints';

export default function MentorDashboard() {
  const { firebaseUser, userDoc, mentorProfile, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');

  const [programmes, setProgrammes] = useState([]);
  const [requests, setRequests] = useState([]);
  const [sessions, setSessions] = useState([]);

  const [profileForm, setProfileForm] = useState({
    fullName: '',
    professionalTitle: '',
    organisationName: '',
    country: '',
    yearsExperience: 5,
    bio: '',
    expertiseText: '',
    portfolioText: '',
    credentialsSummary: '',
    availability: '',
    feeInfo: 'Free mentorship',
  });

  const [progForm, setProgForm] = useState({
    title: '',
    description: '',
    expertiseArea: INDUSTRIES[0],
    duration: '8 weeks',
    format: 'Individual',
    capacity: 4,
    meetingFrequency: 'Weekly 45-min call',
    isPaid: false,
    feeDescription: 'Free (Pro Bono)',
    requirements: '',
  });

  const [sessionForm, setSessionForm] = useState({
    requestId: '',
    topic: '',
    scheduledDate: '',
    meetingNote: '',
  });

  const [feedbackForm, setFeedbackForm] = useState({
    requestId: '',
    rating: 5,
    summary: '',
    issueCertificate: true,
  });

  const [projForm, setProjForm] = useState({
    title: '',
    industry: INDUSTRIES[0],
    country: 'Global',
    location: 'Remote',
    deadline: '2027-04-30',
    shortDescription: '',
    fullDescription: '',
    skillsText: '',
  });

  const isVerified = mentorProfile?.verificationStatus === 'approved';

  const loadAll = async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const [progs, reqs, sess] = await Promise.all([
        getMentorProgrammes(firebaseUser.uid),
        getMentorshipRequestsByUser(firebaseUser.uid, 'mentor'),
        getMentorshipSessions(firebaseUser.uid, 'mentor'),
      ]);
      setProgrammes(progs);
      setRequests(reqs);
      setSessions(sess);
      const accepted = reqs.filter((r) => r.status === 'accepted');
      if (accepted.length > 0 && !sessionForm.requestId) {
        setSessionForm((f) => ({ ...f, requestId: accepted[0].id }));
        setFeedbackForm((f) => ({ ...f, requestId: accepted[0].id }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [firebaseUser?.uid]);

  useEffect(() => {
    if (mentorProfile) {
      setProfileForm({
        fullName: mentorProfile.fullName || '',
        professionalTitle: mentorProfile.professionalTitle || '',
        organisationName: mentorProfile.organisationName || '',
        country: mentorProfile.country || '',
        yearsExperience: mentorProfile.yearsExperience || 0,
        bio: mentorProfile.bio || '',
        expertiseText: (mentorProfile.expertise || []).join(', '),
        portfolioText: (mentorProfile.portfolioLinks || []).join(', '),
        credentialsSummary: mentorProfile.credentialsSummary || '',
        availability: mentorProfile.availability || '',
        feeInfo: mentorProfile.feeInfo || 'Free mentorship',
      });
    }
  }, [mentorProfile]);

  const acceptedMentees = requests.filter((r) => r.status === 'accepted' || r.status === 'completed');

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'profile', label: 'Mentor Profile', icon: User },
    { id: 'programmes', label: 'My Programmes', icon: BookOpen, count: programmes.length },
    { id: 'create-prog', label: 'Create Programme', icon: PlusCircle },
    { id: 'requests', label: 'Mentee Requests', icon: Inbox, count: requests.filter((r) => r.status === 'pending').length },
    { id: 'mentees', label: 'My Mentees', icon: Users, count: acceptedMentees.length },
    { id: 'sessions', label: 'Sessions', icon: Calendar, count: sessions.length },
    { id: 'feedback', label: 'Feedback & Certificates', icon: Award },
    { id: 'messages', label: 'Messages', icon: MessageSquare },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const currentNav = navItems.find((n) => n.id === activeTab);

  return (
    <DashboardLayout
      title={currentNav?.label || 'Overview'}
      roleLabel="Mentor Workspace"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      headerAction={
        isVerified && (
          <Button size="sm" onClick={() => setActiveTab('create-prog')}>
            Create Programme
          </Button>
        )
      }
    >
      {notice && (
        <div className="mb-5 p-3.5 bg-white border border-[#2563EB]/30 rounded-md text-sm text-[#172033] flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} className="text-xs font-medium text-[#2563EB]">
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <LoadingRows count={3} />
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-[#172B45]">{mentorProfile?.fullName}</h2>
                    <VerifiedBadge verified={isVerified} />
                  </div>
                  <p className="text-sm text-[#687386]">{mentorProfile?.professionalTitle}</p>
                </div>
                <StatusTag status={mentorProfile?.verificationStatus || 'not_submitted'} />
              </Card>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <Card padding="p-5">
                  <p className="text-xs text-[#687386]">Published Programmes</p>
                  <p className="text-2xl font-bold text-[#172B45] mt-1 tabular-nums">{programmes.length}</p>
                </Card>
                <Card padding="p-5">
                  <p className="text-xs text-[#687386]">Pending Requests</p>
                  <p className="text-2xl font-bold text-[#172B45] mt-1 tabular-nums">
                    {requests.filter((r) => r.status === 'pending').length}
                  </p>
                </Card>
                <Card padding="p-5">
                  <p className="text-xs text-[#687386]">Active Mentees</p>
                  <p className="text-2xl font-bold text-[#172B45] mt-1 tabular-nums">{acceptedMentees.length}</p>
                </Card>
                <Card padding="p-5">
                  <p className="text-xs text-[#687386]">Scheduled Sessions</p>
                  <p className="text-2xl font-bold text-[#172B45] mt-1 tabular-nums">{sessions.length}</p>
                </Card>
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <Card>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await saveMentorProfile(
                    firebaseUser.uid,
                    {
                      ...profileForm,
                      expertise: profileForm.expertiseText.split(',').map((s) => s.trim()).filter(Boolean),
                      portfolioLinks: profileForm.portfolioText.split(',').map((s) => s.trim()).filter(Boolean),
                    },
                    Boolean(mentorProfile)
                  );
                  await refreshProfile();
                  setNotice('Mentor profile updated.');
                }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between pb-3 border-b border-[#E5EAF1]">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold text-[#172B45]">Mentor Profile & Verification</h2>
                    <StatusTag status={mentorProfile?.verificationStatus || 'not_submitted'} />
                  </div>
                  <Button type="submit">Save Profile</Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input label="Full Name" required value={profileForm.fullName} onChange={(e) => setProfileForm((f) => ({ ...f, fullName: e.target.value }))} />
                  <Input label="Professional Title" required value={profileForm.professionalTitle} onChange={(e) => setProfileForm((f) => ({ ...f, professionalTitle: e.target.value }))} />
                  <Input label="Current Organisation" value={profileForm.organisationName} onChange={(e) => setProfileForm((f) => ({ ...f, organisationName: e.target.value }))} />
                  <Input label="Country" value={profileForm.country} onChange={(e) => setProfileForm((f) => ({ ...f, country: e.target.value }))} />
                  <Input label="Years of Experience" type="number" min="0" max="60" required value={profileForm.yearsExperience} onChange={(e) => setProfileForm((f) => ({ ...f, yearsExperience: e.target.value }))} />
                  <Input label="Availability" value={profileForm.availability} onChange={(e) => setProfileForm((f) => ({ ...f, availability: e.target.value }))} placeholder="e.g. 2 mentees · Bi-weekly" />
                </div>

                <Textarea label="Professional Biography" required rows={4} value={profileForm.bio} onChange={(e) => setProfileForm((f) => ({ ...f, bio: e.target.value }))} />
                <Input label="Areas of Expertise (comma-separated)" value={profileForm.expertiseText} onChange={(e) => setProfileForm((f) => ({ ...f, expertiseText: e.target.value }))} />
                <Input label="Portfolio / LinkedIn / GitHub Links (comma-separated)" value={profileForm.portfolioText} onChange={(e) => setProfileForm((f) => ({ ...f, portfolioText: e.target.value }))} />
                <Textarea label="Credentials Summary for Verification" rows={3} value={profileForm.credentialsSummary} onChange={(e) => setProfileForm((f) => ({ ...f, credentialsSummary: e.target.value }))} />

                {!isVerified && (
                  <Button
                    type="button"
                    variant="navy"
                    onClick={async () => {
                      await submitVerificationRequest({
                        targetType: 'mentor',
                        targetId: firebaseUser.uid,
                        submittedBy: firebaseUser.uid,
                        targetName: profileForm.fullName,
                        notes: profileForm.credentialsSummary,
                      });
                      await refreshProfile();
                      setNotice('Mentor credentials submitted for admin review.');
                    }}
                  >
                    Submit Credentials for Admin Verification
                  </Button>
                )}
              </form>
            </Card>
          )}

          {activeTab === 'programmes' && (
            <Card>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-[#172B45]">My Mentorship Programmes</h2>
                <Button size="sm" onClick={() => setActiveTab('create-prog')} disabled={!isVerified}>
                  New Programme
                </Button>
              </div>
              {programmes.length === 0 ? (
                <EmptyState
                  icon={BookOpen}
                  title="No programmes created"
                  description={isVerified ? 'Publish an individual or group mentorship track.' : 'Complete mentor verification to publish programmes.'}
                />
              ) : (
                <div className="divide-y divide-[#E5EAF1]">
                  {programmes.map((p) => (
                    <div key={p.id} className="py-4 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-[#172033]">{p.title}</p>
                        <p className="text-xs text-[#687386] mt-0.5">
                          {p.format} · {p.duration} · {p.meetingFrequency} · {p.feeDescription}
                        </p>
                      </div>
                      <StatusTag status={p.status} />
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {activeTab === 'create-prog' && (
            <div className="space-y-6">
              {!isVerified ? (
                <EmptyState
                  icon={ShieldCheck}
                  title="Mentor Verification Required"
                  description="An administrator must approve your mentor credentials before you can publish mentorship programmes or project-based opportunities."
                  action={<Button onClick={() => setActiveTab('profile')}>Submit Credentials</Button>}
                />
              ) : (
                <>
                  <Card>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        await createMentorshipProgramme(
                          firebaseUser.uid,
                          mentorProfile.fullName,
                          mentorProfile.professionalTitle,
                          progForm
                        );
                        setProgForm((f) => ({ ...f, title: '', description: '' }));
                        setNotice('Mentorship programme published.');
                        await loadAll();
                        setActiveTab('programmes');
                      }}
                      className="space-y-4"
                    >
                      <h2 className="text-lg font-semibold text-[#172B45]">Create Mentorship Programme</h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Input label="Programme Title" required value={progForm.title} onChange={(e) => setProgForm((f) => ({ ...f, title: e.target.value }))} />
                        <Select label="Expertise Area" value={progForm.expertiseArea} onChange={(e) => setProgForm((f) => ({ ...f, expertiseArea: e.target.value }))}>
                          {INDUSTRIES.map((i) => <option key={i} value={i}>{i}</option>)}
                        </Select>
                        <Select label="Format" value={progForm.format} onChange={(e) => setProgForm((f) => ({ ...f, format: e.target.value }))}>
                          <option value="Individual">Individual (1-on-1)</option>
                          <option value="Group">Group Cohort</option>
                        </Select>
                        <Input label="Available Mentee Seats" type="number" min="1" max="50" required value={progForm.capacity} onChange={(e) => setProgForm((f) => ({ ...f, capacity: Number(e.target.value) }))} />
                        <Input label="Duration" required value={progForm.duration} onChange={(e) => setProgForm((f) => ({ ...f, duration: e.target.value }))} />
                        <Input label="Meeting Frequency" required value={progForm.meetingFrequency} onChange={(e) => setProgForm((f) => ({ ...f, meetingFrequency: e.target.value }))} />
                        <Select label="Fee Structure" value={progForm.isPaid ? 'paid' : 'free'} onChange={(e) => setProgForm((f) => ({ ...f, isPaid: e.target.value === 'paid', feeDescription: e.target.value === 'paid' ? 'Paid track (external billing)' : 'Free (Pro Bono)' }))}>
                          <option value="free">Free (Pro Bono)</option>
                          <option value="paid">Paid Programme</option>
                        </Select>
                        <Input label="Fee Details" value={progForm.feeDescription} onChange={(e) => setProgForm((f) => ({ ...f, feeDescription: e.target.value }))} />
                      </div>
                      <Textarea label="Programme Description" required rows={4} value={progForm.description} onChange={(e) => setProgForm((f) => ({ ...f, description: e.target.value }))} />
                      <Textarea label="Application Requirements" rows={2} value={progForm.requirements} onChange={(e) => setProgForm((f) => ({ ...f, requirements: e.target.value }))} />
                      <Button type="submit">Publish Mentorship Programme</Button>
                    </form>
                  </Card>

                  <Card>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        await createOpportunity({
                          publisherType: 'mentor',
                          organisationId: '',
                          organisationName: `${mentorProfile.fullName} (Independent Mentor)`,
                          publisherId: firebaseUser.uid,
                          title: projForm.title,
                          category: 'Project-Based Experience',
                          industry: projForm.industry,
                          country: projForm.country,
                          location: projForm.location,
                          workArrangement: 'Remote',
                          isPaid: false,
                          compensation: 'Unpaid / Mentored Project',
                          experienceLevel: 'All Levels',
                          duration: '6 weeks',
                          workingHours: '5 hrs / week',
                          deadline: projForm.deadline,
                          shortDescription: projForm.shortDescription,
                          fullDescription: projForm.fullDescription,
                          requiredSkills: projForm.skillsText.split(',').map((s) => s.trim()).filter(Boolean),
                          responsibilities: [],
                          requirements: [],
                          benefits: ['Verified Mentor Completion Record'],
                        });
                        setProjForm((f) => ({ ...f, title: '', shortDescription: '', fullDescription: '' }));
                        setNotice('Project-based experience published to marketplace.');
                      }}
                      className="space-y-4"
                    >
                      <h2 className="text-base font-semibold text-[#172B45]">Publish Project-Based Experience Opportunity</h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Input label="Project Title" required value={projForm.title} onChange={(e) => setProjForm((f) => ({ ...f, title: e.target.value }))} />
                        <Input label="Deadline" type="date" required value={projForm.deadline} onChange={(e) => setProjForm((f) => ({ ...f, deadline: e.target.value }))} />
                      </div>
                      <Input label="Skills (comma-separated)" value={projForm.skillsText} onChange={(e) => setProjForm((f) => ({ ...f, skillsText: e.target.value }))} />
                      <Textarea label="Short Summary" required rows={2} value={projForm.shortDescription} onChange={(e) => setProjForm((f) => ({ ...f, shortDescription: e.target.value }))} />
                      <Textarea label="Full Project Scope" required rows={3} value={projForm.fullDescription} onChange={(e) => setProjForm((f) => ({ ...f, fullDescription: e.target.value }))} />
                      <Button type="submit" variant="navy">Publish Project Opportunity</Button>
                    </form>
                  </Card>
                </>
              )}
            </div>
          )}

          {activeTab === 'requests' && (
            <Card>
              <h2 className="text-base font-semibold text-[#172B45] mb-4">Incoming Mentorship Requests</h2>
              {requests.length === 0 ? (
                <EmptyState icon={Inbox} title="No mentorship requests yet" description="Requests from talents interested in your programmes will appear here." />
              ) : (
                <div className="divide-y divide-[#E5EAF1]">
                  {requests.map((req) => (
                    <div key={req.id} className="py-4 space-y-2">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-[#172033]">{req.talentName}</p>
                          <p className="text-xs text-[#2563EB]">{req.programmeTitle}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusTag status={req.status} />
                          {req.status === 'pending' && (
                            <>
                              <Button
                                size="sm"
                                variant="success"
                                onClick={async () => {
                                  await respondMentorshipRequest(req, 'accepted', 'Welcome to the mentorship track.');
                                  await loadAll();
                                }}
                              >
                                Accept
                              </Button>
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={async () => {
                                  await respondMentorshipRequest(req, 'declined', 'Capacity currently full.');
                                  await loadAll();
                                }}
                              >
                                Decline
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                      <p className="text-sm text-[#687386]">{req.learningGoals}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {activeTab === 'mentees' && (
            <Card>
              <h2 className="text-base font-semibold text-[#172B45] mb-4">My Mentees</h2>
              {acceptedMentees.length === 0 ? (
                <EmptyState icon={Users} title="No active mentees" description="Accept a mentorship request to begin scheduling sessions." />
              ) : (
                <div className="divide-y divide-[#E5EAF1]">
                  {acceptedMentees.map((m) => (
                    <div key={m.id} className="py-4 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-[#172033]">{m.talentName}</p>
                        <p className="text-xs text-[#687386]">{m.programmeTitle}</p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <StatusTag status={m.status} />
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={async () => {
                            await startOrGetConversation({
                              currentUserId: firebaseUser.uid,
                              currentUserName: mentorProfile.fullName,
                              otherUserId: m.talentId,
                              otherUserName: m.talentName,
                              subject: m.programmeTitle,
                            });
                            setActiveTab('messages');
                          }}
                        >
                          Message
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {activeTab === 'sessions' && (
            <div className="space-y-6">
              <Card>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const req = acceptedMentees.find((r) => r.id === sessionForm.requestId);
                    if (!req) return setNotice('Accept a mentee first before scheduling sessions.');
                    await createMentorshipSession({
                      requestId: req.id,
                      programmeId: req.programmeId,
                      mentorId: firebaseUser.uid,
                      talentId: req.talentId,
                      talentName: req.talentName,
                      topic: sessionForm.topic,
                      scheduledDate: sessionForm.scheduledDate,
                      meetingNote: sessionForm.meetingNote,
                    });
                    setSessionForm((f) => ({ ...f, topic: '', scheduledDate: '', meetingNote: '' }));
                    setNotice('Session scheduled.');
                    await loadAll();
                  }}
                  className="space-y-4"
                >
                  <h2 className="text-base font-semibold text-[#172B45]">Schedule Mentorship Session</h2>
                  <p className="text-xs text-[#687386]">
                    Record session schedule and external meeting link/notes (external video conferencing must be configured separately).
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Select label="Mentee" value={sessionForm.requestId} onChange={(e) => setSessionForm((f) => ({ ...f, requestId: e.target.value }))}>
                      {acceptedMentees.map((m) => (
                        <option key={m.id} value={m.id}>{m.talentName} ({m.programmeTitle})</option>
                      ))}
                    </Select>
                    <Input label="Session Topic" required value={sessionForm.topic} onChange={(e) => setSessionForm((f) => ({ ...f, topic: e.target.value }))} />
                    <Input label="Date & Time" required value={sessionForm.scheduledDate} onChange={(e) => setSessionForm((f) => ({ ...f, scheduledDate: e.target.value }))} placeholder="2027-02-12 15:00 UTC" />
                  </div>
                  <Textarea label="Agenda / External Meeting Note" rows={2} value={sessionForm.meetingNote} onChange={(e) => setSessionForm((f) => ({ ...f, meetingNote: e.target.value }))} />
                  <Button type="submit" disabled={acceptedMentees.length === 0}>Schedule Session</Button>
                </form>
              </Card>

              <Card>
                <h2 className="text-base font-semibold text-[#172B45] mb-4">Logged Sessions</h2>
                {sessions.length === 0 ? (
                  <p className="text-sm text-[#687386]">No sessions scheduled yet.</p>
                ) : (
                  <div className="divide-y divide-[#E5EAF1]">
                    {sessions.map((s) => (
                      <div key={s.id} className="py-3.5 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-semibold text-[#172033]">{s.topic} — {s.talentName}</p>
                          <p className="text-xs text-[#687386] tabular-nums">{s.scheduledDate}</p>
                          {s.meetingNote && <p className="text-xs text-[#687386] mt-1">{s.meetingNote}</p>}
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusTag status={s.status} />
                          {s.status === 'scheduled' && (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={async () => {
                                await updateMentorshipSession(s.id, { status: 'completed', meetingNote: s.meetingNote });
                                await loadAll();
                              }}
                            >
                              Mark Completed
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          )}

          {activeTab === 'feedback' && (
            <Card>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const req = acceptedMentees.find((r) => r.id === feedbackForm.requestId);
                  if (!req) return setNotice('Select an active mentee first.');
                  const res = await submitEvaluationAndIssueCertificate({
                    targetType: 'mentorship',
                    programmeId: req.programmeId,
                    participantRecordId: req.id,
                    evaluatorId: firebaseUser.uid,
                    evaluatorName: mentorProfile.fullName,
                    issuerName: mentorProfile.fullName,
                    talentId: req.talentId,
                    talentName: req.talentName,
                    programmeTitle: req.programmeTitle,
                    programmeCategory: 'Mentorship Programme',
                    startDate: new Date().toISOString().slice(0, 10),
                    rating: feedbackForm.rating,
                    competencies: ['Mentorship Milestones'],
                    summary: feedbackForm.summary,
                    approvedCompletion: feedbackForm.issueCertificate,
                  });
                  setFeedbackForm((f) => ({ ...f, summary: '' }));
                  setNotice(
                    res.certificateId
                      ? `Completion recorded and Certificate ${res.certificateId} issued.`
                      : 'Mentee feedback recorded.'
                  );
                  await loadAll();
                }}
                className="space-y-4"
              >
                <h2 className="text-lg font-semibold text-[#172B45]">Mentee Feedback & Programme Completion</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Select label="Mentee" value={feedbackForm.requestId} onChange={(e) => setFeedbackForm((f) => ({ ...f, requestId: e.target.value }))}>
                    {acceptedMentees.map((m) => (
                      <option key={m.id} value={m.id}>{m.talentName} ({m.programmeTitle})</option>
                    ))}
                  </Select>
                  <Select label="Rating" value={feedbackForm.rating} onChange={(e) => setFeedbackForm((f) => ({ ...f, rating: Number(e.target.value) }))}>
                    <option value={5}>5 — Outstanding</option>
                    <option value={4}>4 — Strong Progress</option>
                    <option value={3}>3 — Satisfactory</option>
                  </Select>
                </div>
                <Textarea label="Completion Evaluation & Feedback" required rows={4} value={feedbackForm.summary} onChange={(e) => setFeedbackForm((f) => ({ ...f, summary: e.target.value }))} />
                <label className="flex items-center gap-2 text-sm text-[#172033]">
                  <input type="checkbox" checked={feedbackForm.issueCertificate} onChange={(e) => setFeedbackForm((f) => ({ ...f, issueCertificate: e.target.checked }))} />
                  <span>Confirm mentorship completion and issue verifiable Certificate</span>
                </label>
                <Button type="submit" disabled={acceptedMentees.length === 0}>Submit Feedback & Complete</Button>
              </form>
            </Card>
          )}

          {activeTab === 'messages' && (
            <MessagesPanel currentUser={firebaseUser} displayName={mentorProfile?.fullName || userDoc?.displayName} />
          )}

          {activeTab === 'settings' && (
            <Card className="space-y-3">
              <h2 className="text-lg font-semibold text-[#172B45]">Mentor Account Settings</h2>
              <p className="text-sm text-[#687386]">Email: <strong>{firebaseUser?.email}</strong></p>
            </Card>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
