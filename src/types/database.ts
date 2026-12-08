export interface Profile {
  id: string;
  role: string | null;
  updated_at: string;
}

export interface UpdateItem {
  id: string;
  title: string;
  what_changed: string;
  why_it_matters: string;
  source_name: string | null;
  source_url: string;
  roles: string[];
  published_at: string;
  created_at: string;
}

export interface Bookmark {
  id: string;
  user_id: string;
  update_id: string;
  created_at: string;
}
