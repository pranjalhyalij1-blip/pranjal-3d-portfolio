/**
 * ============================================================
 *  PORTFOLIO CONTENT — Pranjal Prakash Hyalij
 *  Name, links, projects, highlights, skills, door signs and
 *  About-room text all come from here.
 *  Images live in /public/textures — see PERSONALIZE.md.
 * ============================================================
 */

// ---------- You ----------
export const PROFILE = {
    firstName: 'PRANJAL',                 // big scribble name in the corridor (keep it short: 3–9 letters works best)
    displayName: 'PRANJAL HYALIJ',        // name shown in the About room intro
    fullName: 'Pranjal Prakash Hyalij',
    role: 'Computer Engineer',
    tagline: ['<', 'computer', 'engineer', '/>'], // 4 parts shown under your name in the corridor
    roleTag: '(computer engineer)',       // small line under the name in the About room
    motto: ['"Building clean solutions', 'with code & problem solving"'],
    location: 'Nashik, Maharashtra, India',
    summary:
        'Computer Engineer and 3rd-year Diploma student at Government Polytechnic Nashik (96.00%, 2nd Rank), building web applications with HTML, CSS, JavaScript, PHP, MySQL, Java, Python, and C/C++.',
};

// ---------- Links ----------
export const LINKS = {
    email: 'pranjalhyalij1@gmail.com',
    github: 'https://github.com/pranjalhyalij1-blip',
    linkedin: '',
    // Coding profiles — paste profile URLs to make screens clickable
    leetcode: '',
    codechef: '',
    gfg: '',
    hackerrank: '',
};

// ---------- Corridor doors, map menu and page titles ----------
// The room ids (gallery / studio / about / contact) are fixed; only the text changes.
export const ROOM_NAMES = {
    gallery: { sign: 'PROJECTS', menu: 'Projects', subtitle: 'Explore my projects' },
    studio: { sign: 'HIGHLIGHTS', menu: 'Highlights', subtitle: 'Projects, internship & achievements' },
    about: { sign: 'ABOUT', menu: 'About' },
    contact: { sign: 'CONTACT', menu: 'Contact' },
};

// ---------- Projects room (cards on the clothesline) ----------
const g = (name) => `/textures/gallery/${name}.webp`;

export const PROJECTS = [
    {
        id: 'gymkhana',
        title: 'GYMKHANA PORTAL',
        front: g('gymkhanaprzod'),           // pencil-sketch card image
        painted: g('gymkhanaprzod_painted'), // coloured-pencil card image (shown on hover)
        url: 'https://gymkhana-snwk.onrender.com',
        description:
            'Developed a centralized Gymkhana Portal to digitize college events, sports activities, registrations, announcements, and voting. Role: Founder & Lead Developer — led project development, design, and implementation using HTML, CSS, JavaScript, PHP, and MySQL.',
        techStack: [g('htmllogo'), g('csslogo'), g('phplogo'), g('mysqllogo')], // 4 logos on card back
    },
    {
        id: 'quizmaker',
        title: 'QUIZ MAKING',
        front: g('quizmakerprzod'),
        painted: g('quizmakerprzod_painted'),
        url: '',
        description:
            'Interactive Quiz Making web application for creating custom quizzes, organizing question banks, conducting timed assessments, and reviewing instant results. Built with HTML, CSS, JavaScript, PHP, and MySQL.',
        techStack: [g('htmllogo'), g('csslogo'), g('jslogo'), g('phplogo')],
    },
    {
        id: 'equipment',
        title: 'EQUIPMENT SELECTION',
        front: g('equipmentprzod'),
        painted: g('equipmentprzod_painted'),
        url: '',
        description:
            'Structured Equipment Selection and management system allowing students and coordinators to browse available sports and lab equipment, check availability, and submit organized equipment requests. Built with HTML, CSS, PHP, and MySQL.',
        techStack: [g('htmllogo'), g('csslogo'), g('phplogo'), g('mysqllogo')],
    },
];

// Every logo used above must be listed here (file names in /public/textures/gallery, without .webp)
export const TECH_LOGOS = [
    'htmllogo', 'csslogo', 'phplogo', 'mysqllogo', 'jslogo',
];

// ---------- About room ----------
const a = (name) => `/textures/about/${name}.webp`;

export const ABOUT_SECTIONS = {
    intro: { title: PROFILE.firstName, subtitle: '< computer engineer />' },
    awards: { title: 'HIGHLIGHTS', subtitle: '2nd Rank (96.00%) • District Speech 1st Prize', heading: 'HIGHLIGHTS' },
    journey: { title: 'JOURNEY', subtitle: 'Diploma (3rd Year) @ GPN Nashik', heading: 'JOURNEY' },
    skills: { title: 'SKILLS', subtitle: 'C • C++ • Python • Java • PHP • MySQL', heading: 'SKILLS' },
};

// Three floating highlight cards. cardLabel = big word on the card, items = what opens on click.
export const AWARDS = {
    certs: {
        id: 'award-honors',
        cardLabel: 'AWARDS',
        layout: 'certificate_grid',
        title: 'Honors & Awards',
        items: [
            { label: '1st Prize — Speech Competition', date: 'District Level', image: a('a4_win0'), url: '' },
            { label: '2nd Rank — 96.00%', date: 'Government Polytechnic Nashik · Previous Sem', image: a('a4_win1'), url: '' },
        ],
        platformConfig: { label: 'AWARD', color: '#1a1a1a', icon: '🏆' },
    },
    wins: {
        id: 'award-roles',
        cardLabel: 'ROLES',
        layout: 'certificate_grid',
        title: 'Experience & Activities',
        items: [
            { label: 'Internship at GPN', date: 'Government Polytechnic Nashik', image: a('a4_exp0'), url: '' },
            { label: 'Founder & Lead Developer', date: 'Gymkhana Management System', image: a('a4_exp1'), url: 'https://gymkhana-snwk.onrender.com' },
            { label: 'Event Organizer & Volunteer', date: 'College Events & Activities', image: a('a4_exp2'), url: '' },
            { label: 'Participated in Blind C', date: 'Coding Competition', image: a('a4_exp3'), url: '' },
        ],
        platformConfig: { label: 'EXPERIENCE', color: '#1a1a1a', icon: '💼' },
    },
    code: {
        id: 'award-skills',
        cardLabel: 'SKILLS',
        layout: 'certificate_grid',
        title: 'Languages & Strengths',
        items: [
            { label: 'C, C++, Python, Java & Adv. Java', date: 'Programming Languages', image: a('a4_skill0'), url: '' },
            { label: 'HTML, CSS, JavaScript, PHP & MySQL', date: 'Web & Database Technologies', image: a('a4_skill1'), url: '' },
            { label: 'Coding, Problem Solving & Bug Testing', date: 'Technical Strengths', image: a('a4_skill2'), url: '' },
            { label: 'Presentation, Stage Daring & Communication', date: 'Communication & Leadership', image: a('a4_skill3'), url: '' },
        ],
        platformConfig: { label: 'SKILLS', color: '#1a1a1a', icon: '💻' },
    },
};

// Two floating islands. The big 3D letters are part of the island images (uowyspa / freelancewyspa).
export const JOURNEY = {
    subtitle: '3rd Year Diploma @ Government Polytechnic Nashik · 96.00% (2nd Rank)',
    leftIsland: { texture: a('uowyspa'), plaque: '96.00% · RANK 2' },
    rightIsland: { texture: a('freelancewyspa'), plaque: 'GPN INTERN' },
};

export const SKILLS_SUBTITLE = 'C • C++ • Python • Java • PHP • MySQL';

// Skill balloons (size must be 'large', 'medium' or 'small' to match the balloon image shape)
export const SKILL_BALLOONS = [
    // Large
    { texture: a('cppduzybalon'), paintedTexture: a('cppduzybalon_painted'), label: 'C++', size: 'large', x: -2.5, y: 2, z: 0.3, phase: 0 },
    { texture: a('phpduzybalon'), paintedTexture: a('phpduzybalon_painted'), label: 'PHP', size: 'large', x: 2.5, y: 2.5, z: 0.2, phase: 1.5 },
    { texture: a('pythonduzybalon'), paintedTexture: a('pythonduzybalon_painted'), label: 'Python', size: 'large', x: 0, y: 3, z: 0.5, phase: 3 },
    // Medium
    { texture: a('JSSREDNIBALON'), paintedTexture: a('JSSREDNIBALON_painted'), label: 'JavaScript', size: 'medium', x: -4, y: 1, z: -0.3, phase: 0.8 },
    { texture: a('csssrednibalon'), paintedTexture: a('csssrednibalon_painted'), label: 'CSS', size: 'medium', x: 4, y: 1.5, z: -0.2, phase: 2.2 },
    { texture: a('javasrednibalon'), paintedTexture: a('javasrednibalon_painted'), label: 'Java', size: 'medium', x: 0, y: 0.5, z: -0.4, phase: 4 },
    // Small
    { texture: a('htmlmalybalon'), paintedTexture: a('htmlmalybalon_painted'), label: 'HTML', size: 'small', x: -5.5, y: 2.5, z: -0.8, phase: 1.2 },
    { texture: a('cmalybalon'), paintedTexture: a('cmalybalon_painted'), label: 'C', size: 'small', x: 5.5, y: 3, z: -0.7, phase: 2.8 },
    { texture: a('mysqlmalybalon'), paintedTexture: a('mysqlmalybalon_painted'), label: 'MySQL', size: 'small', x: -3, y: 4.5, z: -0.5, phase: 3.5 },
    { texture: a('testingmalybalon'), paintedTexture: a('testingmalybalon_painted'), label: 'Bug Testing', size: 'small', x: 3.5, y: 4, z: -0.6, phase: 4.5 },
];

// ---------- Contact room barrels (up to 4; empty URLs are hidden) ----------
export const CONTACT_BARRELS = [
    { label: 'GITHUB', url: LINKS.github },
    { label: 'GYMKHANA', url: 'https://gymkhana-snwk.onrender.com' },
    ...(LINKS.linkedin ? [{ label: 'LINKEDIN', url: LINKS.linkedin }] : []),
].filter((b) => b.url);
