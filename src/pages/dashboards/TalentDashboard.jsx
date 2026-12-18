import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  Users,
  FileText,
  Bookmark,
  Award,
  FolderKanban,
  CheckSquare,
  ShieldCheck,
  MessageSquare,
  Bell,
  User,
  Settings,
  Download,
  ExternalLink,
  Upload,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import {
  Button,
  Card,
  Input,
  Textarea,
  Select,
  StatusTag,
  EmptyState,
  LoadingRows,
} from '../../components/ui/Primitives';
import { MessagesPanel, NotificationsPanel } from '../../components/dashboards/SharedDashboardModules';
import { useAuth } from '../../context/AuthContext';
import {
  getApplicationsForApplicant,
  withdrawApplication,
  getSavedOpportunities,
  toggleSaveOpportunity,
  getMentorshipRequestsByUser,
  getMentorshipSessions,
  getProgrammeParticipants,
  getInternshipTasks,
  updateTaskAsIntern,
  getCertificatesForUser,
  getEvaluationsForUser,
  getPublishedOpportunities,
  saveTalentProfile,
  updateUserDoc,
  uploadProtectedFile,
} from '../../firebase/services';
import { DEMO_OPPORTUNITIES, DEMO_CERTIFICATES } from '../../data/demoData';
import { downloadCertificatePdf } from '../../utils/certificatePdf';

export default function TalentDashboard() {
  const {
    firebaseUser,
    userDoc,
    talentProfile,
    notifications,
    refreshProfile,
    refreshNotifications,
    sendResetPasswordEmail,
  } = useAuth();

  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [applications, setApplications] = useState([]);
  const [savedOpps, setSavedOpps] = useState([]);
  const [mentorshipReqs, setMentorshipReqs] = useState([]);
  const [mentorshipSessions, setMentorshipSessions] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [recommendedOpps, setRecommendedOpps] = useState([]);

  // Profile editor state
  const [pForm, setPForm] = useState({
    fullName: '',
    headline: '',
    country: '',
    location: '',
    bio: '',
    experienceLevel: 'student',
    remotePreference: 'flexible',
    skillsText: '',
    interestsText: '',
    portfolioText: '',
    educationText: '',
    experienceText: '',
    cvUrl: '',
    cvFileName: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingCv, setUploadingCv] = useState(false);
  const [profileNotice, setProfileNotice] = useState('');
  const [settingsMsg, setSettingsMsg] = useState('');

  const loadAll = async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const [apps, saved, mReqs, mSess, parts, myTasks, certs, evals, pubOpps] = await Promise.all([
        getApplicationsForApplicant(firebaseUser.uid),
        getSavedOpportunities(firebaseUser.uid),
        getMentorshipRequestsByUser(firebaseUser.uid, 'talent'),
        getMentorshipSessions(firebaseUser.uid, 'talent'),
        getProgrammeParticipants(firebaseUser.uid, 'talent'),
        getInternshipTasks(firebaseUser.uid, 'talent'),
        getCertificatesForUser(firebaseUser.uid, 'participantId'),
        getEvaluationsForUser(firebaseUser.uid, 'talentId'),
        getPublishedOpportunities(),
      ]);
      setApplications(apps);
      setSavedOpps(saved);
      setMentorshipReqs(mReqs);
      setMentorshipSessions(mSess);
      setParticipants(parts);
      setTasks(myTasks);
      setCertificates(certs);
      setEvaluations(evals);

      const mergedOpps = [...pubOpps];
      DEMO_OPPORTUNITIES.forEach((d) => {
        if (!mergedOpps.some((m) => m.id === d.id)) mergedOpps.push(d);
      });
      setRecommendedOpps(mergedOpps.slice(0, 4));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [firebaseUser?.uid]);

  useEffect(() => {
    if (talentProfile) {
      setPForm({
        fullName: talentProfile.fullName || '',
        headline: talentProfile.headline || '',
        country: talentProfile.country || '',
        location: talentProfile.location || '',
        bio: talentProfile.bio || '',
        experienceLevel: talentProfile.experienceLevel || 'student',
        remotePreference: talentProfile.remotePreference || 'flexible',
        skillsText: (talentProfile.skills || []).join(', '),
        interestsText: (talentProfile.interests || []).join(', '),
        portfolioText: (talentProfile.portfolioLinks || []).join(', '),
        educationText: (talentProfile.education || [])
          .map((e) => (typeof e === 'string' ? e : `${e.institution || ''} (${e.period || ''})`))
          .join('\n'),
        experienceText: (talentProfile.experience || [])
          .map((e) => (typeof e === 'string' ? e : `${e.role || ''} — ${e.organisation || ''}`))
          .join('\n'),
        cvUrl: talentProfile.cvUrl || '',
        cvFileName: talentProfile.cvFileName || '',
      });
    }
  }, [talentProfile]);

  const profileCompletion = useMemo(() => {
    if (!talentProfile) return 20;
    const checks = [
      Boolean(talentProfile.fullName),
      Boolean(talentProfile.headline),
      Boolean(talentProfile.country && talentProfile.location),
      Boolean(talentProfile.bio),
      (talentProfile.skills || []).length > 0,
      (talentProfile.interests || []).length > 0,
      (talentProfile.education || []).length > 0,
      Boolean(talentProfile.cvUrl),
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [talentProfile]);

  const handleCvUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !firebaseUser) return;
    setUploadingCv(true);
    setProfileNotice('');
    try {
      const uploaded = await uploadProtectedFile('users', firebaseUser.uid, file);
      setPForm((p) => ({ ...p, cvUrl: uploaded.url, cvFileName: uploaded.name }));
      setProfileNotice('CV uploaded. Click Save Profile to store it.');
    } catch (err) {
      setProfileNotice(err.message);
    } finally {
      setUploadingCv(false);
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setSavingProfile(true);
    setProfileNotice('');
    try {
      await saveTalentProfile(
        firebaseUser.uid,
        {
          fullName: pForm.fullName,
          headline: pForm.headline,
          country: pForm.country,
          location: pForm.location,
          bio: pForm.bio,
          experienceLevel: pForm.experienceLevel,
          remotePreference: pForm.remotePreference,
          skills: pForm.skillsText.split(',').map((s) => s.trim()).filter(Boolean),
          interests: pForm.interestsText.split(',').map((s) => s.trim()).filter(Boolean),
          portfolioLinks: pForm.portfolioText.split(',').map((s) => s.trim()).filter(Boolean),
          education: pForm.educationText
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean)
            .map((line) => ({ institution: line, period: '' })),
          experience: pForm.experienceText
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean)
            .map((line) => ({ role: line, organisation: '' })),
          cvUrl: pForm.cvUrl,
          cvFileName: pForm.cvFileName,
        },
        Boolean(talentProfile)
      );
      await updateUserDoc(firebaseUser.uid, { displayName: pForm.fullName });
      await refreshProfile();
      setProfileNotice('Profile saved successfully.');
    } catch (err) {
      setProfileNotice(err.message || 'Could not save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'explore', label: 'Explore Opportunities', icon: Briefcase },
    { id: 'mentorship', label: 'Mentorship', icon: Users, count: mentorshipReqs.length },
    { id: 'applications', label: 'My Applications', icon: FileText, count: applications.length },
    { id: 'saved', label: 'Saved Opportunities', icon: Bookmark, count: savedOpps.length },
    { id: 'experience', label: 'My Experience', icon: Award, count: evaluations.length },
    { id: 'programmes', label: 'Active Programmes', icon: FolderKanban, count: participants.length },
    { id: 'tasks', label: 'Assigned Tasks', icon: CheckSquare, count: tasks.filter((t) => t.status !== 'completed').length },
    { id: 'certificates', label: 'Certificates', icon: ShieldCheck, count: certificates.length },
    { id: 'messages', label: 'Messages', icon: MessageSquare },
    { id: 'notifications', label: 'Notifications', icon: Bell, count: notifications.filter((n) => !n.read).length },
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const currentNav = navItems.find((n) => n.id === activeTab);

  return (
    <DashboardLayout
      title={currentNav?.label || 'Overview'}
      roleLabel="Talent Workspace"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      headerAction={
        <Link
          to="/opportunities"
          className="px-3.5 py-2 text-xs font-medium text-white bg-[#2563EB] rounded-md hover:bg-[#1d4ed8] whitespace-nowrap"
        >
          Browse Marketplace
        </Link>
      }
    >
      {loading ? (
        <LoadingRows count={4} />
      ) : (
        <>
          {/* 1. OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card padding="p-5">
                  <p className="text-xs text-[#687386]">Profile Completion</p>
                  <p className="text-2xl font-bold text-[#172B45] mt-1 tabular-nums">{profileCompletion}%</p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('profile')}
                    className="text-xs font-medium text-[#2563EB] hover:underline mt-2"
                  >
                    Update profile
                  </button>
                </Card>
                <Card padding="p-5">
                  <p className="text-xs text-[#687386]">Active Applications</p>
                  <p className="text-2xl font-bold text-[#172B45] mt-1 tabular-nums">
                    {applications.filter((a) => !['withdrawn', 'rejected'].includes(a.status)).length}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('applications')}
                    className="text-xs font-medium text-[#2563EB] hover:underline mt-2"
                  >
                    Track statuses
                  </button>
                </Card>
                <Card padding="p-5">
                  <p className="text-xs text-[#687386]">Active Internship Progress</p>
                  <p className="text-2xl font-bold text-[#172B45] mt-1 tabular-nums">
                    {participants.length > 0 ? `${participants[0].progressPercent || 0}%` : '—'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('programmes')}
                    className="text-xs font-medium text-[#2563EB] hover:underline mt-2"
                  >
                    {participants.length > 0 ? 'Open workspace' : 'No active internship'}
                  </button>
                </Card>
                <Card padding="p-5">
                  <p className="text-xs text-[#687386]">Verified Certificates</p>
                  <p className="text-2xl font-bold text-[#172B45] mt-1 tabular-nums">{certificates.length}</p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('certificates')}
                    className="text-xs font-medium text-[#2563EB] hover:underline mt-2"
                  >
                    View credentials
                  </button>
                </Card>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <Card className="lg:col-span-7">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-semibold text-[#172B45]">Recommended Opportunities</h2>
                    <Link to="/opportunities" className="text-xs font-medium text-[#2563EB] hover:underline">
                      Explore all
                    </Link>
                  </div>
                  <div className="divide-y divide-[#E5EAF1]">
                    {recommendedOpps.map((opp) => (
                      <div key={opp.id} className="py-3.5 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <Link
                            to={`/opportunities/${opp.id}`}
                            className="text-sm font-semibold text-[#172033] hover:text-[#2563EB] truncate block"
                          >
                            {opp.title}
                          </Link>
                          <p className="text-xs text-[#687386] mt-0.5">
                            {opp.organisationName} · {opp.category} · {opp.workArrangement}
                          </p>
                        </div>
                        <Link
                          to={`/opportunities/${opp.id}`}
                          className="text-xs font-semibold text-[#2563EB] whitespace-nowrap shrink-0"
                        >
                          View
                        </Link>
                      </div>
                    ))}
                  </div>
                </Card>

                <div className="lg:col-span-5 space-y-6">
                  <Card>
                    <h2 className="text-base font-semibold text-[#172B45] mb-3">Upcoming Mentorship Sessions</h2>
                    {mentorshipSessions.length === 0 ? (
                      <p className="text-sm text-[#687386]">
                        No scheduled mentorship sessions yet.{' '}
                        <Link to="/mentors" className="text-[#2563EB] hover:underline">
                          Find a mentor
                        </Link>
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {mentorshipSessions.slice(0, 3).map((s) => (
                          <div key={s.id} className="text-sm pb-3 border-b border-[#E5EAF1] last:border-b-0 last:pb-0">
                            <p className="font-medium text-[#172033]">{s.topic}</p>
                            <p className="text-xs text-[#687386] mt-0.5 tabular-nums">{s.scheduledDate}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>

                  <Card>
                    <h2 className="text-base font-semibold text-[#172B45] mb-3">Recent Notifications</h2>
                    {notifications.length === 0 ? (
                      <p className="text-sm text-[#687386]">You are all caught up.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {notifications.slice(0, 3).map((n) => (
                          <div key={n.id} className="text-xs">
                            <p className="font-semibold text-[#172033]">{n.title}</p>
                            <p className="text-[#687386]">{n.body}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                </div>
              </div>
            </div>
          )}

          {/* 2. EXPLORE */}
          {activeTab === 'explore' && (
            <Card>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E5EAF1]">
                <div>
                  <h2 className="text-lg font-semibold text-[#172B45]">Discover Opportunities</h2>
                  <p className="text-sm text-[#687386]">Open the full marketplace filter view to search all categories.</p>
                </div>
                <Link
                  to="/opportunities"
                  className="px-4 py-2 text-sm font-medium text-white bg-[#2563EB] rounded-md whitespace-nowrap shrink-0"
                >
                  Open Marketplace Filters
                </Link>
              </div>
              <div className="divide-y divide-[#E5EAF1] mt-2">
                {recommendedOpps.map((opp) => (
                  <div key={opp.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#172033]">{opp.title}</p>
                      <p className="text-xs text-[#687386] mt-0.5">
                        {opp.organisationName} · {opp.category} · {opp.location} · {opp.compensation}
                      </p>
                    </div>
                    <Link to={`/opportunities/${opp.id}`} className="text-xs font-semibold text-[#2563EB] hover:underline">
                      View & Apply
                    </Link>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* 3. MENTORSHIP */}
          {activeTab === 'mentorship' && (
            <div className="space-y-6">
              <Card>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-semibold text-[#172B45]">My Mentorship Requests</h2>
                  <Link to="/mentors" className="text-xs font-semibold text-[#2563EB] hover:underline">
                    Browse Mentors
                  </Link>
                </div>
                {mentorshipReqs.length === 0 ? (
                  <p className="text-sm text-[#687386]">You have not submitted any mentorship requests yet.</p>
                ) : (
                  <div className="divide-y divide-[#E5EAF1]">
                    {mentorshipReqs.map((req) => (
                      <div key={req.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-[#172033]">{req.programmeTitle}</p>
                          <p className="text-xs text-[#687386] mt-0.5">Mentor: {req.mentorName}</p>
                          <p className="text-xs text-[#687386] mt-1">{req.learningGoals}</p>
                          {req.feedback && (
                            <p className="text-xs text-[#172033] mt-1">Mentor Note: {req.feedback}</p>
                          )}
                        </div>
                        <StatusTag status={req.status} />
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card>
                <h2 className="text-base font-semibold text-[#172B45] mb-4">Scheduled Sessions</h2>
                {mentorshipSessions.length === 0 ? (
                  <p className="text-sm text-[#687386]">Sessions scheduled by your mentor will appear here.</p>
                ) : (
                  <div className="divide-y divide-[#E5EAF1]">
                    {mentorshipSessions.map((s) => (
                      <div key={s.id} className="py-3.5 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-semibold text-[#172033]">{s.topic}</p>
                          <p className="text-xs text-[#687386] tabular-nums">{s.scheduledDate}</p>
                          {s.meetingNote && <p className="text-xs text-[#687386] mt-1">{s.meetingNote}</p>}
                        </div>
                        <StatusTag status={s.status} />
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* 4. MY APPLICATIONS */}
          {activeTab === 'applications' && (
            <Card>
              <h2 className="text-base font-semibold text-[#172B45] mb-4">Application History & Status</h2>
              {applications.length === 0 ? (
                <EmptyState
                  icon={FileText}
                  title="No applications yet"
                  description="Apply to internships, jobs, or project tracks in the marketplace to track your status here."
                  action={
                    <Link to="/opportunities" className="px-4 py-2 text-sm font-medium text-white bg-[#2563EB] rounded-md">
                      Explore Opportunities
                    </Link>
                  }
                />
              ) : (
                <div className="divide-y divide-[#E5EAF1]">
                  {applications.map((app) => (
                    <div key={app.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <Link
                          to={`/opportunities/${app.opportunityId}`}
                          className="text-sm font-semibold text-[#172033] hover:text-[#2563EB]"
                        >
                          {app.opportunityTitle}
                        </Link>
                        <p className="text-xs text-[#687386] mt-0.5">
                          {app.organisationName} · {app.opportunityCategory}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <StatusTag status={app.status} />
                        {['submitted', 'under_review', 'shortlisted'].includes(app.status) && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={async () => {
                              await withdrawApplication(app.id);
                              await loadAll();
                            }}
                          >
                            Withdraw
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {/* 5. SAVED OPPORTUNITIES */}
          {activeTab === 'saved' && (
            <Card>
              <h2 className="text-base font-semibold text-[#172B45] mb-4">Saved Opportunities</h2>
              {savedOpps.length === 0 ? (
                <EmptyState
                  icon={Bookmark}
                  title="No saved opportunities"
                  description="Bookmark listings while browsing to revisit and apply later."
                />
              ) : (
                <div className="divide-y divide-[#E5EAF1]">
                  {savedOpps.map((s) => (
                    <div key={s.id} className="py-4 flex items-center justify-between gap-4">
                      <div>
                        <Link to={`/opportunities/${s.opportunityId}`} className="text-sm font-semibold text-[#172033] hover:text-[#2563EB]">
                          {s.opportunityTitle}
                        </Link>
                        <p className="text-xs text-[#687386] mt-0.5">
                          {s.organisationName} · {s.category}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/opportunities/${s.opportunityId}`}
                          className="px-3 py-1.5 text-xs font-medium text-white bg-[#2563EB] rounded-md"
                        >
                          Open
                        </Link>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={async () => {
                            await toggleSaveOpportunity(firebaseUser.uid, { id: s.opportunityId }, true);
                            await loadAll();
                          }}
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {/* 6. MY EXPERIENCE */}
          {activeTab === 'experience' && (
            <Card>
              <h2 className="text-base font-semibold text-[#172B45] mb-4">Completed Experience & Evaluations</h2>
              {evaluations.length === 0 && certificates.length === 0 ? (
                <EmptyState
                  icon={Award}
                  title="No completed experience records yet"
                  description="Once you complete an internship or mentorship programme and receive an evaluation, your verified record appears here."
                />
              ) : (
                <div className="space-y-4">
                  {evaluations.map((ev) => (
                    <div key={ev.id} className="p-4 bg-[#F4F6FA] border border-[#E5EAF1] rounded-md">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-[#172033]">
                          Evaluation by {ev.evaluatorName}
                        </p>
                        <span className="text-xs font-semibold text-[#16A36A] tabular-nums">
                          Rating: {ev.rating} / 5
                        </span>
                      </div>
                      <p className="text-sm text-[#172033] mt-2">{ev.summary}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {/* 7. ACTIVE PROGRAMMES */}
          {activeTab === 'programmes' && (
            <Card>
              <h2 className="text-base font-semibold text-[#172B45] mb-4">Internship Programmes</h2>
              {participants.length === 0 ? (
                <EmptyState
                  icon={FolderKanban}
                  title="No enrolled internship programmes"
                  description="When an organisation accepts your application and enrolls you into an internship cohort, your workspace will unlock here."
                />
              ) : (
                <div className="divide-y divide-[#E5EAF1]">
                  {participants.map((p) => (
                    <div key={p.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-[#172033]">{p.programmeTitle}</p>
                        <p className="text-xs text-[#687386] mt-0.5">
                          {p.organisationName} · Supervisor: {p.supervisorName} · {p.startDate} to {p.expectedEndDate}
                        </p>
                        <p className="text-xs font-medium text-[#2563EB] mt-1 tabular-nums">
                          Progress: {p.progressPercent || 0}%
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusTag status={p.status} />
                        <Link
                          to={`/workspace/${p.id}`}
                          className="px-3.5 py-2 text-xs font-medium text-white bg-[#172B45] rounded-md whitespace-nowrap"
                        >
                          Open Workspace
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {/* 8. ASSIGNED TASKS */}
          {activeTab === 'tasks' && (
            <Card>
              <h2 className="text-base font-semibold text-[#172B45] mb-4">Assigned Internship Tasks</h2>
              {tasks.length === 0 ? (
                <EmptyState
                  icon={CheckSquare}
                  title="No assigned tasks"
                  description="Tasks assigned by your internship supervisor will appear here and inside your Internship Workspace."
                />
              ) : (
                <div className="divide-y divide-[#E5EAF1]">
                  {tasks.map((t) => (
                    <div key={t.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-[#172033]">{t.title}</p>
                        <p className="text-xs text-[#687386] mt-0.5 tabular-nums">Deadline: {t.deadline}</p>
                        {t.supervisorFeedback && (
                          <p className="text-xs text-[#172033] mt-1">Feedback: {t.supervisorFeedback}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <StatusTag status={t.status} />
                        {t.status === 'not_started' && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={async () => {
                              await updateTaskAsIntern(t.id, 'in_progress');
                              await loadAll();
                            }}
                          >
                            Start Task
                          </Button>
                        )}
                        <Link
                          to={`/workspace/${t.participantId}`}
                          className="px-3 py-1.5 text-xs font-medium text-white bg-[#2563EB] rounded-md"
                        >
                          Open Workspace
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {/* 9. CERTIFICATES */}
          {activeTab === 'certificates' && (
            <Card>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-[#172B45]">Verified Completion Certificates</h2>
                <Link to="/verify" className="text-xs font-medium text-[#2563EB] hover:underline">
                  Public Verification Tool
                </Link>
              </div>
              {certificates.length === 0 ? (
                <div className="space-y-4">
                  <EmptyState
                    icon={ShieldCheck}
                    title="No issued certificates yet"
                    description="Complete an approved internship or mentorship programme to receive a verifiable PDF credential."
                  />
                  <div className="p-4 bg-[#F4F6FA] border border-[#E5EAF1] rounded-md flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-[#172033]">Sample Certificate Preview (Demo Record)</p>
                      <p className="text-xs text-[#687386] font-mono">{DEMO_CERTIFICATES[0].certificateId}</p>
                    </div>
                    <Link
                      to={`/verify/${DEMO_CERTIFICATES[0].certificateId}`}
                      className="text-xs font-semibold text-[#2563EB] hover:underline"
                    >
                      Inspect Demo Verification
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-[#E5EAF1]">
                  {certificates.map((cert) => (
                    <div key={cert.certificateId} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-[#172033]">{cert.programmeTitle}</p>
                        <p className="text-xs text-[#687386] mt-0.5 tabular-nums">
                          Issued by {cert.issuerName} · {cert.issuedAt} · ID:{' '}
                          <span className="font-mono text-[#172033]">{cert.certificateId}</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <StatusTag status={cert.status} />
                        <Link
                          to={`/verify/${cert.certificateId}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#172033] border border-[#E5EAF1] rounded-md hover:bg-[#F4F6FA]"
                        >
                          Verify <ExternalLink className="w-3 h-3" />
                        </Link>
                        <Button size="sm" variant="navy" onClick={() => downloadCertificatePdf(cert)}>
                          <Download className="w-3.5 h-3.5" />
                          PDF
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {/* 10. MESSAGES */}
          {activeTab === 'messages' && (
            <MessagesPanel currentUser={firebaseUser} displayName={talentProfile?.fullName || userDoc?.displayName} />
          )}

          {/* 11. NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <NotificationsPanel notifications={notifications} onRefresh={refreshNotifications} />
          )}

          {/* 12. MY PROFILE */}
          {activeTab === 'profile' && (
            <Card>
              <form onSubmit={handleProfileSave} className="space-y-5">
                <div className="flex items-center justify-between pb-4 border-b border-[#E5EAF1]">
                  <div>
                    <h2 className="text-lg font-semibold text-[#172B45]">Professional Talent Profile</h2>
                    <p className="text-xs text-[#687386]">Profile completeness: {profileCompletion}%</p>
                  </div>
                  <Button type="submit" disabled={savingProfile}>
                    {savingProfile ? 'Saving...' : 'Save Profile'}
                  </Button>
                </div>

                {profileNotice && (
                  <div className="p-3 bg-[#F4F6FA] border border-[#E5EAF1] rounded-md text-xs text-[#172033]">
                    {profileNotice}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Full Name"
                    required
                    value={pForm.fullName}
                    onChange={(e) => setPForm((p) => ({ ...p, fullName: e.target.value }))}
                  />
                  <Input
                    label="Professional Headline"
                    value={pForm.headline}
                    onChange={(e) => setPForm((p) => ({ ...p, headline: e.target.value }))}
                    placeholder="e.g. Final-Year CS Student & React Developer"
                  />
                  <Input
                    label="Country"
                    required
                    value={pForm.country}
                    onChange={(e) => setPForm((p) => ({ ...p, country: e.target.value }))}
                  />
                  <Input
                    label="City / Location"
                    required
                    value={pForm.location}
                    onChange={(e) => setPForm((p) => ({ ...p, location: e.target.value }))}
                  />
                  <Select
                    label="Experience Level"
                    value={pForm.experienceLevel}
                    onChange={(e) => setPForm((p) => ({ ...p, experienceLevel: e.target.value }))}
                  >
                    <option value="student">Student</option>
                    <option value="graduate">Recent Graduate</option>
                    <option value="entry">Young Professional</option>
                    <option value="career_switcher">Career Switcher</option>
                    <option value="mid">Mid-Level</option>
                  </Select>
                  <Select
                    label="Remote Availability"
                    value={pForm.remotePreference}
                    onChange={(e) => setPForm((p) => ({ ...p, remotePreference: e.target.value }))}
                  >
                    <option value="flexible">Flexible (Remote / Hybrid / Onsite)</option>
                    <option value="remote">Remote Only</option>
                    <option value="hybrid">Hybrid</option>
                    <option value="onsite">Onsite</option>
                  </Select>
                </div>

                <Textarea
                  label="Professional Summary"
                  rows={3}
                  value={pForm.bio}
                  onChange={(e) => setPForm((p) => ({ ...p, bio: e.target.value }))}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Skills (comma-separated)"
                    value={pForm.skillsText}
                    onChange={(e) => setPForm((p) => ({ ...p, skillsText: e.target.value }))}
                  />
                  <Input
                    label="Career Interests (comma-separated)"
                    value={pForm.interestsText}
                    onChange={(e) => setPForm((p) => ({ ...p, interestsText: e.target.value }))}
                  />
                </div>

                <Input
                  label="Portfolio / GitHub / LinkedIn URLs (comma-separated)"
                  value={pForm.portfolioText}
                  onChange={(e) => setPForm((p) => ({ ...p, portfolioText: e.target.value }))}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Textarea
                    label="Education (one entry per line)"
                    rows={3}
                    value={pForm.educationText}
                    onChange={(e) => setPForm((p) => ({ ...p, educationText: e.target.value }))}
                  />
                  <Textarea
                    label="Previous Experience (one entry per line)"
                    rows={3}
                    value={pForm.experienceText}
                    onChange={(e) => setPForm((p) => ({ ...p, experienceText: e.target.value }))}
                  />
                </div>

                <div className="pt-3 border-t border-[#E5EAF1] space-y-2">
                  <label className="block text-sm font-medium text-[#172033]">Default CV / Resume</label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-[#F4F6FA] border border-[#E5EAF1] rounded-md cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingCv ? 'Uploading...' : 'Upload CV PDF'}</span>
                      <input type="file" accept=".pdf,.doc,.docx" onChange={handleCvUpload} className="hidden" />
                    </label>
                    <Input
                      placeholder="Or paste CV document URL"
                      value={pForm.cvUrl}
                      onChange={(e) => setPForm((p) => ({ ...p, cvUrl: e.target.value, cvFileName: 'CV Link' }))}
                      className="flex-1"
                    />
                  </div>
                  {pForm.cvFileName && <p className="text-xs text-[#16A36A]">Stored CV: {pForm.cvFileName}</p>}
                </div>
              </form>
            </Card>
          )}

          {/* 13. SETTINGS */}
          {activeTab === 'settings' && (
            <Card className="space-y-5">
              <h2 className="text-lg font-semibold text-[#172B45]">Account Settings</h2>
              {settingsMsg && (
                <div className="p-3 bg-[#F4F6FA] border border-[#E5EAF1] rounded-md text-xs text-[#172033]">
                  {settingsMsg}
                </div>
              )}
              <div className="text-sm space-y-2">
                <p><span className="text-[#687386]">Email:</span> <strong>{firebaseUser?.email}</strong></p>
                <p><span className="text-[#687386]">Account Role:</span> <strong className="capitalize">{userDoc?.role}</strong></p>
              </div>
              <div className="pt-4 border-t border-[#E5EAF1] flex flex-wrap gap-3">
                <Button
                  variant="secondary"
                  onClick={async () => {
                    await sendResetPasswordEmail(firebaseUser.email);
                    setSettingsMsg('Password reset link sent to ' + firebaseUser.email);
                  }}
                >
                  Send Password Reset Email
                </Button>
              </div>
            </Card>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
