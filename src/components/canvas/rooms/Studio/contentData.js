/**
 * Studio Content Data — Pranjal's screens in the monitor tower.
 *
 * Device shapes: 'tv' (wide CRT), 'monitor' (thin desktop), 'phone' (vertical).
 * TVs show projects & internship, monitors show achievements & activities, phones show skills.
 */
import { LINKS } from '../../../../config/portfolio';

export const PLATFORM_CONFIG = {
    project: { color: '#38BDF8', accentColor: '#0284C7', icon: '▶', label: 'Project', shape: 'tv' },
    internship: { color: '#818CF8', accentColor: '#4F46E5', icon: '💼', label: 'Internship', shape: 'tv' },
    achievement: { color: '#34D399', accentColor: '#059669', icon: '🏆', label: 'Achievement', shape: 'monitor' },
    skill: { color: '#FBBF24', accentColor: '#D97706', icon: '💻', label: 'Skills', shape: 'phone' },
};

const S = (name) => `/textures/studio/${name}.webp`;
const tv = (n) => ({ frontTexture: S(`tvfront_${n}`), paintedFrontTexture: S(`tvfront_${n}_painted`) });
const mon = (n) => ({ frontTexture: S(`monitorfront_ach${n}`), paintedFrontTexture: S(`monitorfront_ach${n}_painted`) });
const ph = (n) => ({ frontTexture: S(`phonefront_skill${n}`), paintedFrontTexture: S(`phonefront_skill${n}_painted`) });

const RAW_CONTENT_DATA = [
    // ============ Projects & Internship (TVs) ============
    {
        id: 'pr-1',
        platform: 'project',
        title: 'Gymkhana Management System',
        date: 'Founder & Lead Developer',
        ...tv('gymkhana'),
        description:
            'Developed a centralized Gymkhana Portal to digitize college events, sports activities, registrations, announcements, and voting. Led project development, design, and implementation using HTML, CSS, JavaScript, PHP, and MySQL.',
        url: 'https://gymkhana-snwk.onrender.com',
    },
    {
        id: 'pr-2',
        platform: 'project',
        title: 'Quiz Making System',
        date: 'Web Application',
        ...tv('quizmaker'),
        description:
            'Interactive Quiz Making platform for creating custom quizzes, organizing question banks, conducting timed tests, and reviewing results. Built with HTML, CSS, JavaScript, PHP, and MySQL.',
        url: '',
    },
    {
        id: 'pr-3',
        platform: 'project',
        title: 'Equipment Selection System',
        date: 'Inventory & Selection Portal',
        ...tv('equipment'),
        description:
            'Structured Equipment Selection portal to browse available sports and lab equipment, check availability, and manage organized equipment requests. Built with HTML, CSS, PHP, and MySQL.',
        url: '',
    },
    {
        id: 'in-1',
        platform: 'internship',
        title: 'Internship at GPN',
        date: 'Government Polytechnic Nashik',
        ...tv('internship'),
        description:
            'Completed internship at Government Polytechnic Nashik (GPN), applying computer engineering fundamentals, coding, and bug testing.',
        url: '',
    },

    // ============ Achievements & Activities (Monitors) ============
    {
        id: 'ach-0',
        platform: 'achievement',
        title: '1st Prize — District-Level Speech Competition',
        date: 'District Level',
        ...mon(0),
        description:
            'Secured 1st prize in the District-Level Speech Competition, demonstrating strong presentation, stage daring, and communication skills.',
        url: '',
    },
    {
        id: 'ach-1',
        platform: 'achievement',
        title: '2nd Rank at Government Polytechnic Nashik',
        date: '96.00% (Previous Sem)',
        ...mon(1),
        description:
            'Achieved 96.00% and secured 2nd rank in the previous semester while pursuing a 3rd-year Diploma at Government Polytechnic Nashik.',
        url: '',
    },
    {
        id: 'ach-2',
        platform: 'achievement',
        title: 'Participated in Blind C',
        date: 'Coding Competition',
        ...mon(2),
        description:
            'Participated in Blind C, sharpening logic, syntax precision, and problem-solving under constraints.',
        url: '',
    },
    {
        id: 'ach-3',
        platform: 'achievement',
        title: 'Event Organizer & Volunteer',
        date: 'College Activities',
        ...mon(3),
        description:
            'Active event organizer and volunteer, coordinating college activities, stage management, and student participation.',
        url: '',
    },

    // ============ Skills & Stack (Phones) ============
    {
        id: 'sk-0',
        platform: 'skill',
        title: 'Programming Languages',
        date: 'C · C++ · Python · Java · Adv. Java',
        ...ph(0),
        description:
            'Strong foundation in C, C++, Python, Java, and Advanced Java for problem solving and application development.',
        url: LINKS.github,
    },
    {
        id: 'sk-1',
        platform: 'skill',
        title: 'Web & Database Stack',
        date: 'HTML · CSS · JS · PHP · MySQL',
        ...ph(1),
        description:
            'Built the Gymkhana Management System, Quiz Making System, and Equipment Selection System using HTML, CSS, JavaScript, PHP, and MySQL.',
        url: 'https://gymkhana-snwk.onrender.com',
    },
    {
        id: 'sk-2',
        platform: 'skill',
        title: 'Core Engineering Skills',
        date: 'Coding · Problem Solving · Bug Testing',
        ...ph(2),
        description:
            'Focused on clean coding, logical problem solving, and thorough bug testing.',
        url: LINKS.github,
    },
    {
        id: 'sk-3',
        platform: 'skill',
        title: 'Speaking & Leadership',
        date: 'Presentation · Stage Daring · Communication',
        ...ph(3),
        description:
            'District-level 1st prize speaker with confident presentation, stage daring, communication, and event organizing experience.',
        url: '',
    },
];

export const CONTENT_DATA = RAW_CONTENT_DATA;

export const getContentByPlatform = (platform) => {
    if (platform === 'all') return CONTENT_DATA;
    return CONTENT_DATA.filter((item) => item.platform === platform);
};

export const getLatestContent = () => {
    return CONTENT_DATA[0];
};
