import { Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface GuideViewerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  pdfUrl?: string;
}

export function GuideViewerDialog({ open, onOpenChange, title, pdfUrl }: GuideViewerDialogProps) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader className="flex flex-row items-center justify-between gap-3">
          <DialogTitle className="pr-8">{title}</DialogTitle>
          {pdfUrl && (
            <a
              href={pdfUrl}
              download
              className="mr-6 flex shrink-0 items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-muted"
            >
              <Download className="size-3.5" />
              {t('userManual.download')}
            </a>
          )}
        </DialogHeader>
        <div className="min-h-0 flex-1 bg-muted/30 p-2">
          {pdfUrl && <iframe src={pdfUrl} title={title} className="h-full min-h-[60vh] w-full rounded-md border bg-white" />}
        </div>
        <div className="flex shrink-0 justify-end gap-2 border-t px-5 py-4">
          <DialogClose render={<Button>{t('common.ok')}</Button>} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
