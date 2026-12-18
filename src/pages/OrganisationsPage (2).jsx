import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Search, ExternalLink, Star } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import {
  Card,
  Button,
  Modal,
  Textarea,
  Select,
  VerifiedBadge,
  DemoIndicator,
  EmptyState,
  LoadingRows,
} from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';
import { getApprovedOrganisations, getTargetReviews, submitReview } from '../firebase/services';
import { DEMO_ORGANISATIONS } from '../data/demoData';

export default function OrganisationsPage() {
  const { firebaseUser, userDoc } = useAuth();
  const [organisations, setOrganisations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [reviewOrg, setReviewOrg] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewMsg, setReviewMsg] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const live = await getApprovedOrganisations();
        if (!active) return;
        const merged = [...live];
        DEMO_ORGANISATIONS.forEach((d) => {
          if (!merged.some((m) => m.id === d.id)) merged.push(d);
        });
        setOrganisations(merged);
      } catch {
        if (active) setOrganisations(DEMO_ORGANISATIONS);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filtered = organisations.filter((o) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${o.name} ${o.orgType} ${o.industry} ${o.country}`.toLowerCase().includes(q);
  });

  const openReviews = async (org) => {
    setReviewOrg(org);
    setReviewMsg('');
    try {
      const list = await getTargetReviews('organisation', org.id);
      setReviews(list);
    } catch {
      setReviews([]);
    }
  };

  const handleAddReview = async (e) => {
    e.preventDefault();
    if (!firebaseUser || !reviewOrg) return;
    if (comment.trim().length < 5) return;
    await submitReview({
      targetType: 'organisation',
      targetId: reviewOrg.id,
      authorId: firebaseUser.uid,
      authorName: userDoc?.displayName || firebaseUser.displayName || 'Participant',
      rating,
      comment,
    });
    setComment('');
    setReviewMsg('Review submitted.');
    const updated = await getTargetReviews('organisation', reviewOrg.id);
    setReviews(updated);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6FA]">
      <Navbar />

      <div className="bg-white border-b border-[#E5EAF1]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <h1 className="text-3xl font-bold text-[#172B45] tracking-tight">Verified Organisations</h1>
            <p className="text-sm text-[#687386] mt-1.5 max-w-2xl">
              Companies, startups, NGOs, and institutions vetted by Zee Connect administrators before publishing roles and internship cohorts.
            </p>
          </div>
          <div className="w-full md:w-80 relative">
            <Search className="w-4 h-4 text-[#687386] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search organisations or industry..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-[#E5EAF1] rounded-md bg-white"
            />
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {loading ? (
          <LoadingRows count={3} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No matching organisations"
            description="Adjust your search query or explore all opportunities."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((org) => (
              <Card key={org.id} className="flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between text-xs text-[#687386]">
                    <span>{org.orgType} · {org.country}</span>
                    <DemoIndicator isDemo={org.isDemo} />
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <h2 className="text-lg font-semibold text-[#172033]">{org.name}</h2>
                    <VerifiedBadge verified={org.verificationStatus === 'approved'} />
                  </div>
                  <p className="text-xs font-medium text-[#2563EB] mt-0.5">{org.industry}</p>
                  <p className="text-sm text-[#687386] mt-3 leading-relaxed">{org.description}</p>
                </div>

                <div className="pt-4 border-t border-[#E5EAF1] flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => openReviews(org)}
                    className="text-xs font-medium text-[#687386] hover:text-[#172033] inline-flex items-center gap-1"
                  >
                    <Star className="w-3.5 h-3.5 text-amber-500" />
                    Reviews
                  </button>
                  <Link
                    to={`/opportunities?q=${encodeURIComponent(org.name)}`}
                    className="text-xs font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1"
                  >
                    Open Opportunities <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>

      <Modal
        open={Boolean(reviewOrg)}
        onClose={() => setReviewOrg(null)}
        title={`Participant Reviews: ${reviewOrg?.name || ''}`}
      >
        <div className="space-y-5">
          {reviews.length === 0 ? (
            <p className="text-sm text-[#687386]">No reviews recorded yet for this organisation.</p>
          ) : (
            <div className="space-y-3">
              {reviews.map((r) => (
                <div key={r.id} className="p-3.5 bg-[#F4F6FA] rounded-md border border-[#E5EAF1]">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#172033]">{r.authorName}</span>
                    <span className="font-medium text-amber-600 tabular-nums">{r.rating} / 5</span>
                  </div>
                  <p className="text-sm text-[#172033] mt-1.5">{r.comment}</p>
                </div>
              ))}
            </div>
          )}

          {firebaseUser && firebaseUser.emailVerified && (
            <form onSubmit={handleAddReview} className="pt-4 border-t border-[#E5EAF1] space-y-3">
              <h4 className="text-sm font-semibold text-[#172033]">Leave a Review</h4>
              {reviewMsg && <p className="text-xs text-[#16A36A]">{reviewMsg}</p>}
              <Select label="Rating" value={rating} onChange={(e) => setRating(Number(e.target.value))}>
                <option value={5}>5 — Excellent</option>
                <option value={4}>4 — Good</option>
                <option value={3}>3 — Fair</option>
                <option value={2}>2 — Needs Improvement</option>
                <option value={1}>1 — Poor</option>
              </Select>
              <Textarea
                label="Experience Summary"
                required
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share constructive feedback on your internship or application experience..."
              />
              <Button type="submit" size="sm">Submit Review</Button>
            </form>
          )}
        </div>
      </Modal>

      <Footer />
    </div>
  );
}
