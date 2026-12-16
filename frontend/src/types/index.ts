export interface User {
  id: string;
  email: string;
  fullName: string;
  jobTitle?: string;
  avatarUrl?: string;
  createdAtUtc: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  description?: string;
  role: string;
  membersCount: number;
  projectsCount: number;
}

export interface Project {
  id: string;
  organizationId: string;
  name: string;
  key: string;
  description?: string;
  status: string;
  targetDate?: string;
  tasksCount: number;
  createdAtUtc: string;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
}

export interface Label {
  id: string;
  name: string;
  colorHex: string;
}

export interface UserSummary {
  id: string;
  fullName: string;
  email: string;
  avatarUrl?: string;
}

export interface Subtask {
  id: string;
  title: string;
  isCompleted: boolean;
  position: number;
}

export interface TaskComment {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  content: string;
  createdAtUtc: string;
}

export interface TaskSummary {
  id: string;
  taskNumber: string;
  title: string;
  priority: number; // 1: Low, 2: Medium, 3: High, 4: Urgent
  position: number;
  dueDate?: string;
  subtasksCount: number;
  completedSubtasksCount: number;
  commentsCount: number;
  assignees: UserSummary[];
  labels: Label[];
}

export interface BoardColumn {
  id: string;
  name: string;
  position: number;
  colorHex: string;
  isDoneColumn: boolean;
  tasks: TaskSummary[];
}

export interface Board {
  id: string;
  projectId: string;
  name: string;
  columns: BoardColumn[];
}

export interface TaskDetail {
  id: string;
  projectId: string;
  columnId: string;
  taskNumber: string;
  title: string;
  description?: string;
  priority: number;
  position: number;
  dueDate?: string;
  createdAtUtc: string;
  createdBy: UserSummary;
  subtasks: Subtask[];
  comments: TaskComment[];
  assignees: UserSummary[];
  labels: Label[];
}

export interface ActivityLog {
  id: string;
  action: string;
  details: string;
  userName: string;
  createdAtUtc: string;
}

export interface DashboardMetrics {
  totalProjects: number;
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  highPriorityTasks: number;
  recentProjects: Project[];
  recentActivities: ActivityLog[];
}
