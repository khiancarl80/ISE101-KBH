export type AnnouncementCategory = 'Academic' | 'Community' | 'Events' | 'Notice';

export interface Announcement {
  id: string;
  title: string;
  category: AnnouncementCategory;
  details: string;
  read: boolean;
  authorId?: string;
  publishedAt?: string;
  updatedAt?: string;
}