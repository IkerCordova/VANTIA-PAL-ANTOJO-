'use client';

import { create } from 'zustand';
import type { LogInput } from './domain';
import type { CrmEvent, Outcome, Task } from './types';

export type DialogState =
  | { kind: 'prospect'; id?: string; name?: string }
  | { kind: 'log'; type: LogInput['type']; prospectId?: string; outcome?: Outcome; eventId?: string; question?: boolean }
  | { kind: 'event'; id?: string; preset?: Partial<CrmEvent>; stageTo?: boolean }
  | { kind: 'task'; id?: string; preset?: Partial<Task> }
  | { kind: 'delete-prospect'; id: string }
  | { kind: 'won'; id: string }
  | { kind: 'import' }
  | { kind: 'shortcuts' };

interface Ui { dialog: DialogState | null; search: boolean }
export const useUi = create<Ui>(() => ({ dialog: null, search: false }));
export const openDialog = (dialog: DialogState) => useUi.setState({ dialog, search: false });
export const closeDialog = () => useUi.setState({ dialog: null });
export const setSearch = (search: boolean) => useUi.setState({ search });
