(() => {
    'use strict';

    const root = document.documentElement;
    const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const STORAGE_KEY = 'laura-portfolio-motion';

    /* ----------------------------------------------------------------------
       Hulpfuncties
       ---------------------------------------------------------------------- */
    const readPreference = () => {
        try { return window.localStorage.getItem(STORAGE_KEY); } catch (error) { return null; }
    };

    const writePreference = (value) => {
        try { window.localStorage.setItem(STORAGE_KEY, value); } catch (error) { /* opslag niet beschikbaar */ }
    };

    const motionAllowed = () => !reduceMotionQuery.matches && root.dataset.motion !== 'paused';

    /* ----------------------------------------------------------------------
       Scroll-reveals
       ---------------------------------------------------------------------- */
    const revealItems = Array.from(document.querySelectorAll('[data-reveal]'));
    let observer = null;

    const showItem = (item) => item.classList.add('is-visible');

    const showAll = () => {
        if (observer) observer.disconnect();
        revealItems.forEach(showItem);
    };

    const setupReveal = () => {
        if (!motionAllowed() || !('IntersectionObserver' in window)) {
            showAll();
            return;
        }

        observer = new IntersectionObserver((entries) => {
            entries
                .filter((entry) => entry.isIntersecting)
                .forEach((entry, index) => {
                    // Lichte stagger voor items die tegelijk in beeld komen
                    entry.target.style.setProperty('--reveal-delay', `${Math.min(index, 5) * 90}ms`);
                    showItem(entry.target);
                    observer.unobserve(entry.target);
                });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });

        revealItems.forEach((item) => {
            if (!item.classList.contains('is-visible')) observer.observe(item);
        });
    };

    /* ----------------------------------------------------------------------
       Pauzeknop voor animaties
       ---------------------------------------------------------------------- */
    const motionToggle = document.querySelector('.motion-toggle');

    const applyMotion = (paused) => {
        root.dataset.motion = paused ? 'paused' : 'full';
        if (motionToggle) motionToggle.setAttribute('aria-pressed', String(paused));
        if (paused) showAll();
    };

    applyMotion(readPreference() === 'paused');

    if (motionToggle) {
        motionToggle.addEventListener('click', () => {
            const paused = root.dataset.motion !== 'paused';
            applyMotion(paused);
            writePreference(paused ? 'paused' : 'full');
        });
    }

    const onReduceChange = () => { if (reduceMotionQuery.matches) showAll(); };
    if (reduceMotionQuery.addEventListener) {
        reduceMotionQuery.addEventListener('change', onReduceChange);
    } else if (reduceMotionQuery.addListener) {
        reduceMotionQuery.addListener(onReduceChange);
    }

    setupReveal();

    /* ----------------------------------------------------------------------
       Projectslider en filter (alleen op de homepage aanwezig)
       ---------------------------------------------------------------------- */
    const slider = document.getElementById('project-slider');

    if (slider) {
        const slides = Array.from(slider.querySelectorAll('.project-slide'));
        const prevButton = document.querySelector('.slider-prev');
        const nextButton = document.querySelector('.slider-next');
        const filterInputs = Array.from(document.querySelectorAll('input[name="filter"]'));
        const status = document.getElementById('filter-status');

        const setDisabled = (button, disabled) => {
            if (button) button.setAttribute('aria-disabled', String(disabled));
        };

        const stepSize = () => {
            const first = slides.find((slide) => !slide.hidden);
            if (!first) return slider.clientWidth;
            const gap = parseFloat(window.getComputedStyle(slider).columnGap) || 0;
            return first.getBoundingClientRect().width + gap;
        };

        const updateButtons = () => {
            const maxScroll = slider.scrollWidth - slider.clientWidth;
            setDisabled(prevButton, slider.scrollLeft <= 2);
            setDisabled(nextButton, slider.scrollLeft >= maxScroll - 2);
        };

        const scrollSlider = (direction) => {
            slider.scrollBy({
                left: direction * stepSize(),
                behavior: motionAllowed() ? 'smooth' : 'auto'
            });
        };

        if (prevButton) {
            prevButton.addEventListener('click', () => {
                if (prevButton.getAttribute('aria-disabled') !== 'true') scrollSlider(-1);
            });
        }

        if (nextButton) {
            nextButton.addEventListener('click', () => {
                if (nextButton.getAttribute('aria-disabled') !== 'true') scrollSlider(1);
            });
        }

        let ticking = false;
        slider.addEventListener('scroll', () => {
            if (ticking) return;
            ticking = true;
            window.requestAnimationFrame(() => {
                updateButtons();
                ticking = false;
            });
        }, { passive: true });

        if ('ResizeObserver' in window) {
            new ResizeObserver(updateButtons).observe(slider);
        } else {
            window.addEventListener('resize', updateButtons);
        }

        // Filter: native radioknoppen, pijltjestoetsen werken vanzelf
        const applyFilter = (input) => {
            const filter = input.value;
            let count = 0;

            slides.forEach((slide) => {
                const show = filter === 'all' || slide.dataset.category === filter;
                slide.hidden = !show;
                if (show) count += 1;
            });

            slider.scrollTo({ left: 0, behavior: 'auto' });
            updateButtons();

            if (status) {
                const label = filter === 'all' ? '' : ` voor ${input.nextElementSibling.textContent.trim()}`;
                status.textContent = `${count} ${count === 1 ? 'project' : 'projecten'} getoond${label}.`;
            }
        };

        filterInputs.forEach((input) => {
            input.addEventListener('change', () => applyFilter(input));
        });

        updateButtons();
    }
})();