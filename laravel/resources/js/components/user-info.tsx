import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useInitials } from '@/hooks/use-initials';
import type { User } from '@/types';

export function UserInfo({
    user,
    showEmail = false,
}: {
    user: User;
    showEmail?: boolean;
}) {
    const getInitials = useInitials();

    return (
        <>
            {/* A border, since the collapsed sidebar clips anything drawn outside the avatar. */}
            <Avatar className="size-9 border-2 border-primary-soft group-data-[collapsible=icon]:size-8">
                {/* Decorative: the name is printed next to it. */}
                <AvatarImage
                    src={user.avatar}
                    alt=""
                    className="bg-secondary"
                />
                <AvatarFallback className="bg-secondary text-xs font-semibold text-secondary-foreground">
                    {getInitials(user.name)}
                </AvatarFallback>
            </Avatar>
            <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{user.name}</span>
                {showEmail && (
                    <span className="truncate text-xs text-muted-foreground">
                        {user.email}
                    </span>
                )}
            </div>
        </>
    );
}
