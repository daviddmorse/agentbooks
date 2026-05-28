// Canonical MREA Chart of Accounts. Used by the P&L calculator and exports.

export const MREA_SECTIONS = {
  income: {
    label: 'INCOME',
    totalLabel: 'TOTAL INCOME (GCI)',
    categories: [
      { key: 'listing_gci',  label: 'Listing GCI' },
      { key: 'sales_gci',    label: 'Sales GCI' },
      { key: 'referral_gci', label: 'Referral GCI' },
    ],
  },
  cost_of_sales: {
    label: 'COST OF SALES',
    totalLabel: 'TOTAL COST OF SALES',
    categories: [
      { key: 'company_dollar',     label: 'Company Dollar' },
      { key: 'royalty',            label: 'Royalty' },
      { key: 'listing_specialist', label: 'Listing Specialist' },
      { key: 'buyer_specialist',   label: 'Buyer Specialist' },
      { key: 'referrals_paid_out', label: 'Referrals (Paid Out)' },
    ],
  },
  expense: {
    label: 'EXPENSES',
    totalLabel: 'TOTAL EXPENSES',
    categories: [
      { key: 'salaries',              label: 'Salaries' },
      { key: 'lead_generation',       label: 'Lead Generation' },
      { key: 'occupancy',             label: 'Occupancy' },
      { key: 'technology',            label: 'Technology' },
      { key: 'phone',                 label: 'Phone' },
      { key: 'supplies',              label: 'Supplies' },
      { key: 'education_dues',        label: 'Education/Dues' },
      { key: 'equipment',             label: 'Equipment' },
      { key: 'auto_insurance',        label: 'Auto/Insurance' },
      { key: 'professional_services', label: 'Professional Services' },
      { key: 'other',                 label: 'Other' },
    ],
  },
  other_income: {
    label: 'OTHER INCOME',
    totalLabel: 'TOTAL OTHER INCOME',
    categories: [
      { key: 'profit_share', label: 'Profit Share' },
      { key: 'interest',     label: 'Interest' },
      { key: 'other',        label: 'Other' },
    ],
  },
  other_expense: {
    label: 'OTHER EXPENSES',
    totalLabel: 'TOTAL OTHER EXPENSES',
    categories: [
      { key: 'income_tax', label: 'Income Tax' },
      { key: 'other',      label: 'Other' },
    ],
  },
};

// Map a transaction's mrea_category (display label) to the key in the P&L tree.
// Lookup is case-insensitive and tolerant of small label differences.
const LABEL_TO_KEY = (() => {
  const map = {};
  for (const [sectionKey, section] of Object.entries(MREA_SECTIONS)) {
    for (const cat of section.categories) {
      map[`${sectionKey}::${cat.label.toLowerCase()}`] = cat.key;
    }
  }
  return map;
})();

export function labelToKey(sectionKey, label) {
  if (!label) return null;
  return LABEL_TO_KEY[`${sectionKey}::${label.toLowerCase()}`] || null;
}

export const TRANSACTION_TYPES = [
  'income',
  'cost_of_sales',
  'expense',
  'other_income',
  'other_expense',
];

// Subcategory hints used by the frontend cascading dropdown.
export const SUBCATEGORY_HINTS = {
  'Lead Generation':       ['Zillow', 'Realtor.com', 'Facebook Ads', 'Google Ads', 'Mailers', 'Signs', 'Open House'],
  'Technology':            ['CRM subscription', 'MLS fees', 'Dotloop', 'DocuSign', 'Website hosting', 'IDX'],
  'Phone':                 ['Cell phone bill', 'Google Voice', 'Phone plan'],
  'Occupancy':             ['Office rent', 'Co-working space', 'Desk fees'],
  'Salaries':              ['Admin assistant', 'TC fee', 'ISA pay'],
  'Education/Dues':        ['NAR dues', 'AAR dues', 'MLS dues', 'Coaching', 'Courses', 'Books'],
  'Equipment':             ['Computer', 'Printer', 'Camera', 'Lockboxes'],
  'Auto/Insurance':        ['Gas', 'Mileage reimbursement', 'Car payment', 'E&O insurance', 'Liability insurance'],
  'Professional Services': ['CPA', 'Attorney', 'Bookkeeper'],
  'Supplies':              ['Printing', 'Postage', 'Closing gifts', 'Staging supplies'],
  'Company Dollar':        ['Brokerage commission split'],
  'Royalty':               ['KW royalty fee'],
  'Listing Specialist':    ['Listing agent split/commission'],
  'Buyer Specialist':      ['Buyer agent split/commission'],
  'Referrals (Paid Out)':  ['Outbound referral fee'],
};
