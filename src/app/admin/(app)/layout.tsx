import { Suspense } from "react";

import { signOut } from "@/features/admin/auth-actions";
import { AdminMark } from "@/features/admin/ui/mark";
import { MotionPrefs } from "@/features/admin/ui/motion-prefs";
import { AdminNav, AdminTabs, RefreshOnFocus } from "@/features/admin/ui/nav";

// The frame is static and holds no data; every page checks the session itself
// before it renders anything. Phones get a tab bar under the thumb, wider
// screens get the same tabs in the top bar.
export default function AdminApp({ children }: LayoutProps<"/admin">) {
  return (
    <MotionPrefs>
      <header className="sticky top-0 z-30 border-b border-ink/10 bg-sand/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-6 px-5 sm:h-16 sm:px-8">
          <AdminMark />
          <Suspense fallback={<div className="hidden flex-1 sm:block" />}>
            <AdminNav />
          </Suspense>
          <form action={signOut} className="ml-auto sm:ml-0">
            <button type="submit" className="min-h-11 text-[13px] text-stone transition-colors hover:text-ink">
              Sign out
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 pb-[calc(env(safe-area-inset-bottom)+112px)] pt-8 sm:px-8 sm:pb-24 sm:pt-12">{children}</main>
      <Suspense fallback={null}>
        <AdminTabs />
      </Suspense>
      <RefreshOnFocus />
    </MotionPrefs>
  );
}
