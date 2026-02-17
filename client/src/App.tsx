import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/use-auth";
import { AppLayout } from "@/components/layout/AppLayout";
import { Loader2 } from "lucide-react";

import NotFound from "@/pages/not-found";
import Auth from "@/pages/Auth";
import Dashboard from "@/pages/Dashboard";
import Inbox from "@/pages/Inbox";
import Chatbots from "@/pages/Chatbots";
import ChatbotEditor from "@/pages/ChatbotEditor";
import Team from "@/pages/Team";
import Settings from "@/pages/Settings";
import Clinics from "@/pages/Clinics";

function ProtectedRoute({
  component: Component,
  path,
}: {
  component: React.ComponentType;
  path: string;
}) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/auth" />;
  }

  return (
    <AppLayout>
      <Component />
    </AppLayout>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/auth" component={Auth} />

      {/* Protected Routes */}
      <Route path="/">
        <ProtectedRoute component={Dashboard} path="/" />
      </Route>
      <Route path="/inbox">
        <ProtectedRoute component={Inbox} path="/inbox" />
      </Route>
      <Route path="/chatbots/:id/editor">
        <ProtectedRoute component={ChatbotEditor} path="/chatbots/:id/editor" />
      </Route>
      <Route path="/chatbots">
        <ProtectedRoute component={Chatbots} path="/chatbots" />
      </Route>
      <Route path="/clinics">
        <ProtectedRoute component={Clinics} path="/clinics" />
      </Route>
      <Route path="/team">
        <ProtectedRoute component={Team} path="/team" />
      </Route>
      <Route path="/settings">
        <ProtectedRoute component={Settings} path="/settings" />
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Router />
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
