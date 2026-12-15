/* Copy and structure for the pages served by server.mjs. English only for the first release. */

export const services = {
  'construction-partnerships': {
    title: 'Construction Partnerships',
    kind: 'Core service',
    summary: 'Participate in construction projects, from defining the opportunity to agreeing how a partnership could work.',
    intro: 'Explore ways to participate in construction projects, from defining the opportunity to discussing how a partnership could work.',
    details: 'Tell us where your project stands, what you want to achieve, and the role you want to play. We can start by discussing the opportunity, your priorities, and how each party might contribute.',
    who: 'Investors and investment companies looking to take part in construction projects, and individuals with a project of their own.',
    steps: [
      ['Share the opportunity', 'Tell us about the project, its stage, and what you are looking for.'],
      ['Discuss the fit', 'We talk through your priorities, the role you want to play, and how each party could contribute.'],
      ['Agree the next step', 'Together we decide what to explore next and who should be involved.'],
    ],
    share: ['The project and where it is located', 'Its current stage', 'The type of participation you have in mind', 'Timing and any constraints'],
    action: 'Discuss a Construction Partnership',
    prompt: 'Project stage, goals, and the type of participation you have in mind',
  },
  'business-development': {
    title: 'Business Development',
    kind: 'Core service',
    summary: 'Identify growth opportunities, build new partnerships, and develop your next business initiative.',
    intro: 'Identify growth opportunities, build new partnerships, and develop your next business initiative.',
    details: 'Share your company’s priorities and the opportunities you are exploring. We can discuss the relationships, resources, and decisions that would help you move forward.',
    who: 'Companies and investment companies with a growth goal, a new initiative, or a partnership they want to build.',
    steps: [
      ['Share your goal', 'Tell us about your company and what you want to achieve.'],
      ['Explore the options', 'We discuss the partnerships, opportunities, and decisions that could move you forward.'],
      ['Agree the next step', 'We settle on what to pursue first and who needs to be involved.'],
    ],
    share: ['Your company and its sector', 'The goal or initiative you are working on', 'The kind of support you are looking for', 'Timing and any constraints'],
    action: 'Discuss Your Business Goals',
    prompt: 'Your company, growth goals, and what support you’re looking for',
  },
  'building-materials': {
    title: 'Building Materials',
    kind: 'Core service',
    summary: 'Start a sourcing inquiry shaped by the specifications and timing of your project.',
    intro: 'Start a sourcing inquiry for building materials shaped by the specifications and timing of your project.',
    details: 'Share the materials you need, the specifications and quantities you already know, and the delivery requirements for the project.',
    who: 'Construction projects and the companies behind them that need materials sourced to a specification and a schedule.',
    steps: [
      ['Share what you need', 'Send the materials, specifications, and quantities you already know.'],
      ['Confirm the details', 'We go through delivery requirements and anything that still needs to be defined.'],
      ['Receive a quote', 'We come back with a response to your sourcing inquiry.'],
    ],
    share: ['The materials you need', 'Specifications and quantities, where known', 'Delivery location and timing', 'Any standards or certificates required'],
    action: 'Request a Materials Quote',
    prompt: 'Material specifications, quantities, and delivery requirements',
  },
  marketing: {
    title: 'Marketing',
    kind: 'Also available',
    summary: 'Position your project or company for the people you want to reach.',
    intro: 'Position your project or company for the people you want to reach.',
    details: 'Share what you are promoting and who you want to reach. We can discuss how positioning and market-facing support could sit alongside your project or business plans.',
    who: 'Projects and companies that want to be understood by investors, partners, or customers.',
    steps: [
      ['Share what you are promoting', 'Tell us about the project or company and its audience.'],
      ['Shape the message', 'We discuss how it should be positioned and where it needs to be seen.'],
      ['Agree the next step', 'We decide what to prepare first.'],
    ],
    share: ['What you are promoting', 'Who you want to reach', 'Your goals and timing', 'Any material you already have'],
    action: 'Discuss Marketing Support',
    prompt: 'What you are promoting, who you want to reach, and your goals',
  },
};

export const referralTopics = [
  { slug: 'financing', title: 'Financing', text: 'An introduction to a financing partner. Approval decisions rest with the partner.' },
  { slug: 'visa', title: 'Visa', text: 'An introduction to a partner who can advise on visa and immigration routes, for companies or individuals.' },
  { slug: 'company-setup', title: 'Company setup', text: 'An introduction to a partner who supports forming and registering a company.' },
  { slug: 'legal', title: 'Legal', text: 'An introduction to a legal partner for questions connected to your project or company.' },
];

export const referralNote = 'Zenith Holding makes the introduction. The partner reviews your request and provides the service.';

export const inquiryOptions = {
  general: { title: 'General inquiry', prompt: 'Tell us a little about what you need' },
  ...Object.fromEntries(Object.entries(services).map(([slug, { title, prompt }]) => [slug, { title, prompt }])),
  'partner-referrals': { title: 'Partner Referrals', prompt: 'Tell us what kind of introduction would help' },
};

/* Menu entries: the key picks the label (ui.shared.menu), the path is where it goes. */
export const menuLinks = [
  ['home', '/'],
  ['services', '/services'],
  ['partnerReferrals', '/services/partner-referrals'],
  ['about', '/about'],
  ['contact', '/contact'],
  ['language', '/?language'],
];

/* Interface copy for the inner pages in English. Its shape is the shape of docs/inner-page-locales.json: i18n.mjs lays a
   language over it, so anything a translation leaves out falls back to these words. Plain text only; render.mjs escapes it. */
export const ui = {
  shared: {
    skipToContent: 'Skip to content',
    logoHome: 'Zenith Holding, home',
    footerNavigation: 'Footer navigation',
    menu: { home: 'Home', services: 'Services', partnerReferrals: 'Partner Referrals', about: 'About', contact: 'Contact', language: 'Language', open: 'Open menu', close: 'Close menu', closeButton: 'Close' },
    actions: { discussProject: 'Discuss a Project', exploreServices: 'Explore Services' },
    copyright: '© Zenith Holding',
  },
  meta: {
    defaultDescription: 'Construction partnerships, business development, and building materials for investors and investment companies.',
    directoryDescription: 'Construction partnerships, business development, building materials, marketing, and partner referrals.',
    referralsDescription: 'Introductions to partners for financing, visa, company setup, and legal support.',
    completeTitle: 'Demo Complete',
  },
  directory: {
    title: 'What we do',
    lead: 'Construction partnerships, business development, and building materials are our core services. Marketing and partner referrals complete the picture.',
    coreTitle: 'Core services',
    coreText: 'Three ways to start with Zenith Holding.',
    extraTitle: 'Also available',
    extraText: 'Support that sits alongside a project or a business plan.',
    finalTitle: 'Not sure where to start?',
    finalText: 'Tell us a little about your project or goal and we will point you to the right place.',
  },
  servicePage: {
    coreService: 'Core service',
    allServices: 'All services',
    startConversation: 'Start a conversation',
    howItWorks: 'How it works',
    whatToShare: 'What to share',
    moreServices: 'More services',
    readyToStart: 'Ready to start?',
  },
  partnerReferrals: {
    title: 'Partner Referrals',
    lead: 'We help connect you with a partner who can review your request and provide the service.',
    responsibility: referralNote,
    nextStep: 'Choose the topic that fits, share a short description of what you need, and we will discuss the referral with you.',
    badge: 'Referral',
    requestAction: 'Request an Introduction',
    otherTitle: 'Need something else?',
    otherText: 'Tell us what kind of introduction would help.',
    prompt: 'Tell us what kind of introduction would help',
  },
  about: {
    title: 'About Zenith Holding',
    lead: 'Bringing construction partnerships, business development, and building materials into one place.',
    audienceTitle: 'Who we work with',
    audienceText: 'We work with investors, investment companies, and individuals looking to take a construction or business initiative forward.',
    processTitle: 'How we work',
    finalTitle: 'See what we do',
    finalText: 'Explore the services, or tell us about your project.',
    steps: [
      ['Start with your goal', 'Every conversation begins with what you want to achieve and where you are today.'],
      ['Find the right path', 'We match your goal to a service, or to a partner who is better placed to help.'],
      ['Keep it clear', 'You know who is doing what, and what the next step is.'],
    ],
  },
  contact: {
    title: 'Contact Zenith Holding',
    lead: 'Tell us about your project, your goals, or the service you’re looking for.',
    pathsTitle: 'Start with an inquiry',
    pathsText: 'Choose a service if you know what you need, or send a general inquiry.',
  },
  inquiry: {
    title: 'Discuss a project',
    eyebrow: 'Inquiry',
    lead: 'Tell us a little about your project or the support you need.',
    demoNote: 'This draft lets you try the inquiry form. Submissions are discarded.',
    serviceLabel: 'Service',
    referralTopicLabel: 'Referral topic (optional)',
    selectTopic: 'Select a topic',
    name: 'Name',
    email: 'Email',
    message: 'What would you like to discuss?',
    submit: 'Try the inquiry form',
    generalTitle: 'General inquiry',
    generalPrompt: 'Tell us a little about what you need',
    completeTitle: 'Inquiry demo complete',
    completeText: 'The form passed validation. Your information was discarded.',
    backToServices: 'Back to Services',
  },
  notFound: { title: 'Page not found', lead: 'Check the address or return to the services.' },
  errors: {
    unsupportedTitle: 'Unsupported form',
    unsupportedMessage: 'Use the inquiry form to submit this request.',
    tooLargeTitle: 'Inquiry too large',
    tooLargeMessage: 'Shorten your message and try again.',
    invalidTitle: 'Check your inquiry',
    invalidMessage: 'Enter your name, a valid email address, and a message between 10 and 2,000 characters.',
    methodNotAllowed: 'Method not allowed',
    pageLoadFailed: 'The page could not be loaded.',
  },
};
