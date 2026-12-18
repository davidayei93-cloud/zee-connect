import { Link } from 'react-router-dom';
import { Bookmark, ArrowRight } from 'lucide-react';
import { VerifiedBadge, DemoIndicator } from './ui/Primitives';

export default function OpportunityCard({ opportunity, saved, onToggleSave }) {
  return (
    <article className="bg-white border border-[#E5EAF1] rounded-lg p-6 flex flex-col justify-between gap-4 hover:border-[#2563EB]/40 transition-colors">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#687386]">
              <span className="font-medium text-[#2563EB]">{opportunity.category}</span>
              <span aria-hidden="true">·</span>
              <span>{opportunity.workArrangement}</span>
              <span aria-hidden="true">·</span>
              <span>{opportunity.experienceLevel}</span>
              {opportunity.isDemo && (
                <>
                  <span aria-hidden="true">·</span>
                  <DemoIndicator isDemo={opportunity.isDemo} />
                </>
              )}
            </div>
            <Link
              to={`/opportunities/${opportunity.id}`}
              className="block mt-1.5 text-lg font-semibold text-[#172033] hover:text-[#2563EB] transition-colors"
            >
              {opportunity.title}
            </Link>
          </div>

          {onToggleSave && (
            <button
              type="button"
              onClick={() => onToggleSave(opportunity)}
              aria-label={saved ? 'Remove saved opportunity' : 'Save opportunity'}
              className={`p-2 rounded-md border transition-colors shrink-0 ${
                saved
                  ? 'bg-[#2563EB]/10 border-[#2563EB]/30 text-[#2563EB]'
                  : 'bg-white border-[#E5EAF1] text-[#687386] hover:text-[#172033]'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[#172033] font-medium">
          <span>{opportunity.organisationName}</span>
          <VerifiedBadge verified={Boolean(opportunity.organisationVerified)} />
        </div>

        <p className="mt-3 text-sm text-[#687386] leading-relaxed line-clamp-2">
          {opportunity.shortDescription}
        </p>
      </div>

      <div className="pt-4 border-t border-[#E5EAF1] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#687386] tabular-nums">
          <span>{opportunity.location}</span>
          <span aria-hidden="true">·</span>
          <span>{opportunity.compensation}</span>
          <span aria-hidden="true">·</span>
          <span>Deadline {opportunity.deadline}</span>
        </div>

        <Link
          to={`/opportunities/${opportunity.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:text-[#1d4ed8] whitespace-nowrap shrink-0"
        >
          <span>View Details</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </article>
  );
}
