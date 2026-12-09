import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import Link from 'next/link';

import getBarbershopAction from '@/app/actions/get-barbershop';

import { LogOutIcon, Settings } from 'lucide-react';

import logoutAction from '@/app/actions/logout';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/src/components/ui/dropdown-menu';
import { Button } from '@/src/components/ui/button';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@/src/components/ui/avatar';
import MenuMobile from './MenuMobile';

export default function PanelHeader() {
  return (
    <header className="bg-white border-b border-neutral/20 h-(--header) flex items-center justify-between lg:justify-end px-4 lg:px-6 fixed left-0 top-0 z-50 w-full">
      <MenuMobile />

      <Suspense fallback={<UserMenuSkeleton />}>
        <UserMenu />
      </Suspense>
    </header>
  );
}

async function UserMenu() {
  const { data: barbershop } = await getBarbershopAction();

  if (!barbershop) redirect('/login');

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button className="rounded-full px-0">
          <Avatar size="lg">
            <AvatarImage
              src={barbershop.image}
              alt={`Logo do empreendimento ${barbershop.name}`}
            />
            <AvatarFallback className="bg-transparent">
              <UserMenuSkeleton />
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuGroup>
          <DropdownMenuItem asChild>
            <Link href="/panel/settings" className="flex items-center gap-1.5">
              <Settings />
              Configurações
            </Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator className="bg-neutral/20" />
        <DropdownMenuItem variant="destructive" onSelect={logoutAction}>
          <LogOutIcon />
          Sair da conta
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UserMenuSkeleton() {
  return <div className="size-10 rounded-full bg-neutral/20 animate-pulse" />;
}
