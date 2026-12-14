import { Clock, Coins, Calendar } from 'lucide-react';
import { Member, Offer } from '../engine/types';
import { getOfferAverageRating, getOfferOpenSlotsCount, isOfferFullyBooked } from '../engine/skillswapEngine';
import { LevelBadge, RatingDisplay, StatusBadge } from './ui';

export function OfferCard({
  offer,
  mentor,
  currentMemberId,
  onSelectOffer,
}: {
  offer: Offer;
  mentor: Member | undefined;
  currentMemberId: string;
  onSelectOffer: (offer: Offer) => void;
}) {
  const now = Date.now();
  const isOwnOffer = offer.mentorId === currentMemberId;
  const openSlots = getOfferOpenSlotsCount(offer, now);
  const fullyBooked = isOfferFullyBooked(offer, now);
  const { average, count } = getOfferAverageRating(offer);

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs hover:shadow-md transition-shadow">
      <div>
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {offer.category}
            </span>
            <LevelBadge level={offer.level} />
          </div>
          {isOwnOffer ? (
            <StatusBadge status="Your Offer" />
          ) : fullyBooked ? (
            <StatusBadge status="Fully Booked" />
          ) : null}
        </div>

        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">{offer.title}</h3>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 line-clamp-2">{offer.description}</p>

        <div className="mt-4 flex items-center gap-2.5">
          <div
            className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
            style={{ backgroundColor: mentor?.avatarColor || '#4f46e5' }}
          >
            {(mentor?.name || 'M').slice(0, 1)}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
              {mentor?.name || 'Unknown Mentor'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{mentor?.major || 'Peer Mentor'}</p>
          </div>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            {offer.durationMin} min
          </span>
          <span className="inline-flex items-center gap-1 font-bold text-amber-700 dark:text-amber-400">
            <Coins className="w-3.5 h-3.5" />
            {offer.cost} {offer.cost === 1 ? 'credit' : 'credits'}
          </span>
          <RatingDisplay average={average} count={count} />
        </div>

        <div className="flex items-center justify-between gap-3">
          <span
            className={`inline-flex items-center gap-1 text-xs font-medium ${
              fullyBooked ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            {fullyBooked ? '0 open slots' : `${openSlots} open ${openSlots === 1 ? 'slot' : 'slots'}`}
          </span>

          {isOwnOffer ? (
            <button
              type="button"
              disabled
              title="You cannot book your own offer"
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 cursor-not-allowed"
            >
              Your Offer
            </button>
          ) : fullyBooked ? (
            <button
              type="button"
              disabled
              title="All slots for this offer are booked"
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400 cursor-not-allowed"
            >
              Fully Booked
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSelectOffer(offer)}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-xs"
            >
              Book / View Slots
            </button>
          )}
        </div>
        {isOwnOffer && (
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            You cannot book your own offer. Manage it in Mentor Desk.
          </p>
        )}
      </div>
    </article>
  );
}
