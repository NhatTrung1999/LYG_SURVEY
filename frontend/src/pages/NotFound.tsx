import { useTranslation } from 'react-i18next';
import { useRouteError } from 'react-router';

export default function NotFound() {
  const error = useRouteError();
  const { t } = useTranslation();
  console.error(error);

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-2">
      <h1 className="text-2xl font-bold">{t('notFound.title')}</h1>
      <p className="text-muted-foreground">{t('notFound.description')}</p>
    </div>
  );
}
