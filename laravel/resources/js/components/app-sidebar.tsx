import { Link, usePage } from '@inertiajs/react';
import { FileQuestion, LayoutGrid, ListOrdered } from 'lucide-react';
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
import { dashboard } from '@/routes';
import { index as rankings } from '@/routes/rankings';
import type { Auth, NavItem } from '@/types';

const mainNavItems: NavItem[] = [
    {
        title: 'Try-out',
        href: dashboard(),
        icon: LayoutGrid,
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
