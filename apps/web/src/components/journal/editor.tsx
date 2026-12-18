'use client';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import { Markdown } from '@tiptap/markdown';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { Button } from '../ui/button';
export function MarkdownEditor({ value, onChange, upload }: { value: string; onChange: (value: string) => void; upload?: (file: File) => Promise<string | null> }) {
  const t = useTranslations('journalUI');
  const editor = useEditor({ extensions: [StarterKit.configure({ link: { openOnClick: false } }), Image.configure({ allowBase64: false }), Markdown], content: value, contentType: 'markdown', immediatelyRender: false, editorProps: { attributes: { class: 'ui-rich-editor', role: 'textbox', 'aria-label': t('body'), 'aria-multiline': 'true' } }, onUpdate: ({ editor }) => onChange(editor.getMarkdown()) });
  useEffect(() => { if (editor && editor.getMarkdown() !== value) editor.commands.setContent(value, { contentType: 'markdown', emitUpdate: false }); }, [editor, value]);
  return <div className="ui-editor"><div className="form-actions"><Button type="button" aria-pressed={editor?.isActive('bold') ?? false} onClick={() => editor?.chain().focus().toggleBold().run()}>{t('bold')}</Button><Button type="button" aria-pressed={editor?.isActive('italic') ?? false} onClick={() => editor?.chain().focus().toggleItalic().run()}>{t('italic')}</Button><Button type="button" onClick={() => editor?.chain().focus().toggleBulletList().run()}>{t('list')}</Button>{upload && <label className="ui-button ui-secondary">{t('image')}<input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" onChange={async e => { const file = e.target.files?.[0]; if (file) { const url = await upload(file); if (url) editor?.chain().focus().setImage({ src: url, alt: file.name }).run(); } e.target.value = ''; }} /></label>}</div><EditorContent editor={editor} /></div>;
}
