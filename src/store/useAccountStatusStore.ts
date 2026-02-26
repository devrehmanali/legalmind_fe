import { create } from 'zustand';

type AccountState = 'active' | 'blocked' | 'pending_approval' | 'unknown';

interface AccountStatusState {
  status: AccountState;
  reason?: string;
  adminEmail?: string;
  setBlocked: (reason?: string, adminEmail?: string) => void;
  setPending: (reason?: string, adminEmail?: string) => void;
  clear: () => void;
}

export const useAccountStatusStore = create<AccountStatusState>((set) => ({
  status: 'unknown',
  reason: undefined,
  adminEmail: undefined,
  setBlocked: (reason, adminEmail) => set({ status: 'blocked', reason, adminEmail }),
  setPending: (reason, adminEmail) => set({ status: 'pending_approval', reason, adminEmail }),
  clear: () => set({ status: 'active', reason: undefined, adminEmail: undefined }),
}));

export default useAccountStatusStore;
