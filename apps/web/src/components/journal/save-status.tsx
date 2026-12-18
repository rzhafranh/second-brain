'use client';
import { useState } from 'react';
import { Toast } from '../ui/controls';
export function SaveStatus({ status, label }: { status: string; label: string }) {
  const [message, setMessage] = useState('');
  const [previous, setPrevious] = useState(status);
  if (previous !== status) { setPrevious(status); setMessage(status === 'saved' ? label : ''); }
  return <>{status !== 'saved' && status !== 'idle' && <span role="status">{label}</span>}<Toast message={status === 'saved' ? message : ''} onClose={() => setMessage('')} /></>;
}
