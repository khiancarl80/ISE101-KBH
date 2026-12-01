export type CampusUserRole = 'student' | 'staff' | 'admin';

export type CampusUser = {
  userId: string;
  displayName: string;
  email: string;
  role: CampusUserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};
