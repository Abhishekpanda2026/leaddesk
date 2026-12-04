export type StoryLanguage = 'hinglish' | 'english';

export interface StorySceneMeta {
  id: string;
  stepNumber: number;
  durationMs: number;
  title: Record<StoryLanguage, string>;
  caption: Record<StoryLanguage, string>;
}

export const STORY_SAMPLE_DATA = {
  instituteName: 'Success Point Classes',
  courseName: 'NEET 2027 Batch',
  studentName: 'Rahul Sharma',
  studentSecondName: 'Priya Das',
  maskedPhone: '98XXXXXX10',
  maskedPhoneSecond: '97XXXXXX42',
} as const;

export const STORY_SCENES: StorySceneMeta[] = [
  {
    id: 'scene-0',
    stepNumber: 1,
    durationMs: 6000,
    title: {
      hinglish: 'Asli Problem',
      english: 'The Problem',
    },
    caption: {
      hinglish:
        'Ads par paisa lagta hai, par kai enquiry time par call nahi hoti aur student kisi aur ke paas chala jata hai.',
      english:
        'You spend money on ads, but many enquiries are not called on time and students join another institute.',
    },
  },
  {
    id: 'scene-1',
    stepNumber: 2,
    durationMs: 5000,
    title: {
      hinglish: 'Student Ad Dekhta Hai',
      english: 'Student Sees Your Ad',
    },
    caption: {
      hinglish: 'Student ko aapka ad dikhta hai.',
      english: 'A student sees your coaching ad on their phone.',
    },
  },
  {
    id: 'scene-2',
    stepNumber: 3,
    durationMs: 4000,
    title: {
      hinglish: 'Ad Par Click',
      english: 'Click Goes to Your Page',
    },
    caption: {
      hinglish:
        'Ad par click karte hi student aapke landing page par pahunchta hai.',
      english: 'With one tap on the ad, the student lands on your enquiry page.',
    },
  },
  {
    id: 'scene-3',
    stepNumber: 4,
    durationMs: 6000,
    title: {
      hinglish: 'Form Bhara Jata Hai',
      english: 'Student Fills the Form',
    },
    caption: {
      hinglish: 'Student apna naam, number aur course bharta hai.',
      english: 'The student enters their name, phone number, and course.',
    },
  },
  {
    id: 'scene-4',
    stepNumber: 5,
    durationMs: 5000,
    title: {
      hinglish: '0 Seconds Mein LeadDesk',
      english: 'Lead Reaches LeadDesk Instantly',
    },
    caption: {
      hinglish:
        'Details turant LeadDesk mein aa jati hain. Koi form kholna nahi, koi Excel nahi.',
      english:
        'Details reach LeadDesk in 0 seconds. No downloading sheets, no Excel.',
    },
  },
  {
    id: 'scene-5',
    stepNumber: 6,
    durationMs: 6000,
    title: {
      hinglish: 'Owner Ko WhatsApp Alert',
      english: 'Owner Gets WhatsApp Alert',
    },
    caption: {
      hinglish: 'Owner ke WhatsApp par usi second alert aata hai.',
      english: 'The owner receives an instant WhatsApp alert the same second.',
    },
  },
  {
    id: 'scene-6',
    stepNumber: 7,
    durationMs: 4000,
    title: {
      hinglish: 'Student Ko Auto-Reply',
      english: 'Student Gets Auto Reply',
    },
    caption: {
      hinglish:
        'Student ko bhi automatic reply jata hai, isse wo kisi aur ke paas nahi jata.',
      english:
        'The student gets an automatic welcome reply right away so they stay engaged.',
    },
  },
  {
    id: 'scene-7',
    stepNumber: 8,
    durationMs: 6000,
    title: {
      hinglish: 'Sab Kuch Ek Dashboard Mein',
      english: 'Dashboard Shows Everything',
    },
    caption: {
      hinglish:
        'Saari leads ek hi dashboard mein, naam, number, source aur status ke saath.',
      english:
        'Every lead in one clean dashboard with name, phone, source, and status.',
    },
  },
  {
    id: 'scene-8',
    stepNumber: 9,
    durationMs: 5000,
    title: {
      hinglish: 'One-Tap Call',
      english: 'One-Tap Call',
    },
    caption: {
      hinglish: "Ek tap mein call. Status apne aap 'Called' ho jata hai.",
      english:
        "Call in one tap. The lead status automatically updates to 'Called'.",
    },
  },
  {
    id: 'scene-9',
    stepNumber: 10,
    durationMs: 5000,
    title: {
      hinglish: 'WhatsApp Follow-up',
      english: 'WhatsApp Follow-up',
    },
    caption: {
      hinglish: 'Ek tap mein WhatsApp par follow-up message.',
      english: 'Send a ready-to-go WhatsApp follow-up message in one tap.',
    },
  },
  {
    id: 'scene-10',
    stepNumber: 11,
    durationMs: 6000,
    title: {
      hinglish: 'New Se Admitted Tak',
      english: 'Track the Journey',
    },
    caption: {
      hinglish:
        'Har student ka status dikhta hai: New se Admitted tak. Kaun pending hai, sab pata hai.',
      english:
        'Track every student from New to Admitted. Always know who is pending.',
    },
  },
  {
    id: 'scene-11',
    stepNumber: 12,
    durationMs: 5000,
    title: {
      hinglish: 'Koi Lead Miss Nahi',
      english: 'Nothing Gets Missed',
    },
    caption: {
      hinglish:
        'Agar koi lead call nahi hui, to owner ko reminder aa jata hai.',
      english:
        'If any enquiry sits uncalled for 20 minutes, the owner gets a reminder.',
    },
  },
  {
    id: 'scene-12',
    stepNumber: 13,
    durationMs: 6000,
    title: {
      hinglish: 'Weekly Report',
      english: 'Weekly Report',
    },
    caption: {
      hinglish:
        'Har hafte report: kitni leads aayi, kitni call hui, aur kaun sa ad kaam kar raha hai.',
      english:
        'Weekly report: total leads, calls made, admissions, and which ad works best.',
    },
  },
  {
    id: 'scene-13',
    stepNumber: 14,
    durationMs: 7000,
    title: {
      hinglish: 'LeadDesk Ke 5 Fayde',
      english: '5 Key Benefits',
    },
    caption: {
      hinglish: 'Isse aapki mehnat kam hogi aur admission zyada honge.',
      english: 'Less manual effort for your team and more student admissions.',
    },
  },
  {
    id: 'scene-14',
    stepNumber: 15,
    durationMs: 0,
    title: {
      hinglish: 'Aapki Baari',
      english: 'Your Turn',
    },
    caption: {
      hinglish:
        'Apne institute ke numbers daal kar dekhein kitni enquiries bach sakti hain, aur abhi test lead try karein.',
      english:
        'Enter your institute numbers to estimate missed enquiries and try a live test lead now.',
    },
  },
];

export const STORY_UI_COPY = {
  heroTitle: 'Watch how LeadDesk works (70 sec)',
  heroSubtitle:
    'Dekhein kaise ad enquiry se admission tak sab kuch aapke phone par 0 seconds mein manage hota hai.',
  heroButton: 'Play 70-sec story',
  replayButton: 'Replay story',
  publicTitle: 'LeadDesk Story',
  publicSubtitle: 'See how coaching institutes turn ad enquiries into admissions in 70 seconds',
  publicBottomCta: 'Get free demo login',
  controls: {
    play: 'Play',
    pause: 'Pause',
    replay: 'Replay',
    skip: 'Skip',
    previous: 'Previous',
    next: 'Next',
    close: 'Close',
    hinglish: 'Hinglish',
    english: 'English',
  },
  benefits: [
    'Koi enquiry miss nahi hogi',
    'Student ko turant jawab',
    'Staff ka kaam owner ko dikhta hai',
    'Pata chalega kaun sa ad paisa kama raha hai',
    'Sab kuch WhatsApp aur phone par, koi training nahi',
  ],
  calculator: {
    title: 'Savings Calculator',
    badge: 'Estimate based on your inputs',
    monthlySpendLabel: 'Monthly ad spend (₹)',
    enquiriesLabel: 'Enquiries per month',
    lostPercentLabel: 'Enquiries never followed up properly (%)',
    avgFeeLabel: 'Average fee per admission (₹)',
    admissionRateLabel: 'Admission rate from properly followed leads (%)',
    outputs: {
      lostEnquiries: 'Enquiries currently lost / month',
      extraAdmissions: 'Extra admissions if followed up',
      extraRevenue: 'Extra monthly revenue',
      wastedSpend: 'Ad spend wasted / month',
    },
    assumptionsNote:
      'Assumptions: LeadDesk helps recover 50% of currently missed enquiries (extraAdmissions = lost × admissionRate × 0.5). Figures are estimates based on your inputs, not guaranteed results.',
  },
  ctas: {
    sendTestLead: 'Send a test lead to my WhatsApp',
    sendingTestLead: 'Sending test lead...',
    getFreeDemo: 'Get free demo login',
    exploreDashboard: 'Explore the dashboard',
    talkOnWhatsApp: 'Talk to us on WhatsApp',
    whatsAppPrefill:
      'Hi LeadDesk team, I just watched the LeadDesk Story and want to set up my coaching institute.',
  },
} as const;
