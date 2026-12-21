import { createContext, useContext } from 'react';

interface DeleteAccountActions {
  requestDeletion: () => void;
  isDeleting: boolean;
}

export const DeleteAccountContext = createContext<DeleteAccountActions | null>(null);

export function useDeleteAccount(): DeleteAccountActions {
  const actions = useContext(DeleteAccountContext);
  if (actions === null) {
    throw new Error('useDeleteAccount precisa estar dentro de AccountDeletionProvider.');
  }
  return actions;
}
