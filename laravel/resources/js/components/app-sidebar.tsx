import { Link, usePage } from '@inertiajs/react';
import {
    Bookmark,
    BookOpenCheck,
    FileQuestion,
    CalendarClock,
    History,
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
import type { NavGroup } from '@/components/nav-main';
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
import { index as history } from '@/routes/history';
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

// Grouped by what the participant is doing: studying, or managing their account.
const learn: NavItem[] = [
    { title: 'Try-out', href: dashboard(), icon: LayoutGrid },
    { title: 'Materi', href: modules(), icon: Library },
    { title: 'Latihan topik', href: practice(), icon: BookOpenCheck },
    { title: 'Soal tersimpan', href: saved(), icon: Bookmark },
    { title: 'Riwayat', href: history(), icon: History },
    { title: 'Ranking', href: rankings(), icon: ListOrdered },
];
const account: NavItem[] = [
    { title: 'Beli paket', href: packages(), icon: ShoppingBag },
];
// Admin work split into what gets written (content) and what gets run (operations).
const content: NavItem[] = [
    {
        title: 'Bank soal',
        href: QuestionController.index(),
        icon: FileQuestion,
    },
    { title: 'Kelola materi', href: adminModules(), icon: NotebookPen },
    { title: 'Pengumuman', href: adminAnnouncements(), icon: Megaphone },
];
const operations: NavItem[] = [
    { title: 'Jadwal akbar', href: adminEvents(), icon: CalendarClock },
    { title: 'Pesanan', href: adminOrders(), icon: Receipt },
    { title: 'Pengguna', href: adminUsers(), icon: Users },
];

export function AppSidebar() {
    const { auth } = usePage<{ auth: Auth }>().props;
    const groups: NavGroup[] = [
        { label: 'Belajar', items: learn },
        { label: 'Akun', items: account },
        ...(auth.user.role === 'admin'
            ? [
                  { label: 'Konten', items: content },
                  { label: 'Operasional', items: operations },
              ]
            : []),
    ];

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
                <NavMain groups={groups} />
            </SidebarContent>

            <SidebarFooter>
                {auth.user.role !== 'admin' && (
                    // Hidden in icon mode: a card cannot shrink to an icon.
                    <div className="rounded-lg card-line bg-sidebar-accent p-3 text-sidebar-accent-foreground group-data-[collapsible=icon]:hidden">
                        <p className="font-display text-sm font-bold">
                            Tambah kuota try-out
                        </p>
                        <p className="mt-1 text-xs leading-relaxed">
                            Satu kuota terpakai setiap kali try-out dimulai.
                        </p>
                        <Link
                            href={packages()}
                            className="mt-3 inline-flex h-9 w-full items-center justify-center rounded-md bg-sidebar-primary text-sm font-semibold text-sidebar-primary-foreground hover:bg-sidebar-primary/90 focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar-accent focus-visible:outline-none"
                        >
                            Lihat Paket
                        </Link>
                    </div>
                )}
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
