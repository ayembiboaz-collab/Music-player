import { useContext } from 'react';
import {
  WorkspaceContext,
  type WorkspaceContextValue,
} from '../app/workspaceContextObject';

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used inside a WorkspaceProvider');
  }
  return ctx;
}
