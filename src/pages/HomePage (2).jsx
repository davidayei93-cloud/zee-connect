import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ArrowRight, ShieldCheck, CheckCircle2, Briefcase, GraduationCap, Compass, Users, HeartHandshake, FolderGit2 } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import OpportunityCard from '../components/OpportunityCard';
import { VerifiedBadge, DemoIndicator } from '../components/ui/Primitives';
import { getPublishedOpportunities, getApprovedOrganisations, getApprovedMentors } from '../firebase/services';
import {
  DEMO_OPPORTUNITIES,
  DEMO_ORGANISATIONS,
  DEMO_MENTORS,
  ASSETS,
} from '../data/demoData';
import { OPPORTUNITY_CATEGORIES, INDUSTRIES, WORK_ARRANGEMENTS } from '../firebase/blueprintConstraints';

export default function HomePage() {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState('');
  const [industry, setIndustry] = useState('');
  const [location, setLocation] = useState('');
  const [arrangement, setArrangement] = useState('');

  const [opportunities, setOpportunities] = useState(DEMO_OPPORTUNITIES);
  const [organisations, setOrganisations] = useState(DEMO_ORGANISATIONS);
  const [mentors, setMentors] = useState(DEMO_MENTORS);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [liveOpps, liveOrgs, liveMentors] = await Promise.all([
          getPublishedOpportunities(),
          getApprovedOrganisations(),
          getApprovedMentors(),
        ]);
        if (!active) return;

        const mergedOpps = [...liveOpps];
        DEMO_OPPORTUNITIES.forEach((d) => {
          if (!mergedOpps.some((m) => m.id === d.id)) mergedOpps.push(d);
        });
        setOpportunities(mergedOpps.slice(0, 6));

        const mergedOrgs = [...liveOrgs];
        DEMO_ORGANISATIONS.forEach((d) => {
          if (!mergedOrgs.some((m) => m.id === d.id)) mergedOrgs.push(d);
        });
        setOrganisations(mergedOrgs.slice(0, 3));

        const mergedMentors = [...liveMentors];
        DEMO_MENTORS.forEach((d) => {
          if (!mergedMentors.some((m) => m.userId === d.userId)) mergedMentors.push(d);
        });
        setMentors(mergedMentors.slice(0, 3));
      } catch {
        // Public demo records remain rendered if Firestore is unreachable
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set('q', keyword.trim());
    if (category) params.set('category', category);
    if (industry) params.set('industry', industry);
    if (location.trim()) params.set('location', location.trim());
    if (arrangement) params.set('arrangement', arrangement);
    navigate(`/opportunities?${params.toString()}`);
  };

  const categoryCards = [
    { name: 'Internship', label: 'Internships', desc: 'Supervised cohort and remote internships with structured tasks.', icon: GraduationCap },
    { name: 'Job', label: 'Full-Time & Part-Time Jobs', desc: 'Graduate and early-career roles at verified employers.', icon: Briefcase },
    { name: 'Apprenticeship', label: 'Apprenticeships', desc: 'Guided on-the-job training tracks bridging study and industry.', icon: Compass },
    { name: 'Mentorship Programme', label: 'Mentorship Programmes', desc: '1:1 and group career guidance from vetted senior practitioners.', icon: Users },
    { name: 'Volunteering', label: 'Volunteering', desc: 'Civic and NGO initiatives creating measurable community impact.', icon: HeartHandshake },
    { name: 'Project-Based Experience', label: 'Project-Based Experience', desc: 'Scoped real-world deliverables evaluated by industry leads.', icon: FolderGit2 },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6FA]">
      <Navbar />

      {/* 1. Hero Section */}
      <section className="bg-white border-b border-[#E5EAF1]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-semibold text-[#2563EB] tracking-tight mb-3">
                Connect. Experience. Advance.
              </p>
              <h1
                className="text-[#172B45] font-bold tracking-tight leading-[1.12] max-w-xl"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                Your next opportunity starts here.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-[#687386] leading-relaxed max-w-xl">
                Discover internships, jobs, mentorship and real-world experiences that help you build skills, gain professional experience and advance your career.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/opportunities"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#2563EB] rounded-md hover:bg-[#1d4ed8] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Explore Opportunities</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#172033] bg-white border border-[#E5EAF1] rounded-md hover:bg-[#F4F6FA] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Join Zee Connect</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[280px] rounded-lg overflow-hidden border border-[#E5EAF1] bg-[#172B45]">
                <img
                  src={ASSETS.heroCollaboration}
                  alt="Emerging professionals and senior mentors collaborating in a modern studio workspace"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 4-column structural value strip below hero */}
          <div className="mt-12 pt-8 border-t border-[#E5EAF1] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-sm font-semibold text-[#172033]">Verified Employers</p>
              <p className="text-xs text-[#687386] mt-1">Organisations complete credential review before publishing roles.</p>
            </div>
            <div>
              <p className="text-sm font-semibold text-[#172033]">Structured Workspaces</p>
              <p className="text-xs text-[#687386] mt-1">Accepted interns track assigned tasks, deadlines, and supervisor reviews.</p>
            </div>
            <div>
              <p className="text-sm font-semibold text-[#172033]">Vetted Mentorship</p>
              <p className="text-xs text-[#687386] mt-1">Independent practitioners lead individual and cohort mentorship tracks.</p>
            </div>
            <div>
              <p className="text-sm font-semibold text-[#172033]">Verifiable Credentials</p>
              <p className="text-xs text-[#687386] mt-1">Completed programmes issue PDF certificates with public verification IDs.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Opportunity Search Bar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 w-full z-10">
        <form
          onSubmit={handleSearchSubmit}
          className="bg-white border border-[#E5EAF1] rounded-lg p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
        >
          <div className="lg:col-span-2">
            <label htmlFor="home-keyword" className="block text-xs font-medium text-[#687386] mb-1">
              Keyword or Skill
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#687386] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="home-keyword"
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Frontend, Design, Accounting..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-[#E5EAF1] rounded-md focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="home-category" className="block text-xs font-medium text-[#687386] mb-1">
              Category
            </label>
            <select
              id="home-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E5EAF1] rounded-md bg-white focus:outline-none focus:border-[#2563EB]"
            >
              <option value="">All Categories</option>
              {OPPORTUNITY_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="home-industry" className="block text-xs font-medium text-[#687386] mb-1">
              Industry
            </label>
            <select
              id="home-industry"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E5EAF1] rounded-md bg-white focus:outline-none focus:border-[#2563EB]"
            >
              <option value="">All Industries</option>
              {INDUSTRIES.map((ind) => (
                <option key={ind} value={ind}>{ind}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="home-arrangement" className="block text-xs font-medium text-[#687386] mb-1">
              Arrangement & Location
            </label>
            <div className="flex gap-2">
              <select
                id="home-arrangement"
                value={arrangement}
                onChange={(e) => setArrangement(e.target.value)}
                className="w-1/2 px-2.5 py-2 text-sm border border-[#E5EAF1] rounded-md bg-white focus:outline-none focus:border-[#2563EB]"
              >
                <option value="">Any Mode</option>
                {WORK_ARRANGEMENTS.map((w) => (
                  <option key={w} value={w}>{w}</option>
                ))}
              </select>
              <input
                type="text"
                aria-label="Location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City / Country"
                className="w-1/2 px-2.5 py-2 text-sm border border-[#E5EAF1] rounded-md focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              className="w-full py-2 px-4 text-sm font-medium text-white bg-[#172B45] rounded-md hover:bg-[#1e3a5f] transition-colors h-[38px]"
            >
              Search
            </button>
          </div>
        </form>
      </section>

      {/* 3. Featured Opportunities */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 w-full">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#172B45] tracking-tight">
              Featured Opportunities
            </h2>
            <p className="text-sm text-[#687386] mt-1">
              Open roles, internships, and project tracks from verified organisations and demonstration showcases.
            </p>
          </div>
          <Link
            to="/opportunities"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:underline whitespace-nowrap shrink-0"
          >
            <span>View all opportunities</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {opportunities.map((opp) => (
            <OpportunityCard key={opp.id} opportunity={opp} />
          ))}
        </div>
      </section>

      {/* 4. Browse by Career Category */}
      <section className="bg-white border-y border-[#E5EAF1] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#172B45] tracking-tight">
              Browse by Career Category
            </h2>
            <p className="text-sm text-[#687386] mt-1">
              Select the pathway that aligns with your current stage of experience.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {categoryCards.map((cat) => {
              const Icon = cat.icon;
              return (
                <Link
                  key={cat.name}
                  to={`/opportunities?category=${encodeURIComponent(cat.name)}`}
                  className="p-6 bg-[#F4F6FA] border border-[#E5EAF1] rounded-lg hover:bg-white hover:border-[#2563EB]/40 transition-colors flex flex-col justify-between gap-4"
                >
                  <div>
                    <Icon className="w-5 h-5 text-[#2563EB] mb-3" />
                    <h3 className="text-base font-semibold text-[#172033]">{cat.label}</h3>
                    <p className="text-sm text-[#687386] mt-1 leading-relaxed">{cat.desc}</p>
                  </div>
                  <span className="text-xs font-semibold text-[#2563EB] inline-flex items-center gap-1">
                    Explore track <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. How Zee Connect Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 w-full">
        <div className="max-w-2xl mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#172B45] tracking-tight">
            How Zee Connect Works
          </h2>
          <p className="text-sm text-[#687386] mt-1">
            An integrated lifecycle connecting discovery, supervised delivery, and verified proof of work.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              step: '01. Discover & Apply',
              text: 'Build a structured talent profile, attach your CV, and apply to opportunities published by verified employers.',
            },
            {
              step: '02. Get Guided & Enrolled',
              text: 'Connect with independent mentors or enter an organisation’s structured internship cohort upon acceptance.',
            },
            {
              step: '03. Deliver Real Work',
              text: 'Complete assigned milestones inside the Internship Workspace and receive documented supervisor feedback.',
            },
            {
              step: '04. Earn Verified Proof',
              text: 'Receive a downloadable PDF certificate backed by a public verification link for future employers.',
            },
          ].map((item) => (
            <div key={item.step} className="bg-white border border-[#E5EAF1] rounded-lg p-6">
              <h3 className="text-base font-semibold text-[#172B45]">{item.step}</h3>
              <p className="text-sm text-[#687386] mt-2 leading-relaxed">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Discover Mentorship */}
      <section className="bg-white border-y border-[#E5EAF1] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-5">
            <div className="h-full min-h-[260px] rounded-lg overflow-hidden border border-[#E5EAF1]">
              <img
                src={ASSETS.mentorStudio}
                alt="Senior practitioner mentoring an emerging professional in a bright studio"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-center">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#172B45] tracking-tight">
              Discover Mentorship
            </h2>
            <p className="text-sm sm:text-base text-[#687386] mt-2 leading-relaxed max-w-2xl">
              Learn directly from verified industry professionals offering structured 1-on-1 and cohort mentorship tracks tailored to technical and career milestones.
            </p>

            <div className="mt-6 space-y-4">
              {mentors.map((mentor) => (
                <div
                  key={mentor.userId}
                  className="p-4 bg-[#F4F6FA] border border-[#E5EAF1] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={mentor.avatarUrl || ASSETS.avatarDavidMorgan}
                      alt={mentor.fullName}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-md object-cover border border-[#E5EAF1] shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#172033]">{mentor.fullName}</span>
                        <VerifiedBadge verified={mentor.verificationStatus === 'approved'} />
                        <DemoIndicator isDemo={mentor.isDemo} />
                      </div>
                      <p className="text-xs text-[#687386] mt-0.5">
                        {mentor.professionalTitle} · {mentor.yearsExperience} yrs experience · {mentor.availability || 'Available'}
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/mentors"
                    className="px-3.5 py-2 text-xs font-medium text-[#172B45] bg-white border border-[#E5EAF1] rounded-md hover:border-[#2563EB] whitespace-nowrap shrink-0"
                  >
                    View Programmes
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. Featured Organisations */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 w-full">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#172B45] tracking-tight">
              Featured Organisations
            </h2>
            <p className="text-sm text-[#687386] mt-1">
              Verified companies, startups, and NGOs building structured talent pipelines.
            </p>
          </div>
          <Link
            to="/organisations"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Explore Directory</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {organisations.map((org) => (
            <div key={org.id} className="bg-white border border-[#E5EAF1] rounded-lg p-6 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#687386]">
                    {org.orgType} · {org.country}
                  </span>
                  <DemoIndicator isDemo={org.isDemo} />
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <h3 className="text-lg font-semibold text-[#172033]">{org.name}</h3>
                  <VerifiedBadge verified={org.verificationStatus === 'approved'} />
                </div>
                <p className="text-xs text-[#2563EB] font-medium mt-0.5">{org.industry}</p>
                <p className="text-sm text-[#687386] mt-3 line-clamp-3 leading-relaxed">
                  {org.description}
                </p>
              </div>
              <Link
                to={`/opportunities?q=${encodeURIComponent(org.name)}`}
                className="text-xs font-semibold text-[#172B45] hover:text-[#2563EB] inline-flex items-center gap-1"
              >
                <span>View open opportunities</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* 8. Why Zee Connect & Organisation Partnership */}
      <section className="bg-white border-t border-[#E5EAF1] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#172B45] tracking-tight">
              Built for credible talent development and verified hiring
            </h2>
            <p className="text-sm sm:text-base text-[#687386] mt-3 leading-relaxed">
              Ordinary job boards stop at an application form. Zee Connect manages the entire journey—from organisation verification and candidate shortlisting to supervised internship delivery and auditable certificate verification.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-[#172033]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#16A36A] mt-0.5 shrink-0" />
                <span>Organisation verification prevents unvetted listings from reaching students and graduates.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#16A36A] mt-0.5 shrink-0" />
                <span>Dedicated internship workspaces track real deliverables, feedback cycles, and completion ratings.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#2563EB] mt-0.5 shrink-0" />
                <span>Public certificate verification lets any recruiter validate issued experience records instantly.</span>
              </li>
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/register"
                className="px-4 py-2.5 text-sm font-medium text-white bg-[#172B45] rounded-md hover:bg-[#1e3a5f] transition-colors whitespace-nowrap shrink-0"
              >
                Partner as an Organisation
              </Link>
              <Link
                to="/verify"
                className="px-4 py-2.5 text-sm font-medium text-[#172033] border border-[#E5EAF1] rounded-md hover:bg-[#F4F6FA] transition-colors whitespace-nowrap shrink-0"
              >
                Verify a Certificate
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[260px] rounded-lg overflow-hidden border border-[#E5EAF1]">
              <img
                src={ASSETS.orgWorkspace}
                alt="Verified organisation product and engineering team collaborating"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 9. Final CTA */}
      <section className="bg-[#172B45] text-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              Find opportunities. Gain experience. Build credibility.
            </h2>
            <p className="text-sm text-white/80 mt-1.5">
              Create your Talent, Organisation, or Mentor account on Zee Connect today.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/register"
              className="px-5 py-2.5 text-sm font-medium bg-[#2563EB] text-white rounded-md hover:bg-[#1d4ed8] transition-colors whitespace-nowrap"
            >
              Get Started Free
            </Link>
            <Link
              to="/opportunities"
              className="px-5 py-2.5 text-sm font-medium bg-white/10 text-white border border-white/20 rounded-md hover:bg-white/20 transition-colors whitespace-nowrap"
            >
              Browse Marketplace
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
