import { 
  useGetDashboardStats, 
  useGetRecentActivity, 
  useGetFeeSummary, 
  useGetRoomOccupancy, 
  useGetComplaintStats 
} from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, DoorClosed, CreditCard, AlertTriangle, UserSquare, CalendarCheck } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: activities, isLoading: activitiesLoading } = useGetRecentActivity();
  const { data: feeSummary, isLoading: feeLoading } = useGetFeeSummary();
  const { data: roomOccupancy, isLoading: roomLoading } = useGetRoomOccupancy();
  const { data: complaintStats, isLoading: complaintLoading } = useGetComplaintStats();

  return (
    <div className="p-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Hostel operations command center.</p>
      </div>

      {statsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => <Skeleton key={i} className="h-32" />)}
        </div>
      ) : stats ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <StatCard 
            title="Total Students" 
            value={stats.totalStudents} 
            subtitle={`${stats.activeStudents} active`} 
            icon={<Users className="size-5 text-primary" />} 
          />
          <StatCard 
            title="Room Occupancy" 
            value={`${stats.occupiedRooms}/${stats.totalRooms}`} 
            subtitle={`${stats.availableRooms} available`} 
            icon={<DoorClosed className="size-5 text-primary" />} 
          />
          <StatCard 
            title="Pending Fees" 
            value={`$${stats.pendingFees.toLocaleString()}`} 
            subtitle={`Total collected: $${stats.totalFeesCollected.toLocaleString()}`} 
            icon={<CreditCard className="size-5 text-primary" />} 
          />
          <StatCard 
            title="Open Complaints" 
            value={stats.openComplaints} 
            subtitle="Needs attention" 
            icon={<AlertTriangle className="size-5 text-destructive" />} 
          />
          <StatCard 
            title="Today's Visitors" 
            value={stats.todayVisitors} 
            subtitle="Checked in today" 
            icon={<UserSquare className="size-5 text-primary" />} 
          />
          <StatCard 
            title="Present Today" 
            value={stats.todayPresent} 
            subtitle="Attendance recorded" 
            icon={<CalendarCheck className="size-5 text-primary" />} 
          />
        </div>
      ) : null}
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="col-span-1 shadow-sm border-border/50">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest actions across the hostel system</CardDescription>
          </CardHeader>
          <CardContent>
            {activitiesLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : activities && activities.length > 0 ? (
              <div className="space-y-4">
                {activities.map((activity) => (
                  <div key={activity.id} className="flex flex-col border-b border-border/50 last:border-0 pb-4 last:pb-0">
                    <span className="text-sm font-medium text-foreground">{activity.message}</span>
                    <span className="text-xs text-muted-foreground">{new Date(activity.timestamp).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No recent activity.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, subtitle, icon }: { title: string; value: string | number; subtitle: string; icon: React.ReactNode }) {
  return (
    <Card className="shadow-sm border-border/50 hover:shadow-md transition-shadow">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <div className="p-2 bg-primary/10 rounded-md">
          {icon}
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold text-foreground">{value}</div>
        <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
      </CardContent>
    </Card>
  );
}
