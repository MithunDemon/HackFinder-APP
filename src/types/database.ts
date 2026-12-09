export type UserRole = 'student' | 'admin';

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  role: UserRole;
  branch: string | null;
  skills: string[];
  interests: string[];
  city: string | null;
  created_at: string;
  updated_at: string;
}

export type HackathonRegion = 'Karnataka' | 'National';
export type HackathonMode = 'online' | 'offline' | 'hybrid';
export type HackathonStatus = 'draft' | 'published';

export interface Hackathon {
  id: string;
  title: string;
  organizer: string;
  college_or_company: string;
  description: string;
  poster_url: string | null;
  region: HackathonRegion;
  mode: HackathonMode;
  city: string;
  venue: string | null;
  maps_link: string | null;
  registration_link: string;
  registration_fee: number;
  prize_pool: string;
  team_size: string;
  eligibility: string;
  tags: string[];
  start_date: string;
  end_date: string;
  registration_deadline: string;
  contact_details: string;
  status: HackathonStatus;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Bookmark {
  id: string;
  user_id: string;
  hackathon_id: string;
  created_at: string;
}
