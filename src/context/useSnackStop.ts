import { useContext } from 'react';
import { SnackStopContext } from './snackStopContextDef';

export function useSnackStop() {
  const ctx = useContext(SnackStopContext);
  if (!ctx) {
    throw new Error('useSnackStop must be used inside a SnackStopProvider');
  }
  return ctx;
}
