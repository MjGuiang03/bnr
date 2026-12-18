'use client';

import { useCallback, useRef, useState } from 'react';
import Dialog from '@/frontend/components/ui/Dialog';

interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  danger?: boolean;
}

/** Drop-in for window.confirm: `if (!(await confirm({ title }))) return;` and render `{confirmDialog}`. */
export function useConfirm() {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((ok: boolean) => void) | undefined>(undefined);

  const confirm = useCallback((o: ConfirmOptions) => {
    setOpts(o);
    return new Promise<boolean>((resolve) => { resolver.current = resolve; });
  }, []);

  const finish = (ok: boolean) => {
    resolver.current?.(ok);
    setOpts(null);
  };

  const confirmDialog = (
    <Dialog
      open={!!opts}
      onClose={() => finish(false)}
      title={opts?.title || ''}
      description={opts?.message}
      size="sm"
      footer={
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={() => finish(false)}
            className="flex-1 py-2.5 rounded-full border border-forest/20 bg-white text-sm font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            autoFocus
            onClick={() => finish(true)}
            className={`flex-1 py-2.5 rounded-full text-white text-sm font-semibold ${
              opts?.danger ? 'bg-rose-700 hover:bg-rose-800' : 'bg-forest hover:bg-forest-deep'
            }`}
          >
            {opts?.confirmLabel || 'Confirm'}
          </button>
        </div>
      }
    />
  );

  return { confirm, confirmDialog };
}
