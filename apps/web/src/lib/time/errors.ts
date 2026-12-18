import messages from '../../i18n/id.json';
export type ErrorCode = keyof typeof messages.errors;
export class DomainError extends Error {
  constructor(public code: ErrorCode, details?: string, public status = 422) {
    super(messages.errors[code].replace('{boundary}', details ?? '').replace('{nama bulan}', details ?? ''));
  }
}
