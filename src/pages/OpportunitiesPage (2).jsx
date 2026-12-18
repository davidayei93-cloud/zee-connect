import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, Briefcase } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import OpportunityCard from '../components/OpportunityCard';
import { EmptyState, LoadingRows } from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';
import {
  getPublishedOpportunities,
  getSavedOpportunities,
  toggleSaveOpportunity,
} from '../firebase/services';
import { DEMO_OPPORTUNITIES } from '../data/demoData';
import {
  OPPORTUNITY_CATEGORIES,
  INDUSTRIES,
  EXPERIENCE_LEVELS,
  WORK_ARRANGEMENTS,
} from '../firebase/blueprintConstraints';

export default function OpportunitiesPage() {
  const { firebaseUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [keyword, setKeyword] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [industry, setIndustry] = useState(searchParams.get('industry') || '');
  const [country, setCountry] = useState(searchParams.get('location') || '');
  const [arrangement, setArrangement] = useState(searchParams.get('arrangement') || '');
  const [paidFilter, setPaidFilter] = useState('');
  const [level, setLevel] = useState('');
  const [durationFilter, setDurationFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [pageSize, setPageSize] = useState(9);

  const [loading, setLoading] = useState(true);
  const [allOpps, setAllOpps] = useState([]);
  const [savedIds, setSavedIds] = useState(new Set());
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const live = await getPublishedOpportunities();
        if (!active) return;
        const merged = [...live];
        DEMO_OPPORTUNITIES.forEach((d) => {
          if (!merged.some((m) => m.id === d.id)) merged.push(d);
        });
        setAllOpps(merged);

        if (firebaseUser) {
          const saved = await getSavedOpportunities(firebaseUser.uid);
          if (active) setSavedIds(new Set(saved.map((s) => s.opportunityId)));
        }
      } catch {
        if (active) setAllOpps(DEMO_OPPORTUNITIES);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [firebaseUser]);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const loc = country.trim().toLowerCase();
    const dur = durationFilter.trim().toLowerCase();
    const now = Date.now();

    return allOpps.filter((opp) => {
      if (q) {
        const hay = `${opp.title} ${opp.organisationName} ${opp.shortDescription} ${(opp.requiredSkills || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (category && opp.category !== category) return false;
      if (industry && opp.industry !== industry) return false;
      if (arrangement && opp.workArrangement !== arrangement) return false;
      if (level && opp.experienceLevel !== level) return false;
      if (paidFilter === 'paid' && !opp.isPaid) return false;
      if (paidFilter === 'unpaid' && opp.isPaid) return false;
      if (loc && !`${opp.country} ${opp.location}`.toLowerCase().includes(loc)) return false;
      if (dur && !(opp.duration || '').toLowerCase().includes(dur)) return false;
      if (dateFilter) {
        const createdMs = opp.createdAt?.toMillis
          ? opp.createdAt.toMillis()
          : new Date(opp.createdAtIso || 0).getTime();
        const days = dateFilter === '7d' ? 7 : 30;
        if (now - createdMs > days * 86400000) return false;
      }
      return true;
    });
  }, [allOpps, keyword, category, industry, country, arrangement, paidFilter, level, durationFilter, dateFilter]);

  const handleToggleSave = async (opp) => {
    if (!firebaseUser) {
      setFeedback('Sign in to bookmark opportunities to your dashboard.');
      return;
    }
    const isCurrentlySaved = savedIds.has(opp.id);
    const nowSaved = await toggleSaveOpportunity(firebaseUser.uid, opp, isCurrentlySaved);
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (nowSaved) next.add(opp.id);
      else next.delete(opp.id);
      return next;
    });
  };

  const clearFilters = () => {
    setKeyword('');
    setCategory('');
    setIndustry('');
    setCountry('');
    setArrangement('');
    setPaidFilter('');
    setLevel('');
    setDurationFilter('');
    setDateFilter('');
    setSearchParams({});
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6FA]">
      <Navbar />

      <div className="bg-white border-b border-[#E5EAF1]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <h1 className="text-3xl font-bold text-[#172B45] tracking-tight">
            Explore Opportunities
          </h1>
          <p className="text-sm text-[#687386] mt-1.5 max-w-2xl">
            Browse verified internships, graduate jobs, apprenticeships, mentorship cohorts, volunteering, and project-based experiences.
          </p>
        </div>
      </div>

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {feedback && (
          <div className="mb-6 p-3.5 bg-white border border-[#2563EB]/30 rounded-md text-sm text-[#172033] flex items-center justify-between">
            <span>{feedback}</span>
            <button type="button" onClick={() => setFeedback('')} className="text-xs font-medium text-[#2563EB]">
              Dismiss
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Filters Sidebar */}
          <aside className="lg:col-span-3 bg-white border border-[#E5EAF1] rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#172033]">
                <SlidersHorizontal className="w-4 h-4 text-[#2563EB]" />
                Filters
              </span>
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-medium text-[#2563EB] hover:underline"
              >
                Reset
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#687386] mb-1">Search</label>
              <div className="relative">
                <Search className="w-4 h-4 text-[#687386] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Title, skill, org..."
                  className="w-full pl-9 pr-3 py-2 text-sm border border-[#E5EAF1] rounded-md"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#687386] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E5EAF1] rounded-md bg-white"
              >
                <option value="">All Categories</option>
                {OPPORTUNITY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#687386] mb-1">Industry</label>
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E5EAF1] rounded-md bg-white"
              >
                <option value="">All Industries</option>
                {INDUSTRIES.map((ind) => (
                  <option key={ind} value={ind}>{ind}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#687386] mb-1">Country / Location</label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="e.g. United Kingdom, Remote"
                className="w-full px-3 py-2 text-sm border border-[#E5EAF1] rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#687386] mb-1">Remote Availability</label>
              <select
                value={arrangement}
                onChange={(e) => setArrangement(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E5EAF1] rounded-md bg-white"
              >
                <option value="">Any</option>
                {WORK_ARRANGEMENTS.map((w) => (
                  <option key={w} value={w}>{w}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#687386] mb-1">Compensation</label>
              <select
                value={paidFilter}
                onChange={(e) => setPaidFilter(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E5EAF1] rounded-md bg-white"
              >
                <option value="">Paid & Unpaid</option>
                <option value="paid">Paid / Stipend</option>
                <option value="unpaid">Unpaid / Volunteer</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#687386] mb-1">Experience Level</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E5EAF1] rounded-md bg-white"
              >
                <option value="">All Levels</option>
                {EXPERIENCE_LEVELS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#687386] mb-1">Duration</label>
              <input
                type="text"
                value={durationFilter}
                onChange={(e) => setDurationFilter(e.target.value)}
                placeholder="e.g. 12 weeks, Full-Time"
                className="w-full px-3 py-2 text-sm border border-[#E5EAF1] rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#687386] mb-1">Publication Date</label>
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E5EAF1] rounded-md bg-white"
              >
                <option value="">Any time</option>
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
              </select>
            </div>
          </aside>

          {/* Listings Grid */}
          <div className="lg:col-span-9 space-y-5">
            <div className="flex items-center justify-between text-sm text-[#687386]">
              <span className="tabular-nums">
                Showing <strong className="text-[#172033]">{Math.min(pageSize, filtered.length)}</strong> of{' '}
                <strong className="text-[#172033]">{filtered.length}</strong> opportunities
              </span>
            </div>

            {loading ? (
              <LoadingRows count={4} />
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="No matching opportunities"
                description="Try adjusting your filters or clearing your search keywords to see more listings."
                action={
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="px-4 py-2 text-sm font-medium text-white bg-[#2563EB] rounded-md"
                  >
                    Clear All Filters
                  </button>
                }
              />
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {filtered.slice(0, pageSize).map((opp) => (
                    <OpportunityCard
                      key={opp.id}
                      opportunity={opp}
                      saved={savedIds.has(opp.id)}
                      onToggleSave={handleToggleSave}
                    />
                  ))}
                </div>

                {filtered.length > pageSize && (
                  <div className="pt-4 text-center">
                    <button
                      type="button"
                      onClick={() => setPageSize((s) => s + 6)}
                      className="px-5 py-2.5 text-sm font-medium text-[#172033] bg-white border border-[#E5EAF1] rounded-md hover:bg-[#F4F6FA]"
                    >
                      Load More Opportunities
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
