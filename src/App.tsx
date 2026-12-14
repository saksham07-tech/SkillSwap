import { useEffect, useState } from 'react';
import {
  bookSession,
  cancelSession,
  completeSession,
  createOffer,
  rateSession,
} from './engine/skillswapEngine';
import { loadAppState, resetAppState, saveAppState } from './engine/storage';
import { AppState, Booking, CreateOfferInput, Offer } from './engine/types';
import { BookingModal } from './components/BookingModal';
import { GlobalShell, PageId } from './components/GlobalShell';
import { ToastMessage, ToastRegion } from './components/ui';
import { HomePage } from './pages/HomePage';
import { MarketplacePage } from './pages/MarketplacePage';
import { MentorDeskPage } from './pages/MentorDeskPage';
import { MySessionsPage } from './pages/MySessionsPage';
import { WalletPage } from './pages/WalletPage';

export function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activePage, setActivePage] = useState<PageId>('home');
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Persist every state change to localStorage
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Apply dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [state.darkMode]);

  const pushToast = (type: ToastMessage['type'], text: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5500);
  };

  const dismissToast = (id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const handleSelectMember = (memberId: string) => {
    const member = state.members.find((m) => m.id === memberId);
    setState((prev) => ({ ...prev, selectedMemberId: memberId }));
    if (member) {
      pushToast('info', `Switched active member to ${member.name}.`);
    }
  };

  const handleToggleDarkMode = () => {
    setState((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  };

  const handleUpdateRollNumber = (rollNumber: string) => {
    setState((prev) => ({ ...prev, rollNumber }));
    pushToast('success', `Roll number updated to ${rollNumber}.`);
  };

  const handleResetDemo = () => {
    const fresh = resetAppState();
    setState(fresh);
    setSelectedOfferId(null);
    pushToast('success', 'Demo data restored to initial starting state.');
  };

  const handleConfirmBooking = (
    offerId: string,
    slotId: string
  ): { ok: boolean; error?: string; booking?: Booking } => {
    const res = bookSession(state, {
      learnerId: state.selectedMemberId,
      offerId,
      slotId,
    });
    if (!res.ok) {
      pushToast('error', res.error);
      return { ok: false, error: res.error };
    }
    setState(res.state);
    pushToast('success', res.message);
    return { ok: true, booking: res.data?.booking };
  };

  const handleCancelBooking = (bookingId: string) => {
    const res = cancelSession(state, {
      memberId: state.selectedMemberId,
      bookingId,
    });
    if (!res.ok) {
      pushToast('error', res.error);
      return;
    }
    setState(res.state);
    pushToast('success', res.message);
  };

  const handleRateBooking = (bookingId: string, rating: number) => {
    const res = rateSession(state, {
      learnerId: state.selectedMemberId,
      bookingId,
      rating,
    });
    if (!res.ok) {
      pushToast('error', res.error);
      return;
    }
    setState(res.state);
    pushToast('success', res.message);
  };

  const handleCreateOffer = (input: CreateOfferInput) => {
    const res = createOffer(state, input);
    if (!res.ok) {
      pushToast('error', res.error);
      return { ok: false, fieldErrors: res.fieldErrors, error: res.error };
    }
    setState(res.state);
    pushToast('success', res.message);
    return { ok: true };
  };

  const handleCompleteBooking = (bookingId: string) => {
    const res = completeSession(state, {
      mentorId: state.selectedMemberId,
      bookingId,
    });
    if (!res.ok) {
      pushToast('error', res.error);
      return;
    }
    setState(res.state);
    pushToast('success', res.message);
  };

  const selectedOffer: Offer | null =
    selectedOfferId ? state.offers.find((o) => o.id === selectedOfferId) ?? null : null;

  return (
    <>
      <GlobalShell
        state={state}
        activePage={activePage}
        onNavigate={setActivePage}
        onSelectMember={handleSelectMember}
        onToggleDarkMode={handleToggleDarkMode}
        onResetDemo={handleResetDemo}
      >
        {activePage === 'home' && (
          <HomePage
            state={state}
            onSelectMember={handleSelectMember}
            onUpdateRollNumber={handleUpdateRollNumber}
            onNavigate={setActivePage}
          />
        )}

        {activePage === 'marketplace' && (
          <MarketplacePage state={state} onSelectOffer={(offer) => setSelectedOfferId(offer.id)} />
        )}

        {activePage === 'wallet' && <WalletPage state={state} onNavigate={setActivePage} />}

        {activePage === 'sessions' && (
          <MySessionsPage
            state={state}
            onCancelBooking={handleCancelBooking}
            onRateBooking={handleRateBooking}
            onNavigate={setActivePage}
          />
        )}

        {activePage === 'mentor' && (
          <MentorDeskPage
            state={state}
            onCreateOffer={handleCreateOffer}
            onCompleteBooking={handleCompleteBooking}
          />
        )}
      </GlobalShell>

      <BookingModal
        offer={selectedOffer}
        state={state}
        onClose={() => setSelectedOfferId(null)}
        onConfirmBooking={handleConfirmBooking}
        onGoToSessions={() => {
          setSelectedOfferId(null);
          setActivePage('sessions');
        }}
      />

      <ToastRegion toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default App;
