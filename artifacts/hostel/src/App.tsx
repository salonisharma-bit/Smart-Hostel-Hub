import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppLayout } from "@/components/layout/app-layout";
import NotFound from "@/pages/not-found";

import Dashboard from "@/pages/dashboard";
import StudentsList from "@/pages/students/index";
import StudentProfile from "@/pages/students/profile";
import RoomsList from "@/pages/rooms/index";
import FeesList from "@/pages/fees/index";
import AttendanceList from "@/pages/attendance/index";
import VisitorsList from "@/pages/visitors/index";
import ComplaintsList from "@/pages/complaints/index";
import MessList from "@/pages/mess/index";
import Reports from "@/pages/reports/index";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/students" component={StudentsList} />
        <Route path="/students/:id" component={StudentProfile} />
        <Route path="/rooms" component={RoomsList} />
        <Route path="/fees" component={FeesList} />
        <Route path="/attendance" component={AttendanceList} />
        <Route path="/visitors" component={VisitorsList} />
        <Route path="/complaints" component={ComplaintsList} />
        <Route path="/mess" component={MessList} />
        <Route path="/reports" component={Reports} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
