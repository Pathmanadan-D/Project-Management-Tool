import {
  Activity,
  CalendarClock,
  CircleAlert,
  CircleCheck,
  Clock,
  FolderKanban,
  LayoutList,
  ListTodo,
  type LucideIcon,
} from "lucide-react";

export interface DashboardScaffold {
  title: string;
  icon: LucideIcon;
  message: string;
}

const TASKS_UNAVAILABLE = "Available when the Tasks module is ready.";

export const DASHBOARD_METRICS: readonly DashboardScaffold[] = [
  { title: "Assigned Tasks", icon: ListTodo, message: TASKS_UNAVAILABLE },
  { title: "In Progress", icon: Clock, message: TASKS_UNAVAILABLE },
  { title: "Completed Tasks", icon: CircleCheck, message: TASKS_UNAVAILABLE },
  { title: "Overdue Tasks", icon: CircleAlert, message: TASKS_UNAVAILABLE },
];

export const TASK_OVERVIEW: DashboardScaffold = {
  title: "Task Overview",
  icon: LayoutList,
  message: TASKS_UNAVAILABLE,
};

export const PROJECT_PROGRESS: DashboardScaffold = {
  title: "Project Progress",
  icon: FolderKanban,
  message: "Project progress will be available when the Projects and Tasks modules are ready.",
};

export const UPCOMING_DEADLINES: DashboardScaffold = {
  title: "Upcoming Deadlines",
  icon: CalendarClock,
  message: "Upcoming deadlines will appear here when the Tasks module is ready.",
};

export const RECENT_ACTIVITY: DashboardScaffold = {
  title: "Recent Activity",
  icon: Activity,
  message: "Recent activity will appear here when activity tracking is available.",
};

export const ONBOARDING_LOAD_ERROR = "Your setup guide could not be loaded. Please try again.";
export const DASHBOARD_PROFILE_ERROR = "Your profile and setup guide could not be loaded. Please try again.";
export const ONBOARDING_DISMISS_ERROR = "The setup guide could not be hidden. Please try again.";
export const ONBOARDING_RESTORE_ERROR = "The setup guide could not be restored. Please try again.";
