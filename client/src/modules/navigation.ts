export function initNavigation() {
    initThemeToggle();
    initScrollProgress();
    initScrollSpy();
    initRevealObserver();
    initMobileMenu();
}

function getSystemPrefersDark(): boolean {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
}

function applyTheme(stored: 'light' | 'dark' | null) {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
        meta.setAttribute('content', stored ?? 'light dark');
    }
    const effective = stored ?? (getSystemPrefersDark() ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark', effective === 'dark');
    document.documentElement.classList.toggle('light', effective !== 'dark');
}

function initThemeToggle() {
    const toggleBtn = document.getElementById('theme-toggle');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            const isCurrentlyDark = document.documentElement.classList.contains('dark');
            const target: 'light' | 'dark' = isCurrentlyDark ? 'light' : 'dark';
            const systemScheme: 'light' | 'dark' = getSystemPrefersDark() ? 'dark' : 'light';

            try {
                if (target === systemScheme) {
                    localStorage.removeItem('color-scheme');
                    applyTheme(null);
                } else {
                    localStorage.setItem('color-scheme', target);
                    applyTheme(target);
                }
            } catch {
                applyTheme(target);
            }
        });
    }

    // Stay in sync with OS changes when no explicit override is stored
    if (window.matchMedia) {
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        mq.addEventListener('change', () => {
            try {
                const stored = localStorage.getItem('color-scheme');
                if (stored !== 'light' && stored !== 'dark') {
                    applyTheme(null);
                }
            } catch {
                applyTheme(null);
            }
        });
    }

    // Sync across tabs
    window.addEventListener('storage', (event) => {
        if (event.key === 'color-scheme') {
            const val = event.newValue === 'dark' || event.newValue === 'light' ? event.newValue : null;
            applyTheme(val);
        }
    });
}

function initScrollProgress() {
    const bar = document.getElementById('scroll-progress');
    if (!bar) return;

    const update = () => {
        const scrollTop = window.scrollY;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
        bar.style.width = `${pct}%`;
    };

    window.addEventListener('scroll', update, { passive: true });
    update();
}

function initScrollSpy() {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('main section[id]'));
    const navLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('#desktop-nav .nav-link'));
    if (sections.length === 0 || navLinks.length === 0) return;

    const activeClasses = ['text-indigo-700', 'bg-indigo-50', 'font-semibold', 'dark:text-white', 'dark:bg-slate-800/90'];
    const inactiveClasses = ['hover:text-slate-900', 'hover:bg-slate-100', 'dark:hover:text-white', 'dark:hover:bg-slate-800/60'];

    const setActive = (id: string) => {
        navLinks.forEach((link) => {
            const match = link.getAttribute('href') === `#${id}`;
            if (match) {
                link.classList.add(...activeClasses);
                link.classList.remove(...inactiveClasses);
                link.setAttribute('aria-current', 'true');
            } else {
                link.classList.remove(...activeClasses);
                link.classList.add(...inactiveClasses);
                link.removeAttribute('aria-current');
            }
        });
    };

    const observer = new IntersectionObserver(
        (entries) => {
            const visible = entries
                .filter((e) => e.isIntersecting)
                .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
            if (visible.length > 0) {
                const id = visible[0].target.id;
                if (navLinks.some((l) => l.getAttribute('href') === `#${id}`)) {
                    setActive(id);
                }
            }
        },
        { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.25, 0.5] }
    );

    sections.forEach((sec) => observer.observe(sec));
}

function initRevealObserver() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
    }

    const targets = document.querySelectorAll<HTMLElement>('.reveal');
    if (targets.length === 0 || !('IntersectionObserver' in window)) return;

    targets.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top > window.innerHeight * 0.92) {
            el.classList.add('reveal-pending');
        }
    });

    const observer = new IntersectionObserver(
        (entries, obs) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.remove('reveal-pending');
                    obs.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );

    targets.forEach((el) => observer.observe(el));
}

function initMobileMenu() {
    const menuBtn = document.getElementById('menu-toggle');
    const closeBtn = document.getElementById('close-menu');
    const mobileMenu = document.getElementById('mobile-menu');
    const mobileLinks = document.querySelectorAll('.nav-link-mobile');

    if (!menuBtn || !mobileMenu) return;

    function setOpen(open: boolean) {
        mobileMenu?.classList.toggle('active', open);
        menuBtn?.setAttribute('aria-expanded', String(open));
        document.body.style.overflow = open ? 'hidden' : '';
    }

    menuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        setOpen(!mobileMenu.classList.contains('active'));
    });

    closeBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        setOpen(false);
    });

    mobileLinks.forEach((link) => {
        link.addEventListener('click', () => setOpen(false));
    });

    mobileMenu.addEventListener('click', (e) => {
        if (e.target === mobileMenu) setOpen(false);
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && mobileMenu.classList.contains('active')) {
            setOpen(false);
        }
    });
}
