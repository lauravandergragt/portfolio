(() => {
    'use strict';

    const STORAGE_KEY = 'laura-portfolio-motion';
    const root = document.documentElement;
    const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    /* ----------------------------------------------------------------------
       Beweging: OS-instelling én eigen pauzeknop (werkt ook zonder script.js)
       ---------------------------------------------------------------------- */
    const motionAllowed = () => {
        if (reduceMotionQuery.matches || root.dataset.motion === 'paused') return false;
        try {
            return window.localStorage.getItem(STORAGE_KEY) !== 'paused';
        } catch (error) {
            return true;
        }
    };

    /* ----------------------------------------------------------------------
       Springen naar het contactblok (#contact)
       ---------------------------------------------------------------------- */
    const target = document.getElementById('contact');

    if (target) {
        const heading = target.querySelector('h2') || target;
        if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');

        const goToContact = (smooth) => {
            // scrollIntoView houdt rekening met scroll-padding-top (sticky header)
            target.scrollIntoView({
                behavior: smooth && motionAllowed() ? 'smooth' : 'auto',
                block: 'start'
            });
            // Focus mee verplaatsen, zodat toetsenbord- en screenreadergebruikers op de juiste plek verder gaan
            heading.focus({ preventScroll: true });
        };

        // Alleen links naar #contact op déze pagina afvangen; alles anders (bv. ../index.html#contact) laten we met rust
        document.addEventListener('click', (event) => {
            if (event.defaultPrevented || event.button !== 0) return;
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

            const link = event.target.closest('a[href]');
            if (!link || link.target === '_blank' || link.hasAttribute('download')) return;

            let url;
            try {
                url = new URL(link.href, window.location.href);
            } catch (error) {
                return;
            }

            if (url.hash !== '#contact') return;
            if (url.origin !== window.location.origin || url.pathname !== window.location.pathname) return;

            event.preventDefault();
            goToContact(true);

            if (window.location.hash !== '#contact') {
                try {
                    window.history.pushState(null, '', '#contact');
                } catch (error) {
                    window.location.hash = '#contact';
                }
            }
        });

        // Terug/vooruit en handmatig aangepaste hash
        window.addEventListener('hashchange', () => {
            if (window.location.hash === '#contact') goToContact(true);
        });

        // Aankomen via bv. index.html#contact: opnieuw positioneren zodra afbeeldingen de layout hebben verschoven
        const onLoad = () => {
            if (window.location.hash === '#contact') goToContact(false);
        };

        if (document.readyState === 'complete') {
            onLoad();
        } else {
            window.addEventListener('load', onLoad);
        }
    }

    /* ----------------------------------------------------------------------
       E-mailadres kopiëren
       ---------------------------------------------------------------------- */
    const copyButtons = Array.from(document.querySelectorAll('[data-copy]'));
    const status = document.getElementById('copy-status');
    let statusTimer;

    const say = (message) => {
        if (!status) return;
        status.textContent = message;
        window.clearTimeout(statusTimer);
        statusTimer = window.setTimeout(() => { status.textContent = ''; }, 4000);
    };

    const fallbackCopy = (text) => {
        const field = document.createElement('textarea');
        field.value = text;
        field.setAttribute('readonly', '');
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.appendChild(field);
        field.select();

        let ok = false;
        try {
            ok = document.execCommand('copy');
        } catch (error) {
            ok = false;
        }

        field.remove();
        return ok;
    };

    const copyText = async (text) => {
        if (navigator.clipboard && window.isSecureContext) {
            try {
                await navigator.clipboard.writeText(text);
                return true;
            } catch (error) {
                /* val terug op de oude methode */
            }
        }
        return fallbackCopy(text);
    };

    copyButtons.forEach((button) => {
        button.addEventListener('click', async () => {
            const text = button.dataset.copy;
            const ok = await copyText(text);

            if (ok) {
                button.classList.add('is-copied');
                window.setTimeout(() => button.classList.remove('is-copied'), 2000);
                say(`E-mailadres gekopieerd: ${text}`);
            } else {
                say('Kopiëren is niet gelukt. Selecteer het adres handmatig.');
            }
        });
    });
})();