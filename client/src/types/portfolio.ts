export interface TechItem {
    src: string;
    title: string;
}

export interface GitHubMeta {
    repoUrl: string;
    liveUrl?: string | null;
    stars: number;
    forks?: number;
    primaryLanguage?: string | null;
    lastPushedAt?: string | null;
}

export interface ProjectItem {
    id: number | string;
    heading: string;
    category?: string;
    date?: string;
    featured?: boolean;
    problem?: string | null;
    description: string;
    highlights?: string[];
    imgSrc?: string | null;
    tech: TechItem[];
    linkTo?: string | null;
    displayUrl?: string | null;
    source?: 'resume' | 'github' | 'both';
    githubRepo?: string | null;
    github?: GitHubMeta | string | null;
}

export interface OtherRepo {
    nameWithOwner: string;
    name: string;
    description?: string | null;
    url: string;
    homepageUrl?: string | null;
    isPrivate?: boolean;
    stargazerCount: number;
    forkCount?: number;
    primaryLanguage?: string | null;
    pushedAt?: string | null;
    topics?: string[];
}

export interface SkillItem {
    name: string;
    pillar?: string;
    imgSrc?: string | null;
    source?: 'resume' | 'github' | 'both';
}

export interface SkillPillar {
    id: string;
    title: string;
    icon?: string;
    description?: string;
    skills: string[];
}

export interface CertificationItem {
    id: number | string;
    name: string;
    issuer?: string;
    icon?: string;
    badges?: string[];
    tasks?: string[];
    imgSrc?: string | null;
    source?: string | null;
}

export interface ActivityItem {
    id: number | string;
    name: string;
    category: 'sprint' | 'art' | string;
    level?: string;
    icon?: string;
    imgSrc?: string | null;
}

export interface LeetCodeStats {
    username?: string;
    totalSolved: number;
    easy: number;
    medium: number;
    hard: number;
    contestRating?: number | null;
    badges?: string[];
}

export interface MetricItem {
    value: string;
    label: string;
}

export interface PortfolioData {
    profile: {
        name: string;
        firstName?: string;
        lastName?: string;
        brand?: string;
        eyebrow?: string;
        subtitle?: string;
        summary?: string;
        pills?: string[];
        avatarUrl?: string;
        logoUrl?: string;
        resumeUrl?: string;
        email?: string;
        website?: string;
        socials?: {
            github?: string;
            linkedin?: string;
            leetcode?: string;
        };
    };
    metrics?: MetricItem[];
    featuredProjects: ProjectItem[];
    otherRepos?: OtherRepo[];
    skills: SkillItem[];
    skillPillars?: SkillPillar[];
    certifications: CertificationItem[];
    activities: ActivityItem[];
    experience?: unknown[];
    education?: unknown[];
    leetcode?: LeetCodeStats | null;
    lastUpdated?: string;
}
