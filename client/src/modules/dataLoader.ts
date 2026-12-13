import type { ActivityItem, PortfolioData, ProjectItem, SkillPillar } from '../types/portfolio';
import {
    openActivityDialog,
    openCertificationDialog,
    openProjectDialog,
    openSkillPillarDialog
} from './modals';

// Local testing: served from repo-root portfolio.json by Vite dev middleware
const CLOUDFRONT_PORTFOLIO_URL = 'https://d2ngt11nqy98uh.cloudfront.net/portfolio.json';
// const CLOUDFRONT_PORTFOLIO_URL = '/portfolio.json';

let portfolioData: PortfolioData | null = null;
let activeActivityFilter = 'all';

export function getPortfolioData(): PortfolioData | null {
    return portfolioData;
}

export async function initDataLoader() {
    try {
        const res = await fetch(CLOUDFRONT_PORTFOLIO_URL, { cache: 'no-cache' });
        if (!res.ok) {
            throw new Error(`Failed to fetch portfolio.json from CloudFront: ${res.status}`);
        }
        portfolioData = (await res.json()) as PortfolioData;
        renderPortfolio(portfolioData);
    } catch (error) {
        console.error('Portfolio data loading failed:', error);
        const grid = document.getElementById('projects-grid');
        if (grid) {
            grid.innerHTML = `
                <div class="col-span-full rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/80 dark:bg-amber-500/10 p-6 text-center">
                    <p class="font-mono text-sm text-amber-800 dark:text-amber-200">
                        Unable to load portfolio data from CloudFront (<code>portfolio.json</code>). Please verify the file is uploaded to S3 root and accessible via CloudFront.
                    </p>
                </div>
            `;
        }
    }
}

function renderPortfolio(data: PortfolioData) {
    renderHero(data);
    renderProjects(data);
    renderOtherRepos(data);
    renderSkills(data);
    renderLeetCode(data);
    renderCertifications(data);
    renderActivities(data);
    renderContactLinks(data);
}

function renderHero(data: PortfolioData) {
    const p = data.profile;
    if (!p) return;

    const brandLogo = document.getElementById('brand-logo') as HTMLImageElement | null;
    const brandName = document.getElementById('brand-name');
    const eyebrow = document.getElementById('hero-eyebrow');
    const firstName = document.getElementById('hero-first-name');
    const lastName = document.getElementById('hero-last-name');
    const subtitle = document.getElementById('hero-subtitle');
    const portrait = document.getElementById('hero-portrait') as HTMLImageElement | null;
    const pillsContainer = document.getElementById('hero-pills');
    const metricsContainer = document.getElementById('hero-metrics');

    if (brandLogo && p.logoUrl) brandLogo.src = p.logoUrl;
    if (brandName && p.brand) brandName.textContent = p.brand;
    if (eyebrow && p.eyebrow) eyebrow.textContent = p.eyebrow;
    if (firstName && p.firstName) firstName.textContent = p.firstName;
    if (lastName && p.lastName) lastName.textContent = p.lastName;
    if (subtitle && p.subtitle) subtitle.textContent = p.subtitle;
    if (portrait && p.avatarUrl) portrait.src = p.avatarUrl;

    if (pillsContainer && p.pills && p.pills.length > 0) {
        const pillStyles = [
            'border-indigo-200 dark:border-indigo-500/30 text-indigo-700 dark:text-[#c3c0ff]',
            'border-sky-200 dark:border-cyan-500/30 text-sky-700 dark:text-[#4cd7f6]',
            'border-teal-200 dark:border-emerald-500/30 text-teal-700 dark:text-[#4edea3]'
        ];
        pillsContainer.innerHTML = p.pills
            .map(
                (pill, idx) =>
                    `<span class="px-3.5 py-1.5 rounded-full text-xs font-mono font-semibold bg-white/90 dark:bg-[#1c2028] border ${pillStyles[idx % pillStyles.length]}">${escapeHtml(pill)}</span>`
            )
            .join('');
    }

    if (metricsContainer && data.metrics && data.metrics.length > 0) {
        metricsContainer.innerHTML = data.metrics
            .slice(0, 3)
            .map(
                (m) => `
                <div class="flex flex-col items-center text-center px-2">
                    <span class="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">${escapeHtml(m.value)}</span>
                    <span class="font-mono text-[10px] sm:text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide mt-0.5">${escapeHtml(m.label)}</span>
                </div>`
            )
            .join('');
    }
}

function renderProjects(data: PortfolioData) {
    const projects = data.featuredProjects || [];
    if (projects.length === 0) return;

    const flagshipContainer = document.getElementById('flagship-project');
    const grid = document.getElementById('projects-grid');
    const metaLabel = document.getElementById('projects-meta-label');

    const flagship = projects.find((p) => p.featured) || projects[0];
    const secondary = projects.filter((p) => p !== flagship);

    if (metaLabel) {
        metaLabel.textContent = `LATEST FLAGSHIP + ${secondary.length} VISUAL PREVIEWS`;
    }

    if (flagshipContainer && flagship) {
        flagshipContainer.innerHTML = renderFlagshipCard(flagship);
        flagshipContainer
            .querySelector('[data-action="open-flagship"]')
            ?.addEventListener('click', () => openProjectDialog(flagship));
    }

    if (grid) {
        grid.innerHTML = secondary
            .map(
                (proj, idx) => `
                <article class="group rounded-3xl bg-white/85 dark:bg-[#1c2028]/85 backdrop-blur-sm border border-slate-200/90 dark:border-slate-700/70 overflow-hidden shadow-sm hover:shadow-xl hover:shadow-slate-900/5 dark:hover:shadow-black/40 hover:border-indigo-300 dark:hover:border-cyan-500/40 transition-all duration-300 flex flex-col">
                    <div class="relative aspect-video bg-slate-100 dark:bg-[#0f131c] overflow-hidden border-b border-slate-100 dark:border-slate-800">
                        ${proj.imgSrc ? `<img loading="lazy" src="${escapeHtml(proj.imgSrc)}" alt="${escapeHtml(proj.heading)} Preview" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" onerror="this.style.display='none'; this.nextElementSibling.classList.remove('hidden');" />` : ''}
                        <div class="${proj.imgSrc ? 'hidden ' : ''}absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-indigo-50 via-sky-50 to-teal-50 dark:from-[#161b26] dark:via-[#111827] dark:to-[#0f172a] text-indigo-500 dark:text-[#4cd7f6]">
                            <span class="material-symbols-outlined text-[32px]" aria-hidden="true">deployed_code</span>
                            <span class="font-mono text-[10px] font-bold uppercase tracking-wider opacity-80">${escapeHtml(proj.category || 'PROJECT')}</span>
                        </div>
                    </div>
                    <div class="p-5 flex flex-col flex-1 gap-3">
                        <div class="flex items-center justify-between gap-2">
                            <span class="font-mono text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-[#c3c0ff] uppercase">${escapeHtml(proj.category || 'PROJECT')}</span>
                            <span class="font-mono text-[11px] text-slate-400">${escapeHtml(proj.date || '')}</span>
                        </div>
                        <h3 class="font-display text-lg font-bold text-slate-900 dark:text-white">${escapeHtml(proj.heading)}</h3>
                        <button type="button" data-project-idx="${idx}"
                            class="mt-auto pt-2 inline-flex items-center gap-1.5 text-xs font-mono font-bold text-indigo-600 dark:text-[#4cd7f6] hover:text-indigo-800 dark:hover:text-[#4edea3] transition-colors cursor-pointer w-fit">
                            <span>Know More</span>
                            <span class="material-symbols-outlined text-[16px] group-hover:translate-x-1 transition-transform" aria-hidden="true">arrow_forward</span>
                        </button>
                    </div>
                </article>
            `
            )
            .join('');

        grid.querySelectorAll<HTMLButtonElement>('[data-project-idx]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const idx = Number(btn.dataset.projectIdx);
                const proj = secondary[idx];
                if (proj) openProjectDialog(proj);
            });
        });
    }
}

function renderFlagshipCard(proj: ProjectItem): string {
    const tags = proj.tech
        .map(
            (t) =>
                `<span class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700/70 text-slate-700 dark:text-slate-200 font-mono text-[11px] font-semibold">${escapeHtml(t.title)}</span>`
        )
        .join('');

    return `
        <article class="rounded-3xl bg-white/90 dark:bg-[#1c2028]/90 backdrop-blur-xl border border-slate-200/90 dark:border-slate-700/80 shadow-xl shadow-slate-900/5 dark:shadow-black/40 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            <div class="lg:col-span-7 p-6 sm:p-8 flex flex-col gap-4">
                <div class="flex flex-wrap items-center gap-2">
                    <span class="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-[#4edea3] uppercase">
                        <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-[#4edea3]"></span>
                        LATEST FLAGSHIP ${proj.date ? `• ${escapeHtml(proj.date.toUpperCase())}` : ''}
                    </span>
                    <span class="font-mono text-[10px] font-bold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-[#c3c0ff] uppercase">${escapeHtml(proj.category || 'FLAGSHIP_AI')}</span>
                </div>

                <h3 class="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">${escapeHtml(proj.heading)}</h3>
                <p class="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">${escapeHtml(proj.description)}</p>

                <div class="flex flex-wrap gap-1.5">${tags}</div>

                ${proj.problem
            ? `
                    <div class="rounded-2xl bg-amber-50/80 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-400/25 p-4 flex gap-3 items-start mt-1">
                        <span class="material-symbols-outlined text-[18px] text-amber-700 dark:text-amber-300 mt-0.5 shrink-0" aria-hidden="true">report_problem</span>
                        <div>
                            <div class="font-mono text-[10px] font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider mb-1">Problem Addressed</div>
                            <p class="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">${escapeHtml(proj.problem)}</p>
                        </div>
                    </div>`
            : ''
        }

                <div class="mt-auto pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800">
                    <span class="font-mono text-xs text-slate-400">${escapeHtml(proj.displayUrl || '')}</span>
                    <div class="flex items-center gap-2.5">
                        <button type="button" data-action="open-flagship"
                            class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">
                            <span>Details</span>
                            <span class="material-symbols-outlined text-[15px]" aria-hidden="true">open_in_full</span>
                        </button>
                        ${proj.linkTo
            ? `
                            <a href="${escapeHtml(proj.linkTo)}" target="_blank" rel="noopener noreferrer"
                                class="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:hover:bg-indigo-500 text-white text-xs font-semibold transition-colors shadow-sm">
                                <span>View Live App</span>
                                <span class="material-symbols-outlined text-[15px]" aria-hidden="true">open_in_new</span>
                            </a>`
            : ''
        }
                    </div>
                </div>
            </div>

            <div class="lg:col-span-5 relative min-h-[240px] bg-slate-100 dark:bg-[#0f131c] border-t lg:border-t-0 lg:border-l border-slate-100 dark:border-slate-800 overflow-hidden">
                ${proj.imgSrc ? `<img loading="lazy" src="${escapeHtml(proj.imgSrc)}" alt="${escapeHtml(proj.heading)} Preview" class="w-full h-full object-cover" onerror="this.style.display='none'; this.nextElementSibling.classList.remove('hidden');" />` : ''}
                <div class="${proj.imgSrc ? 'hidden ' : ''}absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-indigo-600/10 via-sky-500/10 to-teal-500/10 dark:from-indigo-500/20 dark:via-cyan-500/10 dark:to-emerald-500/15 text-indigo-600 dark:text-[#4cd7f6] p-6 text-center">
                    <span class="material-symbols-outlined text-[48px]" aria-hidden="true">auto_awesome</span>
                    <span class="font-display text-xl font-bold text-slate-800 dark:text-white">${escapeHtml(proj.heading)}</span>
                    <span class="font-mono text-xs uppercase tracking-wider opacity-75">Preview uploading to CloudFront</span>
                </div>
            </div>
        </article>
    `;
}

function renderOtherRepos(data: PortfolioData) {
    const section = document.getElementById('other-repos-section');
    const grid = document.getElementById('other-repos-grid');
    if (!section || !grid) return;

    const repos = data.otherRepos || [];
    if (repos.length === 0) {
        section.classList.add('hidden');
        return;
    }

    section.classList.remove('hidden');
    grid.innerHTML = repos
        .slice(0, 6)
        .map(
            (repo) => `
            <a href="${escapeHtml(repo.url)}" target="_blank" rel="noopener noreferrer"
                class="rounded-2xl bg-white/80 dark:bg-[#1c2028]/80 border border-slate-200/80 dark:border-slate-700/70 p-4 flex flex-col gap-2 hover:border-indigo-400 dark:hover:border-cyan-400/50 transition-all">
                <div class="flex items-center justify-between gap-2">
                    <span class="font-display font-bold text-sm text-slate-900 dark:text-white truncate">${escapeHtml(repo.name)}</span>
                    <span class="font-mono text-[11px] text-amber-600 dark:text-amber-300 shrink-0">★ ${repo.stargazerCount}</span>
                </div>
                <p class="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">${escapeHtml(repo.description || 'Public GitHub repository')}</p>
                <div class="mt-auto pt-1 flex items-center justify-between font-mono text-[10px] text-slate-400">
                    <span>${escapeHtml(repo.primaryLanguage || 'Code')}</span>
                    <span class="inline-flex items-center gap-0.5 text-indigo-600 dark:text-[#4cd7f6]">Repo <span class="material-symbols-outlined text-[13px]">arrow_outward</span></span>
                </div>
            </a>
        `
        )
        .join('');
}

function renderSkills(data: PortfolioData) {
    const heading = document.getElementById('skills-heading');
    const grid = document.getElementById('skills-pillars-grid');
    if (!grid) return;

    const totalSkills = data.skills?.length || 0;
    if (heading && totalSkills > 0) {
        heading.textContent = `${totalSkills} Verified Technologies`;
    }

    const pillars: SkillPillar[] =
        data.skillPillars && data.skillPillars.length > 0
            ? data.skillPillars
            : buildFallbackPillars(data);

    grid.innerHTML = pillars
        .map((pillar, idx) => {
            const visibleChips = pillar.skills.slice(0, 4);
            const extraCount = pillar.skills.length - visibleChips.length;
            return `
                <article class="rounded-3xl bg-white/85 dark:bg-[#1c2028]/85 backdrop-blur-sm border border-slate-200/90 dark:border-slate-700/70 p-6 flex flex-col gap-4 hover:border-indigo-300 dark:hover:border-cyan-500/40 hover:shadow-lg transition-all">
                    <div class="flex items-center justify-between gap-3">
                        <div class="w-11 h-11 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200/60 dark:border-indigo-500/25 flex items-center justify-center text-indigo-600 dark:text-[#c3c0ff]">
                            <span class="material-symbols-outlined text-[22px]" aria-hidden="true">${escapeHtml(pillar.icon || 'code_blocks')}</span>
                        </div>
                        <span class="font-mono text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">${pillar.skills.length}</span>
                    </div>

                    <h3 class="font-display text-xl font-bold text-slate-900 dark:text-white">${escapeHtml(pillar.title)}</h3>

                    <div class="flex flex-wrap gap-1.5">
                        ${visibleChips
                    .map(
                        (s) =>
                            `<span class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 font-mono text-[11px] font-semibold">${escapeHtml(s)}</span>`
                    )
                    .join('')}
                        ${extraCount > 0
                    ? `<span class="px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-emerald-500/15 text-teal-700 dark:text-[#4edea3] font-mono text-[11px] font-semibold">+${extraCount} more</span>`
                    : ''
                }
                    </div>

                    <button type="button" data-pillar-idx="${idx}"
                        class="mt-auto pt-2 inline-flex items-center gap-1 font-mono text-xs font-bold text-indigo-600 dark:text-[#4cd7f6] hover:text-indigo-800 dark:hover:text-[#4edea3] transition-colors cursor-pointer w-fit">
                        <span>Know More →</span>
                    </button>
                </article>
            `;
        })
        .join('');

    grid.querySelectorAll<HTMLButtonElement>('[data-pillar-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const pillar = pillars[Number(btn.dataset.pillarIdx)];
            if (pillar) openSkillPillarDialog(pillar, data);
        });
    });
}

function buildFallbackPillars(data: PortfolioData): SkillPillar[] {
    const groups = new Map<string, string[]>();
    (data.skills || []).forEach((s) => {
        const key = s.pillar || 'Engineering Stack';
        groups.set(key, [...(groups.get(key) || []), s.name]);
    });
    return Array.from(groups.entries()).map(([title, skills], idx) => ({
        id: `pillar-${idx}`,
        title,
        icon: idx === 0 ? 'code_blocks' : idx === 1 ? 'dns' : 'bug_report',
        skills
    }));
}

function renderLeetCode(data: PortfolioData) {
    const strip = document.getElementById('leetcode-strip');
    if (!strip) return;

    const lc = data.leetcode;
    if (!lc || !lc.totalSolved) {
        strip.classList.add('hidden');
        return;
    }

    strip.classList.remove('hidden');
    strip.innerHTML = `
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/15 flex items-center justify-center text-amber-600 dark:text-amber-300">
                    <span class="material-symbols-outlined text-[22px]" aria-hidden="true">terminal</span>
                </div>
                <div>
                    <div class="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">Live LeetCode Stats</div>
                    <div class="font-display text-lg font-bold text-slate-900 dark:text-white">${lc.totalSolved} Problems Solved</div>
                </div>
            </div>
            <div class="flex flex-wrap gap-2 font-mono text-xs font-semibold">
                <span class="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-[#4edea3]">Easy ${lc.easy}</span>
                <span class="px-3 py-1 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">Med ${lc.medium}</span>
                <span class="px-3 py-1 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">Hard ${lc.hard}</span>
                ${lc.contestRating ? `<span class="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-[#c3c0ff]">Rating ${Math.round(lc.contestRating)}</span>` : ''}
            </div>
        </div>
    `;
}

function renderCertifications(data: PortfolioData) {
    const grid = document.getElementById('certs-grid');
    const metaLabel = document.getElementById('certs-meta-label');
    if (!grid) return;

    const certs = data.certifications || [];
    if (metaLabel) {
        metaLabel.textContent = `${certs.length} CREDENTIALS • TAP FOR OUTCOMES`;
    }

    grid.innerHTML = certs
        .map(
            (cert, idx) => `
            <article class="group rounded-3xl bg-white/85 dark:bg-[#1c2028]/85 backdrop-blur-sm border border-slate-200/90 dark:border-slate-700/70 p-5 flex flex-col gap-3 hover:border-sky-300 dark:hover:border-cyan-500/40 hover:shadow-lg transition-all">
                <div class="flex items-center justify-between gap-2">
                    <span class="font-mono text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 dark:bg-cyan-500/15 dark:text-[#4cd7f6] uppercase">${escapeHtml(cert.issuer || 'CERTIFIED')}</span>
                    <span class="material-symbols-outlined text-[20px] text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-[#4cd7f6] transition-colors" aria-hidden="true">${escapeHtml(cert.icon || 'verified')}</span>
                </div>
                <h3 class="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">${escapeHtml(cert.name)}</h3>
                <button type="button" data-cert-idx="${idx}"
                    class="mt-auto pt-2 inline-flex items-center gap-1.5 font-mono text-xs font-bold text-indigo-600 dark:text-[#4cd7f6] hover:text-indigo-800 dark:hover:text-[#4edea3] transition-colors cursor-pointer w-fit">
                    <span>Know More</span>
                    <span class="material-symbols-outlined text-[16px] group-hover:translate-x-1 transition-transform" aria-hidden="true">arrow_forward</span>
                </button>
            </article>
        `
        )
        .join('');

    grid.querySelectorAll<HTMLButtonElement>('[data-cert-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const cert = certs[Number(btn.dataset.certIdx)];
            if (cert) openCertificationDialog(cert);
        });
    });
}

function renderActivities(data: PortfolioData) {
    const activities = data.activities || [];
    const subtitle = document.getElementById('activities-summary-subtitle');
    const filterContainer = document.getElementById('activities-filters');

    const sprintCount = activities.filter((a) => a.category === 'sprint').length;
    const artCount = activities.filter((a) => a.category === 'art').length;

    if (subtitle) {
        subtitle.textContent = `National Track & Zonal Fine Arts (${activities.length} achievements)`;
    }

    if (filterContainer) {
        filterContainer.innerHTML = `
            <button type="button" data-filter="all" class="activity-filter-btn px-3.5 py-1.5 rounded-full font-mono text-xs font-semibold cursor-pointer transition-colors">ALL (${activities.length})</button>
            <button type="button" data-filter="sprint" class="activity-filter-btn px-3.5 py-1.5 rounded-full font-mono text-xs font-semibold cursor-pointer transition-colors">SPRINTS (${sprintCount})</button>
            <button type="button" data-filter="art" class="activity-filter-btn px-3.5 py-1.5 rounded-full font-mono text-xs font-semibold cursor-pointer transition-colors">ARTS (${artCount})</button>
        `;

        filterContainer.querySelectorAll<HTMLButtonElement>('.activity-filter-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                activeActivityFilter = btn.dataset.filter || 'all';
                updateActivityFilterStyles();
                renderActivityGrid(activities);
            });
        });
    }

    updateActivityFilterStyles();
    renderActivityGrid(activities);
}

function updateActivityFilterStyles() {
    document.querySelectorAll<HTMLButtonElement>('.activity-filter-btn').forEach((btn) => {
        const isActive = (btn.dataset.filter || 'all') === activeActivityFilter;
        btn.className = isActive
            ? 'activity-filter-btn px-3.5 py-1.5 rounded-full font-mono text-xs font-semibold bg-slate-900 text-white dark:bg-indigo-600 cursor-pointer transition-colors'
            : 'activity-filter-btn px-3.5 py-1.5 rounded-full font-mono text-xs font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer transition-colors';
    });
}

function renderActivityGrid(activities: ActivityItem[]) {
    const grid = document.getElementById('activities-grid');
    if (!grid) return;

    const filtered =
        activeActivityFilter === 'all'
            ? activities
            : activities.filter((a) => a.category === activeActivityFilter);

    grid.innerHTML = filtered
        .map(
            (act, idx) => `
            <button type="button" data-act-idx="${idx}"
                class="text-left rounded-2xl bg-slate-50/90 dark:bg-[#0f131c]/70 border border-slate-200/80 dark:border-slate-700/70 p-4 flex items-center gap-3.5 hover:border-teal-400 dark:hover:border-emerald-400/50 transition-all cursor-pointer group">
                <div class="w-10 h-10 rounded-xl bg-teal-50 dark:bg-emerald-500/15 flex items-center justify-center text-teal-600 dark:text-[#4edea3] shrink-0">
                    <span class="material-symbols-outlined text-[20px]" aria-hidden="true">${escapeHtml(act.icon || 'trophy')}</span>
                </div>
                <div class="min-w-0 flex-1">
                    <div class="font-display font-bold text-sm text-slate-900 dark:text-white truncate">${escapeHtml(act.name)}</div>
                    <div class="font-mono text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mt-0.5">${escapeHtml(act.level || 'Achievement')}</div>
                </div>
                <span class="material-symbols-outlined text-[16px] text-slate-400 group-hover:text-teal-600 dark:group-hover:text-[#4edea3] shrink-0" aria-hidden="true">arrow_forward</span>
            </button>
        `
        )
        .join('');

    grid.querySelectorAll<HTMLButtonElement>('[data-act-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const act = filtered[Number(btn.dataset.actIdx)];
            if (act) openActivityDialog(act);
        });
    });
}

function renderContactLinks(data: PortfolioData) {
    const p = data.profile;
    if (!p) return;

    const emailLink = document.getElementById('contact-email-link') as HTMLAnchorElement | null;
    const githubLink = document.getElementById('contact-github-link') as HTMLAnchorElement | null;
    const linkedinLink = document.getElementById('contact-linkedin-link') as HTMLAnchorElement | null;
    const leetcodeLink = document.getElementById('contact-leetcode-link') as HTMLAnchorElement | null;

    if (emailLink && p.email) {
        emailLink.href = `mailto:${p.email}`;
        const span = emailLink.querySelector('span');
        if (span) span.textContent = p.email;
    }
    if (githubLink && p.socials?.github) {
        githubLink.href = p.socials.github;
    }
    if (linkedinLink && p.socials?.linkedin) {
        linkedinLink.href = p.socials.linkedin;
    }
    if (leetcodeLink && p.socials?.leetcode) {
        leetcodeLink.href = p.socials.leetcode;
    }
}

function escapeHtml(text: string): string {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
