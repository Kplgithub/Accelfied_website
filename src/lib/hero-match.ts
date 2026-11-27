/** Shared by the homepage match panel and its API routes. */

export interface MatchedCompany {
  slug: string;
  name: string;
  logoUrl: string;
  city: string;
  verified: boolean;
  premier: boolean;
  hourlyRate: string;
  /** Only from approved reviews; `count` is 0 when there are none. */
  rating: { average: number; count: number };
  fit: number;
  reasons: string[];
}

export interface MatchResult {
  understood: {
    service: { slug: string; name: string } | null;
    city: string;
    state: string;
    industry: string;
    budget: string;
  };
  companies: MatchedCompany[];
  browse: { service: string; city: string } | null;
}

export interface MatchExample {
  brief: string;
  result: MatchResult;
}

/**
 * Briefs the panel types out by itself before a visitor starts typing. Their results come from
 * the live directory (see /api/match/examples); an example with no matching company is skipped.
 */
export const MATCH_EXAMPLES = [
  'I need a mobile app for my clinic in Pune, patients should book visits online.',
  'Website for my coaching institute in Indore, budget around ₹1 lakh.',
  'SEO for a chain of dental clinics in Bengaluru, we need more local leads.',
  'Online store for my saree brand in Surat, budget $3,000.',
  'Custom CRM software for our sales team in Ahmedabad.',
  'Digital marketing for a new restaurant in Delhi.',
] as const;

export const MAX_BRIEF = 600;
