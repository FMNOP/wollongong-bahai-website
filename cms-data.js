/* ==========================================================================
   BAHÁ'Í COMMUNITY OF WOLLONGONG — CMS DEFAULT DATA & STORAGE ENGINE
   Persists edits, media, events, custom sections, newsletter issues, theme
   settings, and form submissions in browser localStorage (with in-memory
   fallback when storage is unavailable).
   ========================================================================== */

(function (window) {
  'use strict';

  var STORAGE_KEY = 'wollongong_bahai_cms_v2';
  var SUBMISSIONS_KEY = 'wollongong_bahai_submissions_v2';
  var SESSION_KEY = 'wollongong_bahai_admin_session_v2';

  var DEFAULT_DATA = {
    schemaVersion: 2,
    brand: {
      siteTitle: 'Bahá’í Community of Wollongong',
      regionSubtitle: 'Australian Bahá’í Community • Illawarra Region',
      showEmblem: true,
      emblem: 'nine-star', // 'nine-star' | 'minimal-star' | 'ringstone-geo' | 'custom'
      customLogoSrc: '',
      footerTagline: 'A welcoming community serving Greater Wollongong and the Illawarra, working alongside friends and neighbours to build unity and contribute to the betterment of society.',
      acknowledgement: 'We respectfully acknowledge the Dharawal people as the Traditional Custodians of the land on which our Wollongong community gathers, and pay our respects to Elders past and present.'
    },
    footer: {
      colExploreTitle: 'Explore',
      colConnectTitle: 'Connect',
      colNationalTitle: 'National Enquiries',
      nationalOfficeLabel: 'Australian Bahá’í Community',
      nationalNote: 'Site mock-up aligned with national branding. Local photos require subject consent.',
      copyrightText: 'Static Mock-up'
    },
    theme: {
      primary: '#0D4A82',
      accent: '#9E3A46',
      gold: '#C59B43',
      bg: '#FAF9F5',
      surface: '#FFFFFF',
      surfaceTint: '#F1F5F8',
      text: '#1C252C',
      fontPreset: 'lora-jakarta', // 'lora-jakarta' | 'georgia-system' | 'palatino-clean'
      radiusBase: 10
    },
    notice: {
      enabled: false,
      mode: 'banner', // 'banner' | 'archive'
      tone: 'primary', // 'primary' | 'gold' | 'crimson'
      bannerText: '<strong>Mock-up Preview:</strong> This pared-down static site mock-up aligns with the national Australian Bahá’í brand. Local photos and social links are placeholders pending approval.',
      bannerLinkLabel: 'Visit bahai.org.au',
      bannerLinkUrl: 'https://www.bahai.org.au',
      archiveBadge: 'Site Notice • Archived',
      archiveTitle: 'This Wollongong Bahá’í website is currently not updated',
      archiveBody: 'While our local community focuses its energy on neighbourhood activities and live communication channels, please connect with us through the national Australian Bahá’í website or our local social groups below.'
    },
    adminSettings: {
      showReviewerHint: true,
      users: [
        { username: 'admin', password: 'wollongong', displayName: 'Site Admin' },
        { username: 'fazel', password: 'wollongong', displayName: 'Fazel (Admin)' },
        { username: 'meiling', password: 'wollongong', displayName: 'Mei Ling (Admin)' }
      ]
    },
    navigation: [
      { id: 'nav-home', label: 'Home', href: 'index.html#home', visible: true, style: 'link', badge: '' },
      { id: 'nav-about', label: 'About', href: 'index.html#about', visible: true, style: 'link', badge: '' },
      { id: 'nav-involved', label: 'Get Involved', href: 'index.html#get-involved', visible: true, style: 'link', badge: '' },
      { id: 'nav-contact', label: 'Contact', href: 'index.html#contact', visible: true, style: 'link', badge: '' },
      { id: 'nav-events', label: 'Events', href: 'events.html', visible: true, style: 'subsite', badge: '' },
      { id: 'nav-newsletter', label: 'Newsletter', href: 'newsletter.html', visible: true, style: 'newsletter', badge: '' }
    ],
    socials: {
      facebook: {
        label: 'Facebook',
        handle: 'Wollongong Bahá’í Community (Placeholder)',
        url: '#facebook-placeholder',
        description: 'Community updates, invitations & local gatherings'
      },
      instagram: {
        label: 'Instagram',
        handle: '@wollongongbahai (Placeholder)',
        url: '#instagram-placeholder',
        description: 'Photos, reflections & youth highlights'
      },
      whatsapp: {
        label: 'WhatsApp Community Group',
        handle: 'Illawarra Updates (Placeholder)',
        url: '#whatsapp-placeholder',
        description: 'Request access via the sign-up form below'
      },
      nationalSite: {
        label: 'Australian Bahá’í Community',
        handle: 'bahai.org.au',
        url: 'https://www.bahai.org.au',
        description: 'National news, writings & Bahá’í House of Worship'
      }
    },
    media: {
      hero: {
        type: 'placeholder',
        src: '',
        placeholderScene: 'harbour',
        placeholderTitle: 'Wollongong Harbour & Escarpment',
        placeholderSubtitle: 'Replace with a local community photo taken with subject consent',
        caption: 'Placeholder: Local Wollongong photography to be added following subject consent.',
        alt: 'Placeholder for Wollongong Harbour and Illawarra escarpment local photograph',
        consentVerified: false,
        consentNote: 'Subject consent required prior to publishing local photography.'
      },
      aboutSplit: {
        type: 'placeholder',
        src: '',
        placeholderScene: 'gathering',
        placeholderTitle: 'Illawarra Community Gathering',
        placeholderSubtitle: 'Local friends & families sharing hospitality',
        caption: 'Placeholder: Warm Wollongong hospitality & devotional space.',
        alt: 'Placeholder for local Wollongong community gathering',
        consentVerified: false,
        consentNote: 'Obtain written or verbal consent from identifiable participants.'
      },
      actDevotional: {
        type: 'placeholder',
        src: '',
        placeholderScene: 'gathering',
        placeholderTitle: 'Devotional Gathering',
        placeholderSubtitle: 'Local home or community hall in Greater Wollongong',
        caption: 'Placeholder: Peaceful prayer & music gathering photo.',
        alt: 'Placeholder for devotional gathering in Wollongong',
        consentVerified: false,
        consentNote: 'Subject consent required.'
      },
      actChildren: {
        type: 'placeholder',
        src: '',
        placeholderScene: 'children',
        placeholderTitle: 'Children’s Virtues Class',
        placeholderSubtitle: 'Illawarra families learning kindness & unity',
        caption: 'Placeholder: Creative craft or nature activity (parent/guardian consent essential).',
        alt: 'Placeholder for children’s class photo',
        consentVerified: false,
        consentNote: 'Written parent/guardian consent required in line with Child Safe policies.'
      },
      actYouth: {
        type: 'placeholder',
        src: '',
        placeholderScene: 'youth',
        placeholderTitle: 'Junior Youth Empowerment',
        placeholderSubtitle: 'Service projects across the Illawarra',
        caption: 'Placeholder: Local youth serving their neighbourhood.',
        alt: 'Placeholder for junior youth group photo',
        consentVerified: false,
        consentNote: 'Parent/guardian consent required.'
      },
      actStudy: {
        type: 'placeholder',
        src: '',
        placeholderScene: 'study',
        placeholderTitle: 'Neighbourhood Study Circle',
        placeholderSubtitle: 'Friendly conversation around shared principles',
        caption: 'Placeholder: Small-group reflection & study circle.',
        alt: 'Placeholder for study circle photo',
        consentVerified: false,
        consentNote: 'Subject consent required.'
      },
      nlAutumn: {
        type: 'placeholder',
        src: '',
        placeholderScene: 'newsletter',
        placeholderTitle: 'Autumn 2026 Issue Cover',
        placeholderSubtitle: 'Illawarra Escarpment • Issue 01',
        caption: 'Placeholder: Seasonal Wollongong cover image for Autumn 2026.',
        alt: 'Placeholder for Autumn 2026 newsletter cover',
        consentVerified: false,
        consentNote: 'Use consented local photo or landscape.'
      },
      nlWinter: {
        type: 'placeholder',
        src: '',
        placeholderScene: 'harbour',
        placeholderTitle: 'Winter 2026 Issue Cover',
        placeholderSubtitle: 'North Beach & Lighthouse • Draft Preview',
        caption: 'Placeholder: Seasonal Wollongong cover image for Winter 2026.',
        alt: 'Placeholder for Winter 2026 newsletter cover',
        consentVerified: false,
        consentNote: 'Use consented local photo or landscape.'
      },
      nlSummer: {
        type: 'placeholder',
        src: '',
        placeholderScene: 'gathering',
        placeholderTitle: 'Year-in-Review Special Cover',
        placeholderSubtitle: 'Summer 2025–26 Archive Sample',
        caption: 'Placeholder: Community gathering archive photo.',
        alt: 'Placeholder for Summer newsletter cover',
        consentVerified: false,
        consentNote: 'Use consented local photo or landscape.'
      }
    },
    homeSectionsOrder: ['hero', 'about', 'activities', 'quote', 'getInvolved', 'contact'],
    sectionsMeta: {
      hero: { label: 'Welcome', visible: true, theme: 'alabaster' },
      about: { label: 'About Us', visible: true, theme: 'white' },
      activities: { label: 'Local Activities', visible: true, theme: 'coastal' },
      quote: { label: 'Featured Quote', visible: true, theme: 'alabaster' },
      getInvolved: { label: 'Get Involved', visible: true, theme: 'alabaster' },
      contact: { label: 'Contact Us', visible: true, theme: 'white' }
    },
    hero: {
      eyebrow: 'Welcome to Wollongong',
      title: 'Building a welcoming community rooted in unity and service',
      lead: 'We are neighbours, families, and friends across Greater Wollongong and the Illawarra inspired by the teachings of Bahá’u’lláh—working together for spiritual upliftment, friendship, and the well-being of our local community.',
      primaryCtaText: 'Get Involved',
      primaryCtaHref: '#get-involved',
      secondaryCtaText: 'Contact Us',
      secondaryCtaHref: '#contact',
      quotes: [
        {
          text: '“The earth is but one country, and mankind its citizens.”',
          author: 'Bahá’u’lláh'
        },
        {
          text: '“So powerful is the light of unity that it can illuminate the whole earth.”',
          author: 'Bahá’u’lláh'
        },
        {
          text: '“Be anxiously concerned with the needs of the age ye live in, and centre your deliberations on its exigencies and requirements.”',
          author: 'Bahá’u’lláh'
        }
      ]
    },
    about: {
      eyebrow: 'About Our Community',
      title: 'A simple, welcoming presence in the Illawarra',
      subtitle: 'Guided by the oneness of humanity, the Bahá’í Community of Wollongong welcomes people of all backgrounds to join open conversations, prayerful gatherings, and acts of local service.',
      splitTitle: 'Aligned with the Australian Bahá’í Community',
      splitBody: 'From the coastal suburbs of Thirroul and Corrimal to central Wollongong, Figtree, and Dapto, local Bahá’ís gather in homes and neighbourhood spaces to nurture meaningful friendships. As part of the national Australian Bahá’í Community, our efforts reflect the same spirit of dignity, inclusivity, and community building found across the country.',
      splitCtaText: 'Visit National Website (bahai.org.au)',
      splitCtaHref: 'https://www.bahai.org.au',
      alignmentText: 'Consistent with the national Australian Bahá’í visual identity, this pared-down site keeps essential local information easy to find without overwhelming small volunteer teams.',
      alignmentCtaText: 'Preview Quarterly Newsletter',
      principles: [
        {
          id: 'p-1',
          title: 'Oneness of Humanity',
          description: 'We believe every person belongs to one human family. Our gatherings embrace diversity across cultures, ages, and backgrounds.'
        },
        {
          id: 'p-2',
          title: 'Service & Learning',
          description: 'Spiritual growth finds expression in practical service—supporting children, empowering youth, and caring for our neighbourhoods.'
        },
        {
          id: 'p-3',
          title: 'Open to All',
          description: 'You do not need to be a Bahá’í to attend any local devotional gathering, class, or study conversation. Everyone is warmly welcome.'
        }
      ]
    },
    activities: {
      eyebrow: 'What We Do Locally',
      title: 'Community-building activities in Greater Wollongong',
      subtitle: 'Rather than a busy blog, our focus is on simple, recurring grassroots gatherings open to neighbours and friends.',
      items: [
        {
          id: 'act-1',
          badge: 'All Ages',
          title: 'Devotional Gatherings',
          description: 'Informal gatherings in local homes featuring prayers, sacred readings from many traditions, music, and friendly conversation over tea.',
          scheduleHeading: 'Scheduled Gatherings',
          specificBtnText: 'View Devotional Gatherings',
          allEventsBtnText: 'All Events',
          meta: 'Hosted across Wollongong — Enquire for upcoming dates',
          mediaKey: 'actDevotional'
        },
        {
          id: 'act-2',
          badge: 'Ages 5–10',
          title: 'Children’s Classes',
          description: 'Engaging lessons using stories, songs, and cooperative games to nurture spiritual qualities like kindness, honesty, and generosity.',
          scheduleHeading: 'Scheduled Classes',
          specificBtnText: 'View Children’s Classes',
          allEventsBtnText: 'All Events',
          meta: 'Family-friendly — Child Safe environments',
          mediaKey: 'actChildren'
        },
        {
          id: 'act-3',
          badge: 'Ages 11–14',
          title: 'Junior Youth Group',
          description: 'Helping young people strengthen their sense of purpose, build lasting friendships, and plan meaningful service projects in the Illawarra.',
          scheduleHeading: 'Scheduled Sessions',
          specificBtnText: 'View Junior Youth Group',
          allEventsBtnText: 'All Events',
          meta: 'Creative discussion & neighbourhood service — Enquire for dates',
          mediaKey: 'actYouth'
        },
        {
          id: 'act-4',
          badge: 'Youth & Adults',
          title: 'Study Circles',
          description: 'Collaborative small groups reflecting on spiritual concepts and practical ways to contribute to a more united, peaceful community.',
          scheduleHeading: 'Scheduled Groups',
          specificBtnText: 'View Study Circles',
          allEventsBtnText: 'All Events',
          meta: 'Flexible local times — Enquire for dates',
          mediaKey: 'actStudy'
        }
      ]
    },
    events: {
      eyebrow: 'Sub-Site • Events & Gatherings',
      title: 'Wollongong Bahá’í Events',
      subtitle: 'Upcoming devotional gatherings, children’s classes, youth sessions, and 19-day community reflections across Greater Wollongong and the Illawarra.',
      scheduleNote: 'Details shown below are sample placeholders. Log in via Admin Login to add, edit, or remove local gatherings and choose weekly, bi-weekly, or every 19 days schedules.',
      items: [
        {
          id: 'evt-sample-1',
          activityId: 'act-1',
          title: 'Sunday Morning Devotional',
          date: '2026-12-27',
          time: '10:00 AM',
          recurrence: 'weekly', // 'once' | 'weekly' | 'biweekly' | 'nineteen-days'
          location: 'Keiraville, Wollongong (Placeholder)',
          host: 'Local Host Family (Placeholder)',
          notes: 'Informal prayers, readings from diverse traditions, and morning tea. Please enquire for exact street address.'
        },
        {
          id: 'evt-sample-2',
          activityId: 'act-1',
          title: '19-Day Community Devotional Reflection',
          date: '2026-12-30',
          time: '7:00 PM',
          recurrence: 'nineteen-days',
          location: 'Central Wollongong (Placeholder)',
          host: 'Community Hosts (Placeholder)',
          notes: 'Repeating every 19 days in alignment with the Bahá’í calendar. Open to friends and community members.'
        },
        {
          id: 'evt-sample-3',
          activityId: 'act-2',
          title: 'Illawarra Children’s Virtues Class',
          date: '2027-01-03',
          time: '10:30 AM',
          recurrence: 'biweekly',
          location: 'Figtree Community Venue (Placeholder)',
          host: 'Children’s Class Teachers (Placeholder)',
          notes: 'Stories, songs, and cooperative art activities for ages 5–10. Parent/guardian welcome to stay for tea.'
        }
      ]
    },
    quoteBanner: {
      quote: '“Regard man as a mine rich in gems of inestimable value. Education can, alone, cause it to reveal its treasures, and enable mankind to benefit therefrom.”',
      author: 'Bahá’u’lláh',
      subnote: 'Gleanings from the Writings of Bahá’u’lláh'
    },
    getInvolved: {
      eyebrow: 'Get Involved',
      title: 'Stay connected with local updates',
      subtitle: 'Sign up for WhatsApp community updates and/or our proposed quarterly e-newsletter, or follow our social media placeholder links below.',
      channelsTitle: 'Connect & Follow',
      channelsBody: 'Social channels and WhatsApp updates are our most practical way to share timely invitations with Wollongong neighbours. The Facebook and Instagram links below are placeholders ready for the committee to update.',
      formTitle: 'Sign Up for Updates',
      formSubtitle: 'Choose whichever update channel suits you best. You can update or withdraw your preference at any time.',
      channelsPrompt: 'I would like to receive:',
      optWhatsappTitle: 'WhatsApp Updates',
      optWhatsappSub: 'Local invitations & reminders',
      optNewsletterTitle: 'Quarterly E-Newsletter',
      optNewsletterSub: 'Seasonal digest (when launched)',
      labelName: 'Full Name *',
      labelSuburb: 'Suburb (Optional)',
      labelEmail: 'Email Address *',
      labelPhone: 'WhatsApp Mobile',
      labelInterest: 'Interests (Optional)',
      formSubmitText: 'Join Update List',
      formConsentLabel: 'I consent to the Bahá’í Community of Wollongong using these details solely to share local community updates.'
    },
    contact: {
      eyebrow: 'Contact Us',
      title: 'Reach the Wollongong Bahá’í Community',
      subtitle: 'Have a question about local gatherings, Bahá’í beliefs, or how to visit? Please confirm the local placeholder details below before publishing live.',
      assemblyTitle: 'Local Community Contact',
      labelRegion: 'Region',
      serviceArea: 'Greater Wollongong & the Illawarra, NSW, Australia',
      meetingNote: 'Gatherings are held in homes and local community venues across Wollongong rather than a permanent public centre.',
      labelEmail: 'Local Email',
      localEmail: 'wollongong-placeholder@bahai.org.au',
      localEmailNote: 'Placeholder — please confirm active local email address before going live',
      labelPhone: 'Local Phone',
      localPhone: '(02) 4200 0000',
      localPhoneNote: 'Placeholder — replace with approved community contact number',
      nationalTitle: 'National Australian Bahá’í Secretariat',
      nationalBody: 'For verified national forwarding to the Spiritual Assembly of the Bahá’ís of the City of Greater Wollongong, you may also reach the National Office:',
      nationalEmail: 'secretariat@bahai.org.au',
      nationalPhone: '(02) 9998 9222',
      formTitle: 'Send a Message',
      formSubtitle: 'Send a brief enquiry and it will be logged in the Admin Studio Inbox for review.',
      labelFormName: 'Your Name *',
      labelFormEmail: 'Email Address *',
      labelFormSubject: 'Subject',
      labelFormMessage: 'Message *',
      formSubmitText: 'Send Enquiry'
    },
    customSections: [],
    newsletter: {
      eyebrow: 'Sub-Site • Quarterly E-Newsletter',
      title: 'Wollongong Bahá’í Quarterly',
      subtitle: 'A serene seasonal digest replacing frequent blog posts—bringing together local reflections, community milestones, and upcoming gatherings four times a year.',
      cadenceNote: '<strong>Planning Note (Mock-up):</strong> Per committee decisions, newsletter launch is deferred until volunteer resources are ready. Facebook & Instagram remain primary; this sub-site previews how a quarterly issue archive can work when approved.',
      featuredEyebrow: 'Featured Edition',
      featuredHeading: 'Latest Quarterly Preview',
      archiveHeading: 'Quarterly Archive',
      archiveSubtitle: 'Browse sample seasonal editions. Admins can publish, draft, or create issues anytime.',
      subscribeEyebrow: 'Stay Updated',
      subscribeTitle: 'Receive Future Quarterly Editions',
      subscribeBody: 'Leave your email or WhatsApp number to be notified when the Wollongong quarterly e-newsletter is launched.',
      subscribeButtonText: 'Subscribe',
      issues: [
        {
          id: 'issue-2026-q1',
          issueNumber: 'Issue 01',
          season: 'Autumn 2026',
          publishDate: '2026-04-01',
          status: 'published',
          featured: true,
          mediaKey: 'nlAutumn',
          title: 'Autumn Reflections: Neighbourliness & Quiet Service',
          summary: 'Celebrating seasonal transitions across the Illawarra, welcoming new friends to devotional gatherings, and sharing highlights from our family virtues conversations.',
          quote: '“Let deeds, not words, be your adorning.” — Bahá’u’lláh',
          articles: [
            {
              heading: 'Welcome to Our Quarterly Format',
              body: 'Moving away from irregular blog updates allows our volunteer team to focus on real relationships and share one thoughtful, uplifting reflection each season. Inside each edition you will find local stories, a short quotation for reflection, and clear ways to connect.'
            },
            {
              heading: 'Reflections from Recent Devotionals',
              body: 'Across Greater Wollongong, neighbours have continued opening their living rooms for an hour of quiet prayer, music, and tea. Attendees shared how valuable it feels to pause amidst busy weeks and reflect on themes of hope, gratitude, and unity.'
            },
            {
              heading: 'Looking Ahead to Winter',
              body: 'If you would like to host a devotional gathering, learn more about children’s virtues classes, or simply meet for a coffee and conversation, please reach out through the Contact page or our upcoming WhatsApp updates group.'
            }
          ]
        },
        {
          id: 'issue-2026-q2',
          issueNumber: 'Issue 02',
          season: 'Winter 2026',
          publishDate: '2026-07-01',
          status: 'draft',
          featured: false,
          mediaKey: 'nlWinter',
          title: 'Warmth in Community: Stories of Friendship & Study',
          summary: 'Draft preview showing how committee editors can prepare an upcoming quarterly edition before publishing it to the public archive.',
          quote: '“So powerful is the light of unity that it can illuminate the whole earth.” — Bahá’u’lláh',
          articles: [
            {
              heading: 'Draft Article: Mid-Year Study Circles',
              body: 'Use the Admin Studio Newsletter CMS to replace this draft copy with consented local stories, dates, and reflections before toggling this issue from Draft to Published.'
            },
            {
              heading: 'Volunteer Note on Photography',
              body: 'Before publishing any seasonal edition containing photographs of local Wollongong residents or children, please confirm subject and guardian consent inside the Media editor.'
            }
          ]
        },
        {
          id: 'issue-2025-q4',
          issueNumber: 'Sample Archive',
          season: 'Summer 2025–26',
          publishDate: '2026-01-15',
          status: 'published',
          featured: false,
          mediaKey: 'nlSummer',
          title: 'Year in Review: Gratitude Across the Illawarra',
          summary: 'A sample past edition illustrating how visitors can browse previous quarterly updates inside a clean, searchable archive.',
          quote: '“Blessed is he who preferreth his brother before himself.” — Bahá’u’lláh',
          articles: [
            {
              heading: 'Highlights of Community Life',
              body: 'Over the past year, small groups of friends across Wollongong gathered to celebrate Holy Days, explore themes of spiritual education, and strengthen bonds of cooperation with neighbours of diverse backgrounds.'
            },
            {
              heading: 'Connecting with the National Community',
              body: 'Visitors interested in broader Australian initiatives, public discourse, and visiting the Bahá’í House of Worship in Ingleside, Sydney are warmly invited to explore bahai.org.au.'
            }
          ]
        }
      ]
    }
  };

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function isPlainObject(val) {
    return val !== null && typeof val === 'object' && !Array.isArray(val);
  }

  function deepMerge(target, source) {
    var output = deepClone(target);
    if (!isPlainObject(source)) return output;
    Object.keys(source).forEach(function (key) {
      if (isPlainObject(source[key]) && isPlainObject(output[key])) {
        output[key] = deepMerge(output[key], source[key]);
      } else {
        output[key] = deepClone(source[key]);
      }
    });
    return output;
  }

  function parsePath(pathStr) {
    var parts = [];
    var regex = /([^.[\]]+)|\[(\d+)\]/g;
    var match;
    while ((match = regex.exec(pathStr)) !== null) {
      if (match[1] !== undefined) parts.push(match[1]);
      else if (match[2] !== undefined) parts.push(parseInt(match[2], 10));
    }
    return parts;
  }

  function setByPath(obj, pathStr, value) {
    var parts = parsePath(pathStr);
    if (!parts.length) return;
    var curr = obj;
    for (var i = 0; i < parts.length - 1; i++) {
      var key = parts[i];
      if (curr[key] === undefined || curr[key] === null) {
        curr[key] = typeof parts[i + 1] === 'number' ? [] : {};
      }
      curr = curr[key];
    }
    curr[parts[parts.length - 1]] = value;
  }

  function getByPath(obj, pathStr, fallback) {
    var parts = parsePath(pathStr);
    var curr = obj;
    for (var i = 0; i < parts.length; i++) {
      if (curr === undefined || curr === null) return fallback;
      curr = curr[parts[i]];
    }
    return curr === undefined ? fallback : curr;
  }

  function preserveArrays(merged, parsed) {
    if (parsed.navigation) merged.navigation = parsed.navigation;
    if (parsed.homeSectionsOrder) merged.homeSectionsOrder = parsed.homeSectionsOrder;
    if (parsed.customSections) merged.customSections = parsed.customSections;
    if (parsed.about && Array.isArray(parsed.about.principles)) merged.about.principles = parsed.about.principles;
    if (parsed.activities && Array.isArray(parsed.activities.items)) merged.activities.items = parsed.activities.items;
    if (parsed.events && Array.isArray(parsed.events.items)) merged.events.items = parsed.events.items;
    if (parsed.hero && Array.isArray(parsed.hero.quotes)) merged.hero.quotes = parsed.hero.quotes;
    if (parsed.newsletter && Array.isArray(parsed.newsletter.issues)) merged.newsletter.issues = parsed.newsletter.issues;
    if (parsed.adminSettings && Array.isArray(parsed.adminSettings.users)) merged.adminSettings.users = parsed.adminSettings.users;
    return merged;
  }

  function normalizeData(data) {
    if (!data) return data;
    if (data.sectionsMeta && data.sectionsMeta.hero && data.sectionsMeta.hero.label === 'Hero Welcome') {
      data.sectionsMeta.hero.label = 'Welcome';
    }
    if (data.notice) {
      data.notice.enabled = false;
    }
    if (Array.isArray(data.navigation)) {
      data.navigation.forEach(function (item) {
        if (item) item.badge = '';
      });
    }
    return data;
  }

  var memoryData = null;
  var memorySession = null;
  var memorySubmissions = null;

  var CMSStore = {
    STORAGE_KEY: STORAGE_KEY,
    SUBMISSIONS_KEY: SUBMISSIONS_KEY,

    getDefault: function () {
      return deepClone(DEFAULT_DATA);
    },

    getData: function () {
      if (memoryData) return memoryData;
      // If a baked-in exported snapshot provides initial data, seed from it
      if (window.__INITIAL_CMS_DATA__ && isPlainObject(window.__INITIAL_CMS_DATA__)) {
        try {
          var rawBaked = window.localStorage.getItem(STORAGE_KEY);
          if (!rawBaked) {
            memoryData = normalizeData(preserveArrays(deepMerge(DEFAULT_DATA, window.__INITIAL_CMS_DATA__), window.__INITIAL_CMS_DATA__));
            return memoryData;
          }
        } catch (e) {
          memoryData = normalizeData(preserveArrays(deepMerge(DEFAULT_DATA, window.__INITIAL_CMS_DATA__), window.__INITIAL_CMS_DATA__));
          return memoryData;
        }
      }
      try {
        var raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) {
          memoryData = normalizeData(deepClone(DEFAULT_DATA));
          return memoryData;
        }
        var parsed = JSON.parse(raw);
        memoryData = normalizeData(preserveArrays(deepMerge(DEFAULT_DATA, parsed), parsed));
        return memoryData;
      } catch (e) {
        memoryData = normalizeData(deepClone(DEFAULT_DATA));
        return memoryData;
      }
    },

    saveData: function (nextData) {
      memoryData = nextData;
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextData));
        return { ok: true };
      } catch (e) {
        return {
          ok: false,
          error: e && e.name === 'QuotaExceededError'
            ? 'Browser storage quota exceeded. Try using smaller images or an external image URL.'
            : 'Saved in memory for this session (browser storage is restricted).'
        };
      }
    },

    updatePath: function (pathStr, value) {
      var data = this.getData();
      setByPath(data, pathStr, value);
      return this.saveData(data);
    },

    readPath: function (pathStr, fallback) {
      return getByPath(this.getData(), pathStr, fallback);
    },

    resetData: function () {
      memoryData = deepClone(DEFAULT_DATA);
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch (e) {}
      return memoryData;
    },

    // Auth Session
    getSession: function () {
      if (memorySession) return memorySession;
      try {
        var raw = window.localStorage.getItem(SESSION_KEY) || window.sessionStorage.getItem(SESSION_KEY);
        if (!raw) return null;
        memorySession = JSON.parse(raw);
        return memorySession;
      } catch (e) {
        return memorySession;
      }
    },

    login: function (username, password) {
      var data = this.getData();
      var u = String(username || '').trim().toLowerCase();
      var p = String(password || '');
      var users = (data.adminSettings && Array.isArray(data.adminSettings.users)) ? data.adminSettings.users : DEFAULT_DATA.adminSettings.users;
      var found = users.find(function (acct) {
        return acct.username.toLowerCase() === u && acct.password === p;
      });
      if (!found) return null;
      var session = {
        username: found.username,
        displayName: found.displayName || found.username,
        loggedInAt: new Date().toISOString()
      };
      memorySession = session;
      try {
        window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      } catch (e) {
        try { window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch (e2) {}
      }
      return session;
    },

    logout: function () {
      memorySession = null;
      try {
        window.localStorage.removeItem(SESSION_KEY);
        window.sessionStorage.removeItem(SESSION_KEY);
      } catch (e) {}
    },

    // Form Submissions Inbox
    getSubmissions: function () {
      try {
        var raw = window.localStorage.getItem(SUBMISSIONS_KEY);
        if (raw) {
          var list = JSON.parse(raw);
          if (Array.isArray(list)) {
            memorySubmissions = list;
            return list;
          }
        }
      } catch (e) {}
      if (!Array.isArray(memorySubmissions)) memorySubmissions = [];
      return memorySubmissions;
    },

    addSubmission: function (type, payload) {
      var list = this.getSubmissions().slice();
      var entry = {
        id: 'sub-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        type: type,
        submittedAt: new Date().toISOString(),
        data: payload
      };
      list.unshift(entry);
      memorySubmissions = list;
      try {
        window.localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(list));
      } catch (e) {}
      return entry;
    },

    deleteSubmission: function (id) {
      var list = this.getSubmissions().filter(function (s) { return s.id !== id; });
      memorySubmissions = list;
      try {
        window.localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(list));
      } catch (e) {}
      return list;
    },

    clearSubmissions: function () {
      memorySubmissions = [];
      try {
        window.localStorage.removeItem(SUBMISSIONS_KEY);
      } catch (e) {}
    },

    exportCSV: function (typeFilter) {
      var list = this.getSubmissions();
      if (typeFilter && typeFilter !== 'all') {
        list = list.filter(function (s) { return s.type === typeFilter; });
      }
      var headers = ['ID', 'Type', 'Submitted At', 'Name', 'Email', 'Phone/WhatsApp', 'Suburb', 'Channels', 'Topic/Subject', 'Message'];
      var csvEscape = function (v) {
        var str = String(v === undefined || v === null ? '' : v);
        return '"' + str.replace(/"/g, '""') + '"';
      };
      var rows = [headers.map(csvEscape).join(',')];
      list.forEach(function (item) {
        var d = item.data || {};
        rows.push([
          item.id,
          item.type,
          item.submittedAt,
          d.name || '',
          d.email || '',
          d.phone || '',
          d.suburb || '',
          Array.isArray(d.channels) ? d.channels.join('; ') : (d.channels || ''),
          d.subject || '',
          d.message || ''
        ].map(csvEscape).join(','));
      });
      return rows.join('\r\n');
    },

    exportJSON: function () {
      return JSON.stringify(this.getData(), null, 2);
    },

    importJSON: function (jsonStr) {
      try {
        var parsed = JSON.parse(jsonStr);
        if (!isPlainObject(parsed)) return { ok: false, error: 'JSON root must be an object.' };
        var merged = normalizeData(preserveArrays(deepMerge(DEFAULT_DATA, parsed), parsed));
        return this.saveData(merged);
      } catch (e) {
        return { ok: false, error: 'Invalid JSON file: ' + e.message };
      }
    }
  };

  window.WOLLONGONG_CMS_DEFAULT = DEFAULT_DATA;
  window.CMSStore = CMSStore;
})(window);
