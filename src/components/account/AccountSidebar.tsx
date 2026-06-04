import {
  CalendarDays,
  ChevronRight,
  CreditCard,
  Heart,
  MapPin,
  MessageSquareText,
  Settings,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { AccountTabId } from "./types";

const items: { id: AccountTabId; label: string; icon: typeof CalendarDays }[] = [
  { id: "orders", label: "My Orders", icon: CalendarDays },
  { id: "wishlist", label: "My Wishlist", icon: Heart },
  { id: "addresses", label: "My Addresses", icon: MapPin },
  { id: "reviews", label: "My Reviews", icon: MessageSquareText },
  { id: "payments", label: "Payment Options", icon: CreditCard },
  { id: "settings", label: "Account Settings", icon: Settings },
  { id: "delete", label: "Delete Account", icon: Trash2 },
];

type AccountSidebarProps = {
  active: AccountTabId;
  onChange: (id: AccountTabId) => void;
};

const AccountSidebar = ({ active, onChange }: AccountSidebarProps) => {
  return (
    <nav className="flex w-full min-w-0 flex-col gap-1 p-3 sm:p-4 lg:py-5" aria-label="Account navigation">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = active === item.id;
        const isDelete = item.id === "delete";
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={cn(
              "flex w-full items-center justify-between gap-2 rounded-[10px] px-3 py-3 text-left transition-colors",
              "font-['Helvetica',Arial,sans-serif] text-[14px] font-medium leading-[18px]",
              isDelete && isActive && "bg-red-50 text-[#b91c1c]",
              isDelete && !isActive && "text-[#b91c1c] hover:bg-red-50/60",
              !isDelete && isActive && "bg-[#F3EDF7] text-[#111111]",
              !isDelete && !isActive && "text-[#414141] hover:bg-[#f7f7f9]",
            )}
          >
            <span className="flex min-w-0 items-center gap-3">
              <Icon
                className={cn(
                  "h-[18px] w-[18px] shrink-0",
                  isDelete ? "text-[#b91c1c]" : isActive ? "text-[#3B1550]" : "text-[#9a9aa0]",
                )}
                strokeWidth={2}
                aria-hidden
              />
              <span className="truncate">{item.label}</span>
            </span>
            <ChevronRight
              className={cn(
                "h-4 w-4 shrink-0",
                isDelete ? "text-[#b91c1c]/70" : isActive ? "text-[#3B1550]" : "text-[#c8c8cf]",
              )}
              aria-hidden
            />
          </button>
        );
      })}
    </nav>
  );
};

export default AccountSidebar;
