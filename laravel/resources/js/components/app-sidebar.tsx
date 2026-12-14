import { Link, usePage } from '@inertiajs/react';
import {
    Bookmark,
    BookOpenCheck,
    FileQuestion,
    CalendarClock,
    Library,
    NotebookPen,
    Users,
    Megaphone,
    Receipt,
    ShoppingBag,
    LayoutGrid,
    ListOrdered,
} from 'lucide-react';
import QuestionController from '@/actions/App/Http/Controllers/Admin/QuestionController';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard, packages } from '@/routes';
import { index as modules } from '@/routes/modules';
import { index as adminAnnouncements } from '@/routes/admin/announcements';
import { index as adminEvents } from '@/routes/admin/events';
import { index as adminModules } from '@/routes/admin/modules';
import { index as adminUsers } from '@/routes/admin/users';
import { index as adminOrders } from '@/routes/admin/orders';
import { index as practice } from '@/routes/practice';
import { index as rankings } from '@/routes/rankings';
import { index as saved } from '@/routes/saved';
import type { Auth, NavItem } from '@/types';

const mainNavItems: NavItem[] = [
    {
        title: 'Try-out',
        href: dashboard(),
        icon: LayoutGrid,
    },
    {
        title: 'Materi',
        href: modules(),
        icon: Library,
    },
    {
        title: 'Latihan topik',
        href: practice(),
        icon: BookOpenCheck,
    },
    {
        title: 'Soal tersimpan',
        href: saved(),
        icon: Bookmark,
    },
    {
        title: 'Beli paket',
        href: packages(),
        icon: ShoppingBag,
    },
    {
        title: 'Ranking',
        href: rankings(),
        icon: ListOrdered,
    },
];

export function AppSidebar() {
    const { auth } = usePage<{ auth: Auth }>().props;
    const items =
        auth.user.role === 'admin'
            ? [
                  ...mainNavItems,
                  {
                      title: 'Bank soal',
                      href: QuestionController.index(),
                      icon: FileQuestion,
                  },
                  {
                      title: 'Pesanan',
                      href: adminOrders(),
                      icon: Receipt,
                  },
                  {
                      title: 'Kelola materi',
                      href: adminModules(),
                      icon: NotebookPen,
                  },
                  {
                      title: 'Jadwal akbar',
                      href: adminEvents(),
                      icon: CalendarClock,
                  },
                  {
                      title: 'Pengguna',
                      href: adminUsers(),
                      icon: Users,
                  },
                  {
                      title: 'Pengumuman',
                      href: adminAnnouncements(),
                      icon: Megaphone,
                  },
              ]
            : mainNavItems;

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={items} />
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
