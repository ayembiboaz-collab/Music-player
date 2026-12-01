import { createId } from '../../utils/cn';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: 'success' | 'error' | 'info';
}

export function buildToast(
  title: string,
  description?: string,
  variant: ToastMessage['variant'] = 'success',
): ToastMessage {
  return {
    id: createId('toast'),
    title,
    description,
    variant,
  };
}
