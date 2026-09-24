import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { SurveyField } from '@/types/survey';
import { DynamicFieldsPreview } from './DynamicFieldsPreview';

interface SurveyPreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  formName?: string;
  fields: SurveyField[];
}

export function SurveyPreviewDialog({ open, onOpenChange, formName, fields }: SurveyPreviewDialogProps) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{formName || t('common.preview')}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <DynamicFieldsPreview fields={fields} />
        </DialogBody>
        <DialogFooter>
          <DialogClose render={<Button variant="outline">{t('common.cancel')}</Button>} />
          <DialogClose render={<Button>{t('common.ok')}</Button>} />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
