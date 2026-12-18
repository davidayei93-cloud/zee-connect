import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Users, Calendar, CheckCircle2 } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import {
  Button,
  Card,
  Modal,
  Textarea,
  VerifiedBadge,
  DemoIndicator,
  EmptyState,
  LoadingRows,
} from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';
import {
  getApprovedMentors,
  getActiveMentorshipProgrammes,
  submitMentorshipRequest,
} from '../firebase/services';
import { DEMO_MENTORS, DEMO_MENTORSHIP_PROGRAMMES, ASSETS } from '../data/demoData';

export default function MentorsPage() {
  const { firebaseUser, userDoc, talentProfile } = useAuth();
  const navigate = useNavigate();

  const [mentors, setMentors] = useState([]);
  const [programmes, setProgrammes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [selectedProgramme, setSelectedProgramme] = useState(null);
  const [learningGoals, setLearningGoals] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reqError, setReqError] = useState('');
  const [reqSuccess, setReqSuccess] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const [liveMentors, liveProgs] = await Promise.all([
          getApprovedMentors(),
          getActiveMentorshipProgrammes(),
        ]);
        if (!active) return;
        const mList = [...liveMentors];
        DEMO_MENTORS.forEach((d) => {
          if (!mList.some((x) => x.userId === d.userId)) mList.push(d);
        });
        setMentors(mList);

        const pList = [...liveProgs];
        DEMO_MENTORSHIP_PROGRAMMES.forEach((d) => {
          if (!pList.some((x) => x.id === d.id)) pList.push(d);
        });
        setProgrammes(pList);
      } catch {
        if (active) {
          setMentors(DEMO_MENTORS);
          setProgrammes(DEMO_MENTORSHIP_PROGRAMMES);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filteredMentors = mentors.filter((m) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${m.fullName} ${m.professionalTitle} ${(m.expertise || []).join(' ')} ${m.bio}`.toLowerCase().includes(q);
  });

  const filteredProgrammes = programmes.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${p.title} ${p.mentorName} ${p.expertiseArea} ${p.description}`.toLowerCase().includes(q);
  });

  const handleOpenRequest = (prog) => {
    if (!firebaseUser) return navigate('/login');
    if (!firebaseUser.emailVerified) return navigate('/verify-email');
    setReqError('');
    setLearningGoals('');
    setSelectedProgramme(prog);
  };

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    if (!selectedProgramme || !firebaseUser) return;
    if (learningGoals.trim().length < 10) {
      setReqError('Please describe your learning goals (at least 10 characters).');
      return;
    }
    setSubmitting(true);
    setReqError('');
    try {
      await submitMentorshipRequest({
        programmeId: selectedProgramme.id,
        programmeTitle: selectedProgramme.title,
        mentorId: selectedProgramme.mentorId,
        mentorName: selectedProgramme.mentorName,
        talentId: firebaseUser.uid,
        talentName: talentProfile?.fullName || userDoc?.displayName || firebaseUser.displayName || 'Talent',
        learningGoals,
      });
      setSelectedProgramme(null);
      setReqSuccess('Mentorship request submitted. Track its status in your Talent Dashboard.');
    } catch (err) {
      setReqError(err.message || 'Unable to submit mentorship request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6FA]">
      <Navbar />

      <div className="bg-white border-b border-[#E5EAF1]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <h1 className="text-3xl font-bold text-[#172B45] tracking-tight">Find Mentors</h1>
            <p className="text-sm text-[#687386] mt-1.5 max-w-2xl">
              Connect with verified practitioners offering individual and cohort mentorship programmes. Note: external video conferencing or payment gateways are arranged directly when scheduling sessions.
            </p>
          </div>
          <div className="w-full md:w-80 relative">
            <Search className="w-4 h-4 text-[#687386] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search mentors or expertise..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-[#E5EAF1] rounded-md bg-white"
            />
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-12">
        {reqSuccess && (
          <div className="p-4 bg-[#16A36A]/10 border border-[#16A36A]/30 rounded-lg flex items-center gap-2.5 text-sm text-[#172033]">
            <CheckCircle2 className="w-5 h-5 text-[#16A36A] shrink-0" />
            <span>{reqSuccess}</span>
          </div>
        )}

        {loading ? (
          <LoadingRows count={4} />
        ) : (
          <>
            {/* Verified Mentors Grid */}
            <section>
              <h2 className="text-xl font-bold text-[#172B45] mb-5">Verified Independent Mentors</h2>
              {filteredMentors.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title="No mentors match your search"
                  description="Try clearing your search term to explore all verified mentors."
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredMentors.map((mentor) => (
                    <Card key={mentor.userId} className="flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-start gap-3.5">
                          <img
                            src={mentor.avatarUrl || ASSETS.avatarDavidMorgan}
                            alt={mentor.fullName}
                            referrerPolicy="no-referrer"
                            className="w-14 h-14 rounded-md object-cover border border-[#E5EAF1] shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-base font-semibold text-[#172033]">{mentor.fullName}</h3>
                              <VerifiedBadge verified={mentor.verificationStatus === 'approved'} />
                            </div>
                            <p className="text-xs text-[#2563EB] font-medium mt-0.5">{mentor.professionalTitle}</p>
                            <p className="text-xs text-[#687386] mt-0.5 tabular-nums">
                              {mentor.yearsExperience} years experience · {mentor.country || 'Global'}
                            </p>
                          </div>
                        </div>
                        <p className="text-sm text-[#687386] mt-4 leading-relaxed line-clamp-3">{mentor.bio}</p>
                        {mentor.expertise?.length > 0 && (
                          <p className="text-xs text-[#172033] font-medium mt-3">
                            {mentor.expertise.join(' · ')}
                          </p>
                        )}
                      </div>
                      <div className="pt-3 border-t border-[#E5EAF1] flex items-center justify-between text-xs text-[#687386]">
                        <span>{mentor.availability || 'Open to mentees'}</span>
                        <span className="font-medium text-[#172033]">{mentor.feeInfo || 'Free'}</span>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </section>

            {/* Mentorship Programmes */}
            <section>
              <h2 className="text-xl font-bold text-[#172B45] mb-5">Active Mentorship Programmes</h2>
              {filteredProgrammes.length === 0 ? (
                <EmptyState
                  icon={Calendar}
                  title="No active mentorship programmes found"
                  description="Check back soon or adjust your search filter."
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {filteredProgrammes.map((prog) => (
                    <Card key={prog.id} className="flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#687386]">
                          <span className="font-semibold text-[#2563EB]">{prog.format} Mentorship</span>
                          <span aria-hidden="true">·</span>
                          <span>{prog.expertiseArea}</span>
                          <span aria-hidden="true">·</span>
                          <span>{prog.duration}</span>
                          <DemoIndicator isDemo={prog.isDemo} />
                        </div>

                        <h3 className="text-lg font-semibold text-[#172033] mt-1.5">{prog.title}</h3>
                        <div className="flex items-center gap-2 text-sm text-[#172033] mt-1">
                          <span>Led by {prog.mentorName}</span>
                          <VerifiedBadge verified={Boolean(prog.mentorVerified)} />
                        </div>

                        <p className="text-sm text-[#687386] mt-3 leading-relaxed">{prog.description}</p>

                        <div className="mt-4 pt-3 border-t border-[#E5EAF1] grid grid-cols-3 gap-2 text-xs">
                          <div>
                            <span className="text-[#687386] block">Frequency</span>
                            <span className="font-medium text-[#172033]">{prog.meetingFrequency}</span>
                          </div>
                          <div>
                            <span className="text-[#687386] block">Seats</span>
                            <span className="font-medium text-[#172033] tabular-nums">{prog.capacity} mentees</span>
                          </div>
                          <div>
                            <span className="text-[#687386] block">Fee</span>
                            <span className="font-medium text-[#172033]">{prog.feeDescription}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <Button onClick={() => handleOpenRequest(prog)}>Request Mentorship</Button>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <Modal
        open={Boolean(selectedProgramme)}
        onClose={() => setSelectedProgramme(null)}
        title={`Request Mentorship: ${selectedProgramme?.title || ''}`}
      >
        <form onSubmit={handleRequestSubmit} className="space-y-4">
          {reqError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700">
              {reqError}
            </div>
          )}
          <p className="text-xs text-[#687386]">
            Mentor: <strong className="text-[#172033]">{selectedProgramme?.mentorName}</strong> ·{' '}
            {selectedProgramme?.meetingFrequency}
          </p>
          <Textarea
            label="Your Learning Goals & Background"
            required
            rows={5}
            value={learningGoals}
            onChange={(e) => setLearningGoals(e.target.value)}
            placeholder="Share what skills you want to build, your current experience level, and what outcomes you hope to achieve..."
          />
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setSelectedProgramme(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Sending...' : 'Send Mentorship Request'}
            </Button>
          </div>
        </form>
      </Modal>

      <Footer />
    </div>
  );
}
