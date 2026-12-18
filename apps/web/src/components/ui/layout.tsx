import type { ComponentProps, ReactNode } from 'react';
import { Inbox } from 'lucide-react';
import { cn } from '@/lib/utils';
export function PageHeader({ title, children }: { title: string; children?: ReactNode }) { return <div className="page-header"><h1 className="header-title">{title}</h1>{children}</div>; }
export function Toolbar({ left, center, right, children }: { left?: ReactNode; center?: ReactNode; right?: ReactNode; children?: ReactNode }) { return <div className="ui-toolbar"><div className="toolbar-zone">{left ?? children}</div><div className="toolbar-zone toolbar-center">{center}</div><div className="toolbar-zone toolbar-right">{right}</div></div>; }
export function Card({ className, ...props }: ComponentProps<'section'>) { return <section className={cn('ui-card', className)} {...props} />; }
export function SectionCard({ title, description, action, children, className }: { title: string; description?: string; action?: ReactNode; children: ReactNode; className?: string }) { return <Card className={className}><div className="section-heading"><div><h2>{title}</h2>{description && <p className="muted">{description}</p>}</div>{action}</div>{children}</Card>; }
export function ListRow({ marker, name, badges, meta, actions, children, className, ...props }: ComponentProps<'article'> & { marker?: ReactNode; name?: ReactNode; badges?: ReactNode; meta?: ReactNode; actions?: ReactNode }) { return <article className={cn('ui-list-row', className)} {...props}>{marker}<div className="row-name">{name}{children}</div>{badges}<div className="row-meta">{meta}</div>{actions}</article>; }
export function Badge({ className, ...props }: ComponentProps<'span'>) { return <span className={cn('ui-badge', className)} {...props} />; }
export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) { return <div className="ui-empty"><Inbox size={24} aria-hidden="true" /><strong>{title}</strong>{description && <p>{description}</p>}{action}</div>; }
export function Skeleton({ className, ...props }: ComponentProps<'div'>) { return <div aria-busy="true" className={cn('ui-skeleton', className)} {...props} />; }
export function Table({ children, ...props }: ComponentProps<'table'>) { return <div className="ui-table-scroll"><table className="ui-table" {...props}>{children}</table></div>; }
