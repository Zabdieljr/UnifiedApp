
export type Sponsor = {
  id: string;
  name: string;
  website?: string;
  logoUrl: string;
  contactEmail?: string;
  contactPhone?: string;
  status: 'Active' | 'Inactive';
};

