/* ==========================================================================
   미래복지재정연구소 공식 홈페이지 - Shared JavaScript
   Navigation, Persistent Accessibility Toolbar, Sliders, Lightbox, Inquiry
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    document.documentElement.classList.add('js-ready');

    // ======================================================================
    // 1. Header Scroll State & Mobile Navigation Drawer
    // ======================================================================
    const header = document.getElementById('site-header');
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mainNav = document.getElementById('main-nav');

    if (header) {
        const onScroll = () => {
            header.classList.toggle('scrolled', window.scrollY > 24);
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
    }

    if (mobileMenuBtn && header) {
        mobileMenuBtn.addEventListener('click', () => {
            const isOpen = header.classList.toggle('nav-open');
            mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
            mobileMenuBtn.setAttribute('aria-label', isOpen ? '메뉴 닫기' : '메뉴 열기');
        });

        if (mainNav) {
            mainNav.querySelectorAll('a').forEach(link => {
                link.addEventListener('click', () => {
                    header.classList.remove('nav-open');
                    mobileMenuBtn.setAttribute('aria-expanded', 'false');
                });
            });
        }
    }

    // Subnav active pill update on click
    const subnavPills = document.querySelectorAll('.subnav-pill');
    if (subnavPills.length) {
        subnavPills.forEach(pill => {
            pill.addEventListener('click', () => {
                subnavPills.forEach(p => p.classList.remove('active'));
                pill.classList.add('active');
            });
        });
    }

    // ======================================================================
    // 2. Subtle Scroll Reveal (IntersectionObserver)
    // ======================================================================
    const revealEls = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    obs.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -30px 0px' });

        revealEls.forEach(el => observer.observe(el));
    } else {
        revealEls.forEach(el => el.classList.add('is-visible'));
    }

    // ======================================================================
    // 3. Persistent Web Accessibility Toolbar (Shared Across All 6 Pages)
    // ======================================================================
    const toolbar = document.getElementById('accessibility-toolbar');
    const floatBtn = document.getElementById('accessibility-float-btn');
    const closeBarBtn = document.getElementById('access-close-btn');

    const btnFontSmall = document.getElementById('access-font-small');
    const btnFontNormal = document.getElementById('access-font-normal');
    const btnFontLarge = document.getElementById('access-font-large');

    const btnThemeNormal = document.getElementById('access-theme-normal');
    const btnThemeContrast = document.getElementById('access-theme-contrast');
    const btnThemeSoothing = document.getElementById('access-theme-soothing');

    const btnEasyLang = document.getElementById('access-easy-lang');
    const btnTTS = document.getElementById('access-tts');

    const STORAGE_KEYS = {
        toolbarOpen: 'fwfri-access-toolbar-open',
        font: 'fwfri-access-font',
        theme: 'fwfri-access-theme',
        easyLang: 'fwfri-access-easy-lang',
        tts: 'fwfri-access-tts'
    };

    let state = {
        toolbarOpen: localStorage.getItem(STORAGE_KEYS.toolbarOpen) === 'true',
        font: localStorage.getItem(STORAGE_KEYS.font) || 'normal',
        theme: localStorage.getItem(STORAGE_KEYS.theme) || 'normal',
        easyLang: localStorage.getItem(STORAGE_KEYS.easyLang) === 'true',
        tts: localStorage.getItem(STORAGE_KEYS.tts) === 'true'
    };

    function syncToolbarHeight() {
        if (!toolbar) return;
        const height = state.toolbarOpen ? toolbar.offsetHeight : 0;
        document.documentElement.style.setProperty('--access-bar-height', `${height}px`);
    }

    function applyToolbarState() {
        if (toolbar) {
            toolbar.classList.toggle('open', state.toolbarOpen);
            toolbar.setAttribute('aria-hidden', String(!state.toolbarOpen));
        }
        if (floatBtn) {
            floatBtn.classList.toggle('active-bar', state.toolbarOpen);
            floatBtn.setAttribute('aria-expanded', String(state.toolbarOpen));
        }
        requestAnimationFrame(syncToolbarHeight);
    }

    function applyFont(size) {
        state.font = size;
        localStorage.setItem(STORAGE_KEYS.font, size);
        document.documentElement.classList.remove('font-size-small', 'font-size-large');
        if (size === 'small') document.documentElement.classList.add('font-size-small');
        if (size === 'large') document.documentElement.classList.add('font-size-large');

        [
            [btnFontSmall, size === 'small'],
            [btnFontNormal, size === 'normal'],
            [btnFontLarge, size === 'large']
        ].forEach(([btn, active]) => {
            if (btn) btn.classList.toggle('active', active);
        });
    }

    function applyTheme(theme) {
        state.theme = theme;
        localStorage.setItem(STORAGE_KEYS.theme, theme);
        document.body.classList.remove('theme-high-contrast', 'theme-low-stim');
        if (theme === 'contrast') document.body.classList.add('theme-high-contrast');
        if (theme === 'soothing') document.body.classList.add('theme-low-stim');

        [
            [btnThemeNormal, theme === 'normal'],
            [btnThemeContrast, theme === 'contrast'],
            [btnThemeSoothing, theme === 'soothing']
        ].forEach(([btn, active]) => {
            if (btn) btn.classList.toggle('active', active);
        });
    }

    function applyEasyLang(active) {
        state.easyLang = active;
        localStorage.setItem(STORAGE_KEYS.easyLang, String(active));
        document.body.classList.toggle('easy-lang-active', active);
        if (btnEasyLang) {
            btnEasyLang.setAttribute('aria-pressed', String(active));
            const label = btnEasyLang.querySelector('.toggle-text');
            if (label) label.textContent = active ? '켜짐' : '꺼짐';
        }
    }

    let currentSpokenEl = null;

    function stopTTS() {
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
        }
        if (currentSpokenEl) {
            currentSpokenEl.classList.remove('tts-speaking');
            currentSpokenEl = null;
        }
    }

    function speakText(text, targetEl) {
        if (!('speechSynthesis' in window) || !text) return;
        stopTTS();
        const utter = new SpeechSynthesisUtterance(text.trim());
        utter.lang = 'ko-KR';
        utter.rate = 0.98;
        if (targetEl) {
            currentSpokenEl = targetEl;
            targetEl.classList.add('tts-speaking');
        }
        utter.onend = () => {
            if (currentSpokenEl) {
                currentSpokenEl.classList.remove('tts-speaking');
                currentSpokenEl = null;
            }
        };
        window.speechSynthesis.speak(utter);
    }

    function applyTTS(active, announce = false) {
        state.tts = active;
        localStorage.setItem(STORAGE_KEYS.tts, String(active));
        document.body.classList.toggle('tts-active', active);
        if (btnTTS) {
            btnTTS.setAttribute('aria-pressed', String(active));
            const label = btnTTS.querySelector('.toggle-text');
            if (label) label.textContent = active ? '켜짐' : '꺼짐';
        }
        if (!active) {
            stopTTS();
        } else if (announce) {
            speakText('음성 안내가 켜졌습니다. 원하시는 제목이나 문단을 클릭하시면 읽어 드립니다.');
        }
    }

    if (floatBtn) {
        floatBtn.addEventListener('click', () => {
            state.toolbarOpen = !state.toolbarOpen;
            localStorage.setItem(STORAGE_KEYS.toolbarOpen, String(state.toolbarOpen));
            applyToolbarState();
        });
    }

    if (closeBarBtn) {
        closeBarBtn.addEventListener('click', () => {
            state.toolbarOpen = false;
            localStorage.setItem(STORAGE_KEYS.toolbarOpen, 'false');
            applyToolbarState();
        });
    }

    if (btnFontSmall) btnFontSmall.addEventListener('click', () => { applyFont('small'); requestAnimationFrame(optimizeShortTwoLineWraps); });
    if (btnFontNormal) btnFontNormal.addEventListener('click', () => { applyFont('normal'); requestAnimationFrame(optimizeShortTwoLineWraps); });
    if (btnFontLarge) btnFontLarge.addEventListener('click', () => { applyFont('large'); requestAnimationFrame(optimizeShortTwoLineWraps); });

    if (btnThemeNormal) btnThemeNormal.addEventListener('click', () => applyTheme('normal'));
    if (btnThemeContrast) btnThemeContrast.addEventListener('click', () => applyTheme('contrast'));
    if (btnThemeSoothing) btnThemeSoothing.addEventListener('click', () => applyTheme('soothing'));

    if (btnEasyLang) btnEasyLang.addEventListener('click', () => applyEasyLang(!state.easyLang));
    if (btnTTS) btnTTS.addEventListener('click', () => applyTTS(!state.tts, true));

    // Read clicked text blocks when TTS mode is active
    document.addEventListener('click', (e) => {
        if (!state.tts) return;
        if (e.target.closest('#accessibility-toolbar') || e.target.closest('#accessibility-float-btn')) return;
        if (e.target.closest('a, button, input, select, textarea')) return;

        const readable = e.target.closest('h1, h2, h3, h4, p, li');
        if (readable && readable.textContent.trim().length > 2) {
            speakText(readable.textContent, readable);
        }
    });

    window.addEventListener('resize', syncToolbarHeight);

    // Initialize saved preferences on load
    applyToolbarState();
    applyFont(state.font);
    applyTheme(state.theme);
    applyEasyLang(state.easyLang);
    applyTTS(state.tts, false);

    // ======================================================================
    // 4. Story Sliders & Home Hero ODA Slider
    // ======================================================================
    document.querySelectorAll('.story-slider, .hero-oda-slider').forEach(slider => {
        const slides = slider.querySelectorAll('.story-slide, .hero-slide');
        const dots = slider.querySelectorAll('.slider-dot');
        const prev = slider.querySelector('.slider-nav-btn.prev');
        const next = slider.querySelector('.slider-nav-btn.next');
        if (slides.length <= 1) return;

        const intervalMs = slider.classList.contains('hero-oda-slider') ? 4500 : 5000;
        let idx = 0;
        let timer = null;

        const goTo = (nextIdx) => {
            slides[idx].classList.remove('active');
            if (dots[idx]) {
                dots[idx].classList.remove('active');
                dots[idx].setAttribute('aria-selected', 'false');
            }
            idx = (nextIdx + slides.length) % slides.length;
            slides[idx].classList.add('active');
            if (dots[idx]) {
                dots[idx].classList.add('active');
                dots[idx].setAttribute('aria-selected', 'true');
            }
        };

        const startAuto = () => {
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
            stopAuto();
            timer = setInterval(() => goTo(idx + 1), intervalMs);
        };

        const stopAuto = () => {
            if (timer) {
                clearInterval(timer);
                timer = null;
            }
        };

        if (prev) prev.addEventListener('click', (e) => { e.stopPropagation(); goTo(idx - 1); startAuto(); });
        if (next) next.addEventListener('click', (e) => { e.stopPropagation(); goTo(idx + 1); startAuto(); });
        dots.forEach((dot, i) => {
            dot.addEventListener('click', (e) => { e.stopPropagation(); goTo(i); startAuto(); });
        });

        slider.addEventListener('mouseenter', stopAuto);
        slider.addEventListener('mouseleave', startAuto);
        startAuto();
    });

    // ======================================================================
    // 5. Research Category Filter (research.html)
    // ======================================================================
    const filterBtns = document.querySelectorAll('.filter-btn');
    const researchCards = document.querySelectorAll('.research-card');

    if (filterBtns.length && researchCards.length) {
        filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const cat = btn.dataset.filter;
                filterBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                researchCards.forEach(card => {
                    const match = cat === 'all' || card.dataset.category === cat;
                    card.classList.toggle('hidden-card', !match);
                });
            });
        });
    }

    // ======================================================================
    // 6. Image Lightbox Modal & YouTube Video Modal
    // ======================================================================
    const imgModal = document.getElementById('img-modal');
    const modalImage = document.getElementById('modal-image');
    const modalCaption = document.getElementById('modal-img-caption');
    const imgModalClose = document.getElementById('img-modal-close');

    if (imgModal && modalImage) {
        document.querySelectorAll('[data-lightbox-src]').forEach(el => {
            el.addEventListener('click', (e) => {
                if (e.target.closest('.slider-nav-btn') || e.target.closest('.slider-dot')) return;
                const src = el.getAttribute('data-lightbox-src');
                const caption = el.getAttribute('data-lightbox-caption') || el.querySelector('img')?.alt || '';
                modalImage.src = src;
                modalImage.alt = caption;
                if (modalCaption) modalCaption.textContent = caption;
                imgModal.classList.add('active');
            });
        });

        const closeImgModal = () => imgModal.classList.remove('active');
        if (imgModalClose) imgModalClose.addEventListener('click', closeImgModal);
        imgModal.addEventListener('click', (e) => { if (e.target === imgModal) closeImgModal(); });
    }

    const videoModal = document.getElementById('video-modal');
    const videoContainer = document.getElementById('youtube-player-container');
    const videoTitle = document.getElementById('modal-video-title');
    const videoDirectLink = document.getElementById('modal-youtube-link');
    const videoModalClose = document.getElementById('video-modal-close');

    if (videoModal && videoContainer) {
        const closeVideoModal = () => {
            videoModal.classList.remove('active');
            videoContainer.innerHTML = '';
        };

        document.querySelectorAll('[data-youtube-id]').forEach(card => {
            card.addEventListener('click', () => {
                const videoId = card.getAttribute('data-youtube-id');
                const title = card.getAttribute('data-video-title') || '공식 영상';
                if (videoTitle) videoTitle.textContent = title;
                if (videoDirectLink) videoDirectLink.href = `https://www.youtube.com/watch?v=${videoId}`;
                videoContainer.innerHTML = `<iframe src="https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0" title="${title}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`;
                videoModal.classList.add('active');
            });
        });

        if (videoModalClose) videoModalClose.addEventListener('click', closeVideoModal);
        videoModal.addEventListener('click', (e) => { if (e.target === videoModal) closeVideoModal(); });
    }

    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (imgModal) imgModal.classList.remove('active');
            if (videoModal) {
                videoModal.classList.remove('active');
                if (videoContainer) videoContainer.innerHTML = '';
            }
        }
    });

    // ======================================================================
    // 7. Official Inquiry Form (contact.html)
    // ======================================================================
    const inquiryForm = document.getElementById('official-inquiry-form');
    const formStatus = document.getElementById('form-status');
    const copyInquiryBtn = document.getElementById('copy-inquiry-btn');
    const downloadInquiryBtn = document.getElementById('download-inquiry-btn');
    const copyEmailBtn = document.getElementById('copy-email-btn');

    // Pre-select topic from URL query string (?topic=...)
    const topicSelect = document.getElementById('inquiry-topic');
    if (topicSelect) {
        const params = new URLSearchParams(window.location.search);
        const requestedTopic = params.get('topic');
        if (requestedTopic) {
            Array.from(topicSelect.options).forEach(opt => {
                if (opt.value.includes(requestedTopic) || opt.textContent.includes(requestedTopic)) {
                    topicSelect.value = opt.value;
                }
            });
        }
    }

    if (copyEmailBtn) {
        copyEmailBtn.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText('ggkyh6670@gmail.com');
                copyEmailBtn.textContent = '복사 완료';
                setTimeout(() => { copyEmailBtn.textContent = '이메일 복사'; }, 2000);
            } catch {
                alert('이메일 주소: ggkyh6670@gmail.com');
            }
        });
    }

    function buildInquiryText() {
        const org = document.getElementById('inquiry-org')?.value.trim() || '';
        const name = document.getElementById('inquiry-name')?.value.trim() || '';
        const email = document.getElementById('inquiry-email')?.value.trim() || '';
        const topic = document.getElementById('inquiry-topic')?.value || '';
        const schedule = document.getElementById('inquiry-schedule')?.value.trim() || '협의 희망';
        const message = document.getElementById('inquiry-message')?.value.trim() || '';

        return [
            '[미래복지재정연구소 공식 문의]',
            `1. 기관/단체명: ${org}`,
            `2. 담당자명: ${name}`,
            `3. 회신 이메일: ${email}`,
            `4. 문의 분야: ${topic}`,
            `5. 희망 시기/대상: ${schedule}`,
            '6. 상세 문의 내용:',
            message
        ].join('\n');
    }

    if (inquiryForm) {
        inquiryForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (!inquiryForm.reportValidity()) return;

            const org = document.getElementById('inquiry-org').value.trim();
            const topic = document.getElementById('inquiry-topic').value;
            const subject = `[미래복지재정연구소 문의] ${topic} - ${org}`;
            const body = buildInquiryText();

            const mailtoUrl = `mailto:ggkyh6670@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
            window.location.href = mailtoUrl;

            if (formStatus) {
                formStatus.textContent = '기본 메일 앱을 열었습니다. 웹메일을 사용 중이시면 아래 "문의 내용 복사" 후 ggkyh6670@gmail.com으로 발송해 주세요.';
            }
        });

        if (copyInquiryBtn) {
            copyInquiryBtn.addEventListener('click', async () => {
                if (!inquiryForm.reportValidity()) return;
                const text = buildInquiryText();
                try {
                    await navigator.clipboard.writeText(text);
                    if (formStatus) {
                        formStatus.textContent = '문의 내용이 클립보드에 복사되었습니다. ggkyh6670@gmail.com으로 붙여넣어 보내실 수 있습니다.';
                    }
                } catch {
                    if (formStatus) {
                        formStatus.textContent = '복사 권한이 제한되어 있습니다. "문의서 파일 저장" 버튼을 이용해 주세요.';
                    }
                }
            });
        }

        if (downloadInquiryBtn) {
            downloadInquiryBtn.addEventListener('click', () => {
                if (!inquiryForm.reportValidity()) return;
                const text = buildInquiryText();
                const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = '미래복지재정연구소_문의서.txt';
                document.body.appendChild(a);
                a.click();
                a.remove();
                URL.revokeObjectURL(url);
                if (formStatus) {
                    formStatus.textContent = '문의서 파일(미래복지재정연구소_문의서.txt)이 저장되었습니다. 이메일 첨부 또는 내용 복사에 활용해 주세요.';
                }
            });
        }
    }

    // ======================================================================
    // 8. Smart Single-Line Fit for Short 2-Line Overflows (Korean Typography)
    // ======================================================================
    const fitTargets = document.querySelectorAll(
        '.section-header h2, .section-header p, .page-banner h1, .page-banner p, .card h3, .cta-box h2, .cta-box p, .process-step h3, .story-text h3'
    );

    function optimizeShortTwoLineWraps() {
        if (window.innerWidth < 640) {
            fitTargets.forEach(el => {
                el.style.removeProperty('letter-spacing');
                el.style.removeProperty('font-size');
            });
            return;
        }

        fitTargets.forEach(el => {
            el.style.removeProperty('letter-spacing');
            el.style.removeProperty('font-size');

            if (el.querySelector('br') || el.offsetParent === null) return;

            const style = window.getComputedStyle(el);
            const lineHeight = parseFloat(style.lineHeight);
            const baseFontSize = parseFloat(style.fontSize);
            if (!lineHeight || !baseFontSize) return;

            const lines = Math.round(el.getBoundingClientRect().height / lineHeight);
            if (lines !== 2) return;

            const range = document.createRange();
            range.selectNodeContents(el);
            const rects = Array.from(range.getClientRects()).filter(r => r.width > 1);
            if (rects.length < 2) return;

            const lineWidths = [];
            rects.forEach(r => {
                const existing = lineWidths.find(l => Math.abs(l.top - r.top) < 6);
                if (existing) {
                    existing.width += r.width;
                } else {
                    lineWidths.push({ top: r.top, width: r.width });
                }
            });

            if (lineWidths.length !== 2) return;

            const containerWidth = el.clientWidth;
            const secondLineRatio = lineWidths[1].width / containerWidth;

            // 2번째 줄이 짧게(컨테이너 폭의 32% 이하) 넘어간 경우 한 줄로 자연스럽게 정돈
            if (secondLineRatio <= 0.32) {
                const steps = [
                    { ls: '-0.038em', scale: 0.98 },
                    { ls: '-0.046em', scale: 0.95 },
                    { ls: '-0.052em', scale: 0.92 },
                    { ls: '-0.058em', scale: 0.89 }
                ];

                let fitted = false;
                for (const step of steps) {
                    el.style.letterSpacing = step.ls;
                    el.style.fontSize = `${(baseFontSize * step.scale).toFixed(2)}px`;
                    const nextLineHeight = parseFloat(window.getComputedStyle(el).lineHeight);
                    const newLines = Math.round(el.getBoundingClientRect().height / nextLineHeight);
                    if (newLines <= 1) {
                        fitted = true;
                        break;
                    }
                }

                if (!fitted) {
                    el.style.removeProperty('letter-spacing');
                    el.style.removeProperty('font-size');
                }
            }
        });
    }

    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(optimizeShortTwoLineWraps);
    } else {
        window.addEventListener('load', optimizeShortTwoLineWraps);
    }

    let resizeFitTimer = null;
    window.addEventListener('resize', () => {
        clearTimeout(resizeFitTimer);
        resizeFitTimer = setTimeout(optimizeShortTwoLineWraps, 150);
    });
});
