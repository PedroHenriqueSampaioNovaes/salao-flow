'use client';

import { Menu } from 'lucide-react';

import { useSidebarContext } from '@/src/common/contexts/sidebar-context';

export default function MenuMobile() {
  const { toggleSidebar } = useSidebarContext();

  return (
    <button
      onClick={() => toggleSidebar()}
      className="flex lg:hidden items-center justify-center text-black cursor-pointer p-2 shadow-[0_0_3px_var(--neutral)] shadow-neutral/20 rounded-md"
    >
      <Menu className="size-6" />
    </button>
  );
}
