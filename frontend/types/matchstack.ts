export interface ResumeHeader {
  full_name: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  portfolio: string;
}

export interface SkillGroup {
  category: string;
  items: string;
}

export interface ExperienceItem {
  title: string;
  company: string;
  location: string;
  dates: string;
  bullets: string[];
}

export interface ProjectItem {
  name: string;
  tech_stack: string;
  link: string;
  dates: string;
  bullets: string[];
}

export interface EducationItem {
  degree: string;
  institution: string;
  year: string;
  details: string;
}

export interface StructuredResume {
  header: ResumeHeader;
  summary: string;
  skills: SkillGroup[];
  experience: ExperienceItem[];
  projects: ProjectItem[];
  education: EducationItem[];
  certifications: string[];
}

export interface PointerEdit {
  id: string;
  section: "projects" | "experience";
  item_index: number;
  item_title: string;
  bullet_index: number;
  action: "rewrite" | "add_pointer";
  before: string;
  suggested: string;
  keywords_added: string[];
  reason: string;
  status?: "pending" | "accepted" | "rejected";
}

export interface TailorSuggestionPlan {
  provider: string;
  before_score: number;
  projected_after_score: number;
  matched_skills: string[];
  missing_skills: string[];
  missing_keywords: string[];
  summary_analysis: string;
  headline_edit?: {
    before: string;
    suggested: string;
    reason: string;
  } | null;
  summary_edit?: {
    before: string;
    suggested: string;
    reason: string;
  } | null;
  pointer_edits: PointerEdit[];
  skills_suggestions?: {
    skills_to_add_if_known: string[];
    suggested_skills_blocks: SkillGroup[];
    reason: string;
  } | null;
}

export interface ExportAuditResult {
  pdf_audit: {
    ats_score: number;
    page_count: number;
    word_count: number;
    detected_columns: number;
    has_tables: boolean;
    hyperlinks_count: number;
    layout_warnings: Array<{ type: string; severity: string; message: string }>;
  };
  docx_audit: {
    ats_score: number;
    word_count: number;
    has_tables: boolean;
    layout_warnings: Array<{ type: string; severity: string; message: string }>;
  };
}

export interface JobPosting {
  id: string;
  title: string;
  company_name: string;
  company_logo?: string | null;
  location: string;
  city: string;
  state?: string;
  country: string;
  remote: boolean;
  is_india: boolean;
  is_hybrid: boolean;
  workplace_mode: "Remote" | "Hybrid" | "On-site";
  workplace_type: string;
  employment_type: string;
  experience_level: string;
  experience_category: string;
  experience_years: string;
  salary_min?: number | null;
  salary_max?: number | null;
  salary_currency?: string | null;
  salary_annual_usd?: number | null;
  salary_display?: string | null;
  salary_equivalent?: string | null;
  posted_hours_ago: number;
  posted_at_label: string;
  freshness_badge: string;
  is_early_apply_window: boolean;
  url: string;
  apply_options?: Array<{ publisher: string; apply_link: string; is_direct: boolean }>;
  is_direct_ats: boolean;
  publisher: string;
  source: string;
  description: string;
  description_snippet: string;
  highlights?: {
    Qualifications?: string[];
    Responsibilities?: string[];
  };
  tags: string[];
  match_score: number;
  matched_skills: string[];
  missing_skills: string[];
  match_reasons?: string[];
}

export interface FacetItem {
  id: string;
  label: string;
  count: number;
}

export interface SearchFacets {
  companies: FacetItem[];
  workplace_types: FacetItem[];
  experience_levels: FacetItem[];
  employment_types: FacetItem[];
  publishers: FacetItem[];
  skills: FacetItem[];
  locations: FacetItem[];
  salary_disclosed_count: number;
  direct_ats_count: number;
}

export interface AppliedJob {
  id: string;
  title: string;
  company_name: string;
  match_score: number;
  url: string;
  status: "Saved" | "Applied" | "Interview" | "Offer" | "Rejected";
  bookmarked?: boolean;
  date: string;
  experience?: string;
  notes?: string;
  tailored_role?: string;
}

export interface CandidateProfile {
  fullName: string;
  role: string;
  email: string;
  phone: string;
  linkedin: string;
  github: string;
  portfolio: string;
  location: string;
  noticePeriod: string;
  workAuth: string;
  primarySkills: string[];
}
