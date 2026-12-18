import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
const buttonVariants = cva('ui-button', {
  variants: { variant: { default: 'ui-secondary', primary: 'ui-primary', secondary: 'ui-secondary', ghost: 'ui-ghost', destructive: 'ui-destructive', icon: 'ui-icon' } },
  defaultVariants: { variant: 'secondary' },
});
function Button({ className, variant, asChild = false, ...props }: React.ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : 'button';
  const save = typeof props.children === 'string' && /^(save|simpan)(\b|$)/i.test(props.children.trim());
  return <Comp data-slot="button" title={props['aria-label']} className={cn(buttonVariants({ variant: save ? 'primary' : variant, className }), save && 'ui-save')} {...props} />;
}
export { Button, buttonVariants };
