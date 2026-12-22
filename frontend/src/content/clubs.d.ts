export interface ClubTeamMember {
  name: string;
  role: string;
}

export interface ClubGalleryItem {
  src: string;
  caption: string;
}

export interface ClubSocials {
  email?: string;
  instagram?: string;
  github?: string;
}

export interface ClubContentItem {
  slug: string;
  name: string;
  accentColor: string;
  tagline: string;
  about: string;
  mission: string;
  team: ClubTeamMember[];
  gallery: ClubGalleryItem[];
  socials: ClubSocials;
}

export const CLUB_CONTENT: Record<string, ClubContentItem>;
export function getClubContent(slug?: string): ClubContentItem | null;
