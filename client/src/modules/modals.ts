import type {
    ActivityItem,
    CertificationItem,
    PortfolioData,
    ProjectItem,
    SkillPillar
} from '../types/portfolio';

export interface DialogPayload {
    badge: string;
    meta?: string;
    title: string;
    imgSrc?: string | null;
    imgAlt?: string;
    overview: string;
    calloutLabel?: string;
    calloutBody?: string;
    listLabel?: string;
    listItems?: string[];
    tags?: string[];
    ctaLabel?: string;
    ctaHref?: string | null;
    secondaryCtaLabel?: string;
    secondaryCtaHref?: string | null;
}

let dialogEl: HTMLDialogElement | null = null;

export function initModals() {
    dialogEl = document.getElementById('detail-dialog') as HTMLDialogElement | null;
    const closeBtn = document.getElementById('dlg-close-btn');

    if (!dialogEl) return;

    closeBtn?.addEventListener('click', () => dialogEl?.close());

    // Light dismiss when clicking outside the card (on the dialog backdrop)
    dialogEl.addEventListener('click', (e) => {
        if (e.target === dialogEl) {
            dialogEl?.close();
        }
    });
}

export function openDetailDialog(payload: DialogPayload) {
    if (!dialogEl) return;

    const badgeEl = document.getElementById('dlg-badge');
    const metaEl = document.getElementById('dlg-meta');
    const titleEl = document.getElementById('dlg-title');
    const imgWrap = document.getElementById('dlg-img-wrap');
    const imgEl = document.getElementById('dlg-img') as HTMLImageElement | null;
    const overviewWrap = document.getElementById('dlg-overview-wrap');
    const descEl = document.getElementById('dlg-desc');
    const calloutEl = document.getElementById('dlg-callout');
    const calloutLabelEl = document.getElementById('dlg-callout-label');
    const calloutBodyEl = document.getElementById('dlg-callout-body');
    const listWrap = document.getElementById('dlg-list-wrap');
    const listLabelEl = document.getElementById('dlg-list-label');
    const listEl = document.getElementById('dlg-list');
    const tagsWrap = document.getElementById('dlg-tags-wrap');
    const tagsEl = document.getElementById('dlg-tags');
    const ctaEl = document.getElementById('dlg-cta') as HTMLAnchorElement | null;
    const ctaLabelEl = document.getElementById('dlg-cta-label');
    const secondaryCtaEl = document.getElementById('dlg-secondary-cta') as HTMLAnchorElement | null;
    const secondaryCtaLabelEl = document.getElementById('dlg-secondary-cta-label');

    if (badgeEl) badgeEl.textContent = payload.badge;
    if (metaEl) metaEl.textContent = payload.meta || '';
    if (titleEl) titleEl.textContent = payload.title;

    if (imgWrap && imgEl) {
        if (payload.imgSrc) {
            imgWrap.classList.remove('hidden');
            imgEl.src = payload.imgSrc;
            imgEl.alt = payload.imgAlt || payload.title;
            imgEl.onerror = () => {
                imgWrap.classList.add('hidden');
            };
        } else {
            imgWrap.classList.add('hidden');
            imgEl.src = '';
        }
    }

    if (overviewWrap && descEl) {
        if (payload.overview) {
            overviewWrap.classList.remove('hidden');
            descEl.textContent = payload.overview;
        } else {
            overviewWrap.classList.add('hidden');
        }
    }

    if (calloutEl && calloutLabelEl && calloutBodyEl) {
        if (payload.calloutBody) {
            calloutEl.classList.remove('hidden');
            calloutLabelEl.textContent = payload.calloutLabel || 'Problem Addressed';
            calloutBodyEl.textContent = payload.calloutBody;
        } else {
            calloutEl.classList.add('hidden');
        }
    }

    if (listWrap && listLabelEl && listEl) {
        if (payload.listItems && payload.listItems.length > 0) {
            listWrap.classList.remove('hidden');
            listLabelEl.textContent = payload.listLabel || 'Key Highlights';
            listEl.innerHTML = payload.listItems.map((item) => `<li>${escapeHtml(item)}</li>`).join('');
        } else {
            listWrap.classList.add('hidden');
        }
    }

    if (tagsWrap && tagsEl) {
        if (payload.tags && payload.tags.length > 0) {
            tagsWrap.classList.remove('hidden');
            tagsEl.innerHTML = payload.tags
                .map(
                    (tag) =>
                        `<span class="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-mono text-[11px] font-semibold">${escapeHtml(tag)}</span>`
                )
                .join('');
        } else {
            tagsWrap.classList.add('hidden');
        }
    }

    if (ctaEl && ctaLabelEl) {
        if (payload.ctaHref) {
            ctaEl.classList.remove('hidden');
            ctaEl.href = payload.ctaHref;
            ctaLabelEl.textContent = payload.ctaLabel || 'Open Link';
        } else {
            ctaEl.classList.add('hidden');
        }
    }

    if (secondaryCtaEl && secondaryCtaLabelEl) {
        if (payload.secondaryCtaHref) {
            secondaryCtaEl.classList.remove('hidden');
            secondaryCtaEl.href = payload.secondaryCtaHref;
            secondaryCtaLabelEl.textContent = payload.secondaryCtaLabel || 'Source Code';
        } else {
            secondaryCtaEl.classList.add('hidden');
        }
    }

    if (!dialogEl.open) {
        dialogEl.showModal();
    }
}

export function openProjectDialog(project: ProjectItem) {
    const ghObj = project.github && typeof project.github === 'object' ? project.github : null;
    const ghUrl =
        ghObj?.repoUrl ||
        (typeof project.github === 'string' ? project.github : undefined) ||
        (project.githubRepo?.startsWith('http') ? project.githubRepo : undefined);

    openDetailDialog({
        badge: project.category || 'PROJECT',
        meta: ghObj?.stars ? `${project.date || ''} • ★ ${ghObj.stars}`.trim() : project.date,
        title: project.heading,
        imgSrc: project.imgSrc,
        imgAlt: `${project.heading} Preview`,
        overview: project.description,
        calloutLabel: 'Problem Addressed',
        calloutBody: project.problem || undefined,
        listLabel: 'Key Highlights',
        listItems: project.highlights,
        tags: project.tech.map((t) => t.title),
        ctaLabel: 'View Live App',
        ctaHref: project.linkTo || ghObj?.liveUrl || undefined,
        secondaryCtaLabel: 'GitHub Repo',
        secondaryCtaHref: ghUrl
    });
}

export function openSkillPillarDialog(pillar: SkillPillar, data: PortfolioData) {
    const matchingSkills = data.skills.filter((s) => s.pillar === pillar.title || pillar.skills.includes(s.name));
    openDetailDialog({
        badge: 'SKILL PILLAR',
        meta: `${pillar.skills.length} Technologies`,
        title: pillar.title,
        overview: pillar.description || `Core tools and technologies used across ${pillar.title}.`,
        tags: pillar.skills,
        listLabel: 'Verified Sources',
        listItems: matchingSkills
            .filter((s) => s.source === 'both')
            .map((s) => `${s.name} (Resume & GitHub)`)
            .slice(0, 6)
    });
}

export function openCertificationDialog(cert: CertificationItem) {
    openDetailDialog({
        badge: cert.issuer || 'CERTIFICATION',
        meta: 'Verified Credential',
        title: cert.name,
        imgSrc: cert.imgSrc,
        imgAlt: cert.name,
        overview: `Credential issued by ${cert.issuer || 'Verified Provider'}.`,
        listLabel: 'Key Outcomes & Skills Learned',
        listItems: cert.tasks,
        tags: cert.badges,
        ctaLabel: 'View Certificate',
        ctaHref: cert.source || undefined
    });
}

export function openActivityDialog(activity: ActivityItem) {
    openDetailDialog({
        badge: activity.category === 'art' ? 'FINE ARTS' : 'ATHLETICS',
        meta: activity.level || 'Achievement',
        title: activity.name,
        imgSrc: activity.imgSrc,
        imgAlt: activity.name,
        overview: `${activity.level || 'Verified'} recognition in ${activity.category === 'art' ? 'Fine Arts & Poster Making' : 'Track & Field Sprinting'}.`,
        tags: [activity.category === 'art' ? 'Creative Craft' : 'Track & Field', activity.level || 'Award']
    });
}

function escapeHtml(text: string): string {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
