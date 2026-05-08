export const INTAKE_STAGE_OPTIONS = [
  'Pre-Revenue',
  'Early Stage Growth',
  'Late Stage Growth'
] as const;

export const INTAKE_INDUSTRY_OPTIONS = [
  'Aerospace and Defense',
  'Agriculture',
  'Arts and Entertainment and Recreation',
  'Consumer Packaged Goods',
  'Financial Services',
  'Hospitality and Food Services',
  'Life Sciences and Healthcare',
  'Manufacturing',
  'Software and Information Technology',
  'Other'
];

export const INTAKE_COUNTY_OPTIONS = [
  'Beaver',
  'Box Elder',
  'Cache',
  'Carbon',
  'Daggett',
  'Davis',
  'Duchesne',
  'Emery',
  'Garfield',
  'Grand',
  'Iron',
  'Juab',
  'Kane',
  'Millard',
  'Morgan',
  'Piute',
  'Rich',
  'Salt Lake',
  'San Juan',
  'Sanpete',
  'Sevier',
  'Summit',
  'Tooele',
  'Uintah',
  'Utah',
  'Wasatch',
  'Washington',
  'Wayne',
  'Weber'
];

export const INTAKE_NEEDS_OPTIONS: { value: string; label: string }[] = [
  { value: 'capital', label: 'Capital' },
  { value: 'mentorship', label: 'Mentorship' },
  { value: 'customers', label: 'Customers' },
  { value: 'hiring', label: 'Hiring' },
  { value: 'legal', label: 'Legal' },
  { value: 'space', label: 'Space' },
  { value: 'technical', label: 'Technical' },
  { value: 'marketing', label: 'Marketing' }
];

export const INTAKE_URGENCY_OPTIONS: { value: string; label: string }[] = [
  { value: 'fast', label: 'Moving fast' },
  { value: 'steady', label: 'Steady pace' },
  { value: 'exploring', label: 'Still exploring' }
];
