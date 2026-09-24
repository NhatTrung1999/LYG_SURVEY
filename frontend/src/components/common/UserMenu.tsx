import { ChevronDown, LogOut } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuthStore } from '@/stores/auth.store';

function getInitials(fullName: string | undefined) {
  if (!fullName) return '';
  return fullName
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

export function UserMenu() {
  const user = useAuthStore((state) => state.user);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const navigate = useNavigate();
  const { t } = useTranslation();

  function handleLogout() {
    clearAuth();
    navigate('/login');
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="group flex h-9 items-center overflow-hidden rounded-full border bg-background p-1 text-sm font-medium shadow-sm outline-none transition-colors hover:bg-muted data-popup-open:bg-muted">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-sky-500 to-blue-600 text-xs font-semibold text-white shadow-sm">
          {getInitials(user?.fullName)}
        </span>
        <span className="flex max-w-0 items-center gap-1 overflow-hidden opacity-0 transition-[max-width,opacity,margin-left] duration-500 ease-in-out group-hover:ml-2 group-hover:max-w-40 group-hover:opacity-100 group-data-popup-open:ml-2 group-data-popup-open:max-w-40 group-data-popup-open:opacity-100">
          <span className="whitespace-nowrap">{user?.fullName}</span>
          <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 p-1.5">
        <div className="flex items-center gap-3 rounded-lg px-2 py-2.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-sky-500 to-blue-600 text-base font-semibold text-white shadow-sm">
            {getInitials(user?.fullName)}
          </span>
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold">{user?.fullName}</span>
            <span className="truncate text-xs text-muted-foreground">
              {user?.factory} · {user?.userId}
            </span>
          </div>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={handleLogout}
          className="rounded-lg py-2"
        >
          <LogOut />
          {t('common.logout')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
