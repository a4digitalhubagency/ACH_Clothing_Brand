import Image from "next/image";

/** The logo with a quiet "Admin" beside it, so the owner always knows which side of the shop they're on. */
export function AdminMark() {
  return (
    <div className="flex items-center gap-3">
      <Image src="/brand/coin.png" alt="" width={32} height={32} className="size-8 rounded-full" priority />
      <span className="display text-[22px] leading-none tracking-[0.22em]">ACH</span>
      <span className="eyebrow ml-1 border-l border-ink/15 pl-3 text-[10px] text-stone">Admin</span>
    </div>
  );
}
