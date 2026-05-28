// Keyword → MREA category mapping for auto-categorizing bank/CC statement transactions.
// Each rule: { keywords: [...], type, category, subcategory? }
// First match wins, so put more specific patterns before generic ones.

const RULES = [
  // Income
  { keywords: ['commission', 'closing', 'escrow disbursement', 'title company', 'settlement'],
    type: 'income', category: 'Sales GCI' },
  { keywords: ['referral fee received', 'referral income'],
    type: 'income', category: 'Referral GCI' },

  // Cost of Sales
  { keywords: ['company dollar', 'brokerage split', 'kw split', 'franchise fee'],
    type: 'cost_of_sales', category: 'Company Dollar' },
  { keywords: ['royalty', 'kw royalty'],
    type: 'cost_of_sales', category: 'Royalty' },
  { keywords: ['referral paid', 'referral fee paid', 'outbound referral'],
    type: 'cost_of_sales', category: 'Referrals (Paid Out)' },

  // Lead Generation
  { keywords: ['zillow', 'premier agent'],
    type: 'expense', category: 'Lead Generation', subcategory: 'Zillow' },
  { keywords: ['realtor.com', 'move inc', 'opcity'],
    type: 'expense', category: 'Lead Generation', subcategory: 'Realtor.com' },
  { keywords: ['facebook', 'meta ads', 'fb ads', 'instagram ad'],
    type: 'expense', category: 'Lead Generation', subcategory: 'Facebook Ads' },
  { keywords: ['google ads', 'google adwords', 'adwords'],
    type: 'expense', category: 'Lead Generation', subcategory: 'Google Ads' },
  { keywords: ['mailer', 'postcard', 'every door direct', 'eddm', 'direct mail'],
    type: 'expense', category: 'Lead Generation', subcategory: 'Mailers' },
  { keywords: ['yard sign', 'open house sign', 'for sale sign', 'sign rider', 'rider sign', 'real estate sign'],
    type: 'expense', category: 'Lead Generation', subcategory: 'Signs' },
  { keywords: ['bold leads', 'boldleads', 'ylopo', 'cinc', 'real geeks', 'kvcore leads'],
    type: 'expense', category: 'Lead Generation', subcategory: 'Online Leads' },

  // Technology
  { keywords: ['chime', 'follow up boss', 'followupboss', 'lionsdesk', 'wise agent', 'kvcore', 'boomtown', 'sierra interactive'],
    type: 'expense', category: 'Technology', subcategory: 'CRM subscription' },
  { keywords: ['mls', 'armls', 'flexmls', 'bright mls'],
    type: 'expense', category: 'Technology', subcategory: 'MLS fees' },
  { keywords: ['docusign', 'authentisign'],
    type: 'expense', category: 'Technology', subcategory: 'DocuSign' },
  { keywords: ['dotloop', 'skyslope', 'transaction desk'],
    type: 'expense', category: 'Technology', subcategory: 'Dotloop' },
  { keywords: ['godaddy', 'squarespace', 'wix', 'wordpress', 'website host', 'web hosting', 'idx', 'showcase idx', 'idxbroker'],
    type: 'expense', category: 'Technology', subcategory: 'Website hosting' },
  { keywords: ['canva', 'adobe', 'creative cloud', 'photoshop'],
    type: 'expense', category: 'Technology', subcategory: 'Design software' },
  { keywords: ['zoom', 'microsoft 365', 'office 365', 'google workspace', 'dropbox'],
    type: 'expense', category: 'Technology' },

  // Phone
  { keywords: ['at&t', 'verizon', 'tmobile', 't-mobile', 'sprint', 'cell phone', 'phone bill', 'wireless', 'google voice', 'google fi'],
    type: 'expense', category: 'Phone', subcategory: 'Cell phone bill' },

  // Occupancy
  { keywords: ['office rent', 'desk fee', 'co-working', 'coworking', 'regus', 'wework', 'office space', 'market center fee'],
    type: 'expense', category: 'Occupancy', subcategory: 'Office rent' },

  // Salaries
  { keywords: ['admin', 'assistant pay', 'va pay', 'virtual assistant', 'payroll', 'isa pay', 'tc fee', 'transaction coordinator'],
    type: 'expense', category: 'Salaries' },

  // Education/Dues
  { keywords: ['nar ', 'national association of realtors'],
    type: 'expense', category: 'Education/Dues', subcategory: 'NAR dues' },
  { keywords: ['aar ', 'arizona association', 'state association'],
    type: 'expense', category: 'Education/Dues', subcategory: 'AAR dues' },
  { keywords: ['mls dues'],
    type: 'expense', category: 'Education/Dues', subcategory: 'MLS dues' },
  { keywords: ['coaching', 'kw maps', 'maps coaching', 'tom ferry', 'brian buffini', 'mike ferry'],
    type: 'expense', category: 'Education/Dues', subcategory: 'Coaching' },
  { keywords: ['course', 'class', 'training', 'ce credit', 'continuing education', 'designation'],
    type: 'expense', category: 'Education/Dues', subcategory: 'Courses' },
  { keywords: ['dues', 'membership'],
    type: 'expense', category: 'Education/Dues' },

  // Equipment
  { keywords: ['apple store', 'macbook', 'laptop', 'computer', 'ipad', 'microsoft surface'],
    type: 'expense', category: 'Equipment', subcategory: 'Computer' },
  { keywords: ['printer', 'hp ink', 'toner', 'canon printer'],
    type: 'expense', category: 'Equipment', subcategory: 'Printer' },
  { keywords: ['camera', 'matterport', 'tripod', 'drone'],
    type: 'expense', category: 'Equipment', subcategory: 'Camera' },
  { keywords: ['lockbox', 'supra', 'sentri'],
    type: 'expense', category: 'Equipment', subcategory: 'Lockboxes' },

  // Auto/Insurance
  { keywords: ['gas', 'shell', 'chevron', 'exxon', 'mobil', 'arco', 'circle k fuel', 'costco gas', 'bp ', 'fuel'],
    type: 'expense', category: 'Auto/Insurance', subcategory: 'Gas' },
  { keywords: ['car wash'],
    type: 'expense', category: 'Auto/Insurance' },
  { keywords: ['e&o', 'errors and omissions', 'liability insurance', 'insurance premium'],
    type: 'expense', category: 'Auto/Insurance', subcategory: 'E&O insurance' },
  { keywords: ['car payment', 'auto loan', 'auto lease'],
    type: 'expense', category: 'Auto/Insurance', subcategory: 'Car payment' },
  { keywords: ['mileage', 'uber', 'lyft'],
    type: 'expense', category: 'Auto/Insurance' },

  // Professional Services
  { keywords: ['cpa', 'tax prep', 'h&r block', 'turbotax', 'accountant', 'bookkeep'],
    type: 'expense', category: 'Professional Services', subcategory: 'CPA' },
  { keywords: ['attorney', 'lawyer', 'legal fee'],
    type: 'expense', category: 'Professional Services', subcategory: 'Attorney' },
  { keywords: ['photographer', 'photography', 'videograph', 'virtual tour', 'drone shot'],
    type: 'expense', category: 'Professional Services', subcategory: 'Photographer' },
  { keywords: ['stager', 'staging'],
    type: 'expense', category: 'Professional Services', subcategory: 'Staging' },

  // Supplies
  { keywords: ['office depot', 'staples', 'office supplies', 'paper', 'ink cartridge'],
    type: 'expense', category: 'Supplies', subcategory: 'Printing' },
  { keywords: ['usps', 'stamps', 'postage', 'fedex', 'ups store'],
    type: 'expense', category: 'Supplies', subcategory: 'Postage' },
  { keywords: ['closing gift', 'gift card', 'gift basket', 'housewarming'],
    type: 'expense', category: 'Supplies', subcategory: 'Closing gifts' },

  // Other Income
  { keywords: ['profit share', 'kw profit'],
    type: 'other_income', category: 'Profit Share' },
  { keywords: ['interest income', 'interest earned', 'savings interest'],
    type: 'other_income', category: 'Interest' },

  // Other Expenses
  { keywords: ['income tax', 'estimated tax', 'irs ', 'federal tax', 'state tax', 'ador'],
    type: 'other_expense', category: 'Income Tax' },
];

export function categorize(description) {
  if (!description) return null;
  const lower = description.toLowerCase();
  for (const rule of RULES) {
    for (const kw of rule.keywords) {
      if (lower.includes(kw.toLowerCase())) {
        return {
          transaction_type: rule.type,
          mrea_category: rule.category,
          subcategory: rule.subcategory || null,
          confidence: 'auto',
        };
      }
    }
  }
  return null;
}

export function categorizeTransactions(rows) {
  return rows.map((row) => {
    const match = categorize(row.description);
    return {
      ...row,
      transaction_type: match?.transaction_type || 'expense',
      mrea_category: match?.mrea_category || '',
      subcategory: match?.subcategory || '',
      confidence: match ? 'auto' : 'unmatched',
    };
  });
}
