'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from './button';
import { ConfirmDelete } from './controls';
export function DeleteButton({ name, trash = false, onDelete }: { name: string; trash?: boolean; onDelete: () => void | Promise<void> }) {
  const t = useTranslations('tasks'); const [open, setOpen] = useState(false);
  return <><Button type="button" variant="destructive" onClick={() => setOpen(true)}>{t('delete')}</Button>{open && <ConfirmDelete name={name} trash={trash} onClose={() => setOpen(false)} onConfirm={() => { void onDelete(); }} />}</>;
}
