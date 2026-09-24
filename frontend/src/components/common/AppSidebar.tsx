import { useTranslation } from 'react-i18next';
import { NavLink, useLocation } from 'react-router';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';
import { NAV_ITEMS } from '@/config/nav';

const ACTIVE_CLASS =
  'data-active:bg-blue-600 data-active:text-white data-active:hover:bg-blue-600 data-active:hover:text-white';

export function AppSidebar() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { setOpen } = useSidebar();

  return (
    <Sidebar collapsible="icon" variant="floating" className="h-full">
      <SidebarContent
        className="flex-none rounded-2xl border bg-background px-2 py-3 shadow-sm"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
      >
        <SidebarGroup className="p-0">
          <SidebarMenu className="gap-1.5">
            {NAV_ITEMS.map(({ key, icon: Icon, to }) => {
              const isActive = to === '/' ? pathname === '/' : pathname.startsWith(to);
              return (
                <SidebarMenuItem key={key}>
                  <SidebarMenuButton
                    isActive={isActive}
                    tooltip={t(`sidebar.${key}`)}
                    render={<NavLink to={to} end={to === '/'} />}
                    className={`h-11 w-full justify-start rounded-lg pl-3 [&_svg]:size-5 [&_svg]:shrink-0 group-data-[collapsible=icon]:h-11! group-data-[collapsible=icon]:w-full! group-data-[collapsible=icon]:pl-3! ${ACTIVE_CLASS}`}
                  >
                    <Icon />
                    <span className="translate-x-0 truncate opacity-100 transition-[opacity,transform] duration-300 ease-in-out group-data-[collapsible=icon]:-translate-x-2 group-data-[collapsible=icon]:opacity-0">
                      {t(`sidebar.${key}`)}
                    </span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
