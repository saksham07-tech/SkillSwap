import { useMemo, useState } from 'react';
import { ArrowUpDown, Filter, Search, Sparkles, X } from 'lucide-react';
import { AppState, CATEGORIES, LEVELS, Offer } from '../engine/types';
import { getOfferAverageRating, isOfferFullyBooked } from '../engine/skillswapEngine';
import { OfferCard } from '../components/OfferCard';
import { EmptyState } from '../components/ui';

type SortOption = 'default' | 'cost-asc' | 'cost-desc' | 'rating-desc' | 'rating-asc';

export function MarketplacePage({
  state,
  onSelectOffer,
}: {
  state: AppState;
  onSelectOffer: (offer: Offer) => void;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [levelFilter, setLevelFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('default');

  const now = Date.now();

  const memberMap = useMemo(() => {
    const map = new Map(state.members.map((m) => [m.id, m]));
    return map;
  }, [state.members]);

  // FR-O1 Recommendations: based on categories the active member has booked before
  const recommendedOffers = useMemo(() => {
    const bookedOfferIds = new Set(
      state.bookings.filter((b) => b.learnerId === state.selectedMemberId).map((b) => b.offerId)
    );
    const preferredCategories = new Set(
      state.offers.filter((o) => bookedOfferIds.has(o.id)).map((o) => o.category)
    );
    if (preferredCategories.size === 0) return [];
    return state.offers
      .filter(
        (o) =>
          o.mentorId !== state.selectedMemberId &&
          !isOfferFullyBooked(o, now) &&
          preferredCategories.has(o.category) &&
          !bookedOfferIds.has(o.id)
      )
      .slice(0, 3);
  }, [state.bookings, state.offers, state.selectedMemberId, now]);

  const filteredOffers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = state.offers.filter((offer) => {
      const mentorName = (memberMap.get(offer.mentorId)?.name || '').toLowerCase();
      const matchesSearch =
        !q || offer.title.toLowerCase().includes(q) || mentorName.includes(q);
      const matchesCategory = categoryFilter === 'ALL' || offer.category === categoryFilter;
      const matchesLevel = levelFilter === 'ALL' || offer.level === levelFilter;
      return matchesSearch && matchesCategory && matchesLevel;
    });

    if (sortBy === 'default') return list;

    return [...list].sort((a, b) => {
      if (sortBy === 'cost-asc') return a.cost - b.cost;
      if (sortBy === 'cost-desc') return b.cost - a.cost;
      const avgA = getOfferAverageRating(a).average;
      const avgB = getOfferAverageRating(b).average;
      if (sortBy === 'rating-desc') {
        if (avgA === null && avgB === null) return 0;
        if (avgA === null) return 1;
        if (avgB === null) return -1;
        return avgB - avgA;
      }
      if (sortBy === 'rating-asc') {
        if (avgA === null && avgB === null) return 0;
        if (avgA === null) return 1;
        if (avgB === null) return -1;
        return avgA - avgB;
      }
      return 0;
    });
  }, [state.offers, memberMap, searchQuery, categoryFilter, levelFilter, sortBy]);

  const hasActiveFilters =
    searchQuery.trim() !== '' || categoryFilter !== 'ALL' || levelFilter !== 'ALL' || sortBy !== 'default';

  const clearFilters = () => {
    setSearchQuery('');
    setCategoryFilter('ALL');
    setLevelFilter('ALL');
    setSortBy('default');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Skill Marketplace
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Explore peer-taught sessions over the next 7 days and book an open time slot with time credits.
          </p>
        </div>
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Showing {filteredOffers.length} of {state.offers.length} offers
        </span>
      </div>

      {/* Optional Enhancement FR-O1: Personalized Recommendations */}
      {recommendedOffers.length > 0 && !hasActiveFilters && (
        <section
          aria-label="Recommended for you"
          className="rounded-2xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/30 p-4 sm:p-5"
        >
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-sm font-bold text-indigo-950 dark:text-indigo-200">
              Recommended based on your past bookings
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {recommendedOffers.map((offer) => {
              const mentor = memberMap.get(offer.mentorId);
              return (
                <button
                  key={offer.id}
                  type="button"
                  onClick={() => onSelectOffer(offer)}
                  className="text-left rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 p-3.5 hover:border-indigo-400 dark:hover:border-indigo-600 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-indigo-600 dark:text-indigo-400 font-semibold">
                    <span>{offer.category}</span>
                    <span>{offer.cost} cr</span>
                  </div>
                  <p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                    {offer.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    with {mentor?.name} · {offer.durationMin}m
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Search, Filter & Sort Controls */}
      <section
        aria-label="Search and filter offers"
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          {/* Search */}
          <div className="lg:col-span-5">
            <label htmlFor="marketplace-search" className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Search Title or Mentor
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="marketplace-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="e.g. Python, Figma, Maya..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm pl-9 pr-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Category Filter */}
          <div className="lg:col-span-3">
            <label htmlFor="marketplace-category" className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Category
            </label>
            <select
              id="marketplace-category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Level Filter */}
          <div className="lg:col-span-2">
            <label htmlFor="marketplace-level" className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Level
            </label>
            <select
              id="marketplace-level"
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">All Levels</option>
              {LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          {/* Sort */}
          <div className="lg:col-span-2">
            <label htmlFor="marketplace-sort" className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Sort By
            </label>
            <div className="relative">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="marketplace-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm pl-8 pr-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="default">Featured</option>
                <option value="cost-asc">Credits: Low to High</option>
                <option value="cost-desc">Credits: High to Low</option>
                <option value="rating-desc">Rating: High to Low</option>
                <option value="rating-asc">Rating: Low to High</option>
              </select>
            </div>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5" />
              Filters active
            </span>
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              <X className="w-3.5 h-3.5" />
              Clear filters
            </button>
          </div>
        )}
      </section>

      {/* Offer Grid or Empty State */}
      {filteredOffers.length === 0 ? (
        <EmptyState
          icon={<Search className="w-6 h-6" />}
          title="No offers match your filters"
          description="Try broadening your search keyword or clearing the category and level filters."
          actionLabel="Clear Filters"
          onAction={clearFilters}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredOffers.map((offer) => (
            <OfferCard
              key={offer.id}
              offer={offer}
              mentor={memberMap.get(offer.mentorId)}
              currentMemberId={state.selectedMemberId}
              onSelectOffer={onSelectOffer}
            />
          ))}
        </div>
      )}
    </div>
  );
}
