import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Users, 
  DoorClosed, 
  CreditCard, 
  CalendarCheck, 
  UserSquare, 
  AlertTriangle, 
  Utensils, 
  BarChart3 
} from "lucide-react";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Students", href: "/students", icon: Users },
  { name: "Rooms", href: "/rooms", icon: DoorClosed },
  { name: "Fees", href: "/fees", icon: CreditCard },
  { name: "Attendance", href: "/attendance", icon: CalendarCheck },
  { name: "Visitors", href: "/visitors", icon: UserSquare },
  { name: "Complaints", href: "/complaints", icon: AlertTriangle },
  { name: "Mess", href: "/mess", icon: Utensils },
  { name: "Reports", href: "/reports", icon: BarChart3 },
];

export function Sidebar() {
  const [location] = useLocation();

  return (
    <div className="flex h-full w-64 flex-col bg-sidebar border-r border-sidebar-border">
      <div className="flex h-16 shrink-0 items-center px-6 border-b border-sidebar-border">
        <div className="flex items-center gap-2 font-semibold text-sidebar-primary-foreground text-lg">
          <div className="size-8 rounded bg-primary flex items-center justify-center text-primary-foreground">
            <LayoutDashboard className="size-5" />
          </div>
          <span>Hostel Admin</span>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto py-4">
        <nav className="space-y-1 px-3">
          {navigation.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            
            return (
              <Link key={item.name} href={item.href}>
                <span
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors cursor-pointer",
                    isActive 
                      ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                      : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
                  )}
                >
                  <item.icon className={cn("size-5 shrink-0", isActive ? "text-primary" : "text-sidebar-foreground/70")} />
                  {item.name}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
      
      <div className="p-4 border-t border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-full bg-sidebar-accent flex items-center justify-center text-sidebar-accent-foreground font-semibold">
            AW
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-medium text-sidebar-primary-foreground">Admin Warden</span>
            <span className="text-xs text-sidebar-foreground/70">warden@hostel.edu</span>
          </div>
        </div>
      </div>
    </div>
  );
}
