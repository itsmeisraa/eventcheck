export interface ClubTeamMember {
  name: string;
  role: string;
}

export interface ClubGalleryItem {
  src: string;
  caption: string;
  /** "contain" renders poster-style images whole instead of cropping them. */
  fit?: "cover" | "contain";
}

export interface ClubSocials {
  email?: string;
  website?: string;
  instagram?: string;
  github?: string;
  linkedin?: string;
}

export interface ClubContent {
  slug: string;
  name: string;
  accentColor: string;
  tagline: string;
  about: string;
  mission: string;
  famousEvents?: string[];
  team: ClubTeamMember[];
  gallery: ClubGalleryItem[];
  socials: ClubSocials;
}

export const CLUB_CONTENT: Record<string, ClubContent>;
export function getClubContent(slug: string | undefined): ClubContent | null;
