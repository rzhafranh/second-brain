import { marked } from 'marked';
import { DomainError } from '../time/errors';
export function validateJournalMarkdown(value: string, imageAllowed: (id: string) => boolean = () => false) {
  marked.walkTokens(marked.lexer(value), token => {
    if (token.type === 'html') throw new DomainError('INVALID_INPUT');
    if (token.type === 'image') {
      const match = /^\/api\/journal-attachments\?id=([0-9A-HJKMNP-TV-Z]{26})$/.exec(token.href);
      if (!match || !imageAllowed(match[1])) throw new DomainError('INVALID_INPUT');
    }
    if (token.type === 'link') {
      try { const url = new URL(token.href); if (!['https:', 'http:', 'mailto:'].includes(url.protocol)) throw new Error('scheme'); } catch { throw new DomainError('INVALID_INPUT'); }
    }
  });
}
