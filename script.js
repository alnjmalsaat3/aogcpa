let cardData = {};
let currentLang = 'ar';
let isSwitchingLang = false;

const DATA_CACHE_KEY = 'ag_auditor_data_cache_v1';
const QR_CACHE_KEY = 'ag_auditor_qr_cache_v2';
let currentQrUrl = '';
let currentQrDataUrl = '';
let isGeneratingQr = false;

const uiStrings = {
    ar: {
        call: 'اتصال',
        whatsapp: 'واتساب',
        email: 'البريد',
        website: 'الموقع',
        qrTitle: 'امسح الرمز للتواصل',
        qrDesc: 'امسح بواسطة الكاميرا للحصول على بيانات الاتصال فوراً',
        qrDownload: 'تحميل الــ QR',
        qrDownloaded: 'تم تحميل رمز QR',
        qrDownloadFailed: 'تعذر تحميل رمز QR',
        qrClose: 'إغلاق',
        copiedPhone: 'تم نسخ رقم الجوال',
        copiedEmail: 'تم نسخ البريد الإلكتروني',
        copiedWebsite: 'تم نسخ رابط الموقع',
        copiedAddress: 'تم نسخ الفروع',
        copiedLink: 'تم نسخ رابط الكارت',
        vcardSaved: 'تم تحميل جهة الاتصال (vCard)',
        langToggleLabel: 'EN'
    },
    en: {
        call: 'Call',
        whatsapp: 'WhatsApp',
        email: 'Email',
        website: 'Website',
        qrTitle: 'Scan to Connect',
        qrDesc: 'Scan with your camera for instant contact details',
        qrDownload: 'Download QR',
        qrDownloaded: 'QR code downloaded',
        qrDownloadFailed: 'Could not download QR code',
        qrClose: 'Close',
        copiedPhone: 'Mobile number copied',
        copiedEmail: 'Email address copied',
        copiedWebsite: 'Website URL copied',
        copiedAddress: 'Branches copied',
        copiedLink: 'Card link copied',
        vcardSaved: 'Contact saved (vCard)',
        langToggleLabel: 'AR'
    }
};

document.addEventListener('DOMContentLoaded', () => {
    registerServiceWorker();

    const savedTheme = localStorage.getItem('ag_auditor_theme');
    if (savedTheme === 'light') {
        document.body.classList.add('light-mode');
        setThemeIcon(true);
    }

    init3DTilt();
    loadCardData();
});

function registerServiceWorker() {
    if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
        navigator.serviceWorker.register('./sw.js').catch(() => { });
    }
}

function loadCardData() {
    const cached = localStorage.getItem(DATA_CACHE_KEY);

    if (cached) {
        try {
            cardData = JSON.parse(cached);
            currentLang = localStorage.getItem('ag_auditor_lang') || cardData.defaultLang || 'ar';
            applyLanguage(currentLang);
            document.body.classList.remove('is-loading');
        } catch (_) { }
    }

    fetch('./data.json', { cache: 'no-store' })
        .then((res) => {
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.json();
        })
        .then((data) => {
            cardData = data;
            localStorage.setItem(DATA_CACHE_KEY, JSON.stringify(data));
            const savedLang = localStorage.getItem('ag_auditor_lang');
            currentLang = (savedLang === 'en' || savedLang === 'ar') ? savedLang : (data.defaultLang || 'ar');
            applyLanguage(currentLang);
            document.body.classList.remove('is-loading');
        })
        .catch(() => {
            if (!cached) {
                currentLang = 'ar';
                applyLanguage('ar');
                document.body.classList.remove('is-loading');
                showToast('تعذر تحميل data.json', 'fa-exclamation-triangle');
            }
        });
}

function applyLanguage(lang) {
    const isEn = lang === 'en';
    document.documentElement.lang = lang;
    document.documentElement.dir = isEn ? 'ltr' : 'rtl';

    const strings = uiStrings[lang];
    setText('lang-label', strings.langToggleLabel);
    setText('status-text', isEn ? cardData.statusEn : cardData.statusAr);
    setText('person-name', isEn ? cardData.nameEn : cardData.nameAr);
    setText('person-title', isEn ? cardData.titleEn : cardData.titleAr);
    setText('company-line', isEn ? cardData.companyEn : cardData.companyAr);

    setText('qa-call', strings.call);
    setText('qa-whatsapp', strings.whatsapp);
    setText('qa-email', strings.email);
    setText('qa-website', strings.website);

    setText('label-phone', isEn ? cardData.phoneLabelEn : cardData.phoneLabelAr);
    setText('label-email', isEn ? cardData.emailLabelEn : cardData.emailLabelAr);
    setText('label-website', isEn ? cardData.websiteLabelEn : cardData.websiteLabelAr);
    setText('label-address', isEn ? cardData.addressLabelEn : cardData.addressLabelAr);
    setText('address-value', isEn ? cardData.addressEn : cardData.addressAr);

    setText('vcard-btn-text', isEn ? cardData.vcardBtnEn : cardData.vcardBtnAr);
    setText('footer-text', isEn ? cardData.footerEn : cardData.footerAr);

    setText('qr-title', strings.qrTitle);
    setText('qr-desc', strings.qrDesc);
    setText('qr-download-text', strings.qrDownload);
    setText('qr-close-btn', strings.qrClose);

    const services = isEn ? (cardData.servicesEn || []) : (cardData.servicesAr || []);
    const stripEl = document.getElementById('services-strip');
    if (stripEl && services.length) {
        stripEl.innerHTML = services.map((item) => `<span>${item}</span>`).join('');
    }

    const phone = cardData.phone || '+966 50 011 9781';
    const email = cardData.email || 'abdullah.nabil@aogcpa.com';
    const website = cardData.website || 'www.aogcpa.com';

    const cleanPhone = phone.replace(/[^\d+]/g, '');
    const waPhone = cleanPhone.replace('+', '');
    const webHref = /^https?:\/\//i.test(website) ? website : `https://${website}`;

    setHref('quick-phone', `tel:${cleanPhone}`);
    setHref('quick-whatsapp', `https://wa.me/${waPhone}`);
    setHref('quick-email', `mailto:${email}`);
    setHref('quick-website', webHref);

    setHref('phone', `https://wa.me/${waPhone}`);
    setText('phone', phone);

    setHref('email', `mailto:${email}`);
    setText('email', email);

    setHref('website', webHref);
    setText('website', website);
}

window.toggleLanguage = function () {
    if (isSwitchingLang) return;
    isSwitchingLang = true;

    const nextLang = currentLang === 'ar' ? 'en' : 'ar';
    document.body.classList.add('lang-blurring');

    setTimeout(() => {
        currentLang = nextLang;
        localStorage.setItem('ag_auditor_lang', currentLang);
        applyLanguage(currentLang);

        requestAnimationFrame(() => {
            document.body.classList.remove('lang-blurring');
            setTimeout(() => {
                isSwitchingLang = false;
            }, 220);
        });
    }, 170);
};

function setText(id, text) {
    const el = document.getElementById(id);
    if (el && typeof text === 'string' && text.length) el.textContent = text;
}

function setHref(id, href) {
    const el = document.getElementById(id);
    if (el) el.href = href;
}

function init3DTilt() {
    const card = document.getElementById('card');
    const container = document.querySelector('.container');
    if (!card || !container) return;

    container.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const rotateX = (-(e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)) * 2;
        const rotateY = ((e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)) * 2;
        card.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    });

    container.addEventListener('mouseleave', () => {
        card.style.transform = 'rotateX(0deg) rotateY(0deg)';
    });
}

function escapeVCardValue(value) {
    return String(value || '')
        .replace(/\\/g, '\\\\')
        .replace(/\r?\n/g, '\\n')
        .replace(/;/g, '\\;')
        .replace(/,/g, '\\,');
}

function splitFullName(fullName) {
    const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return { first: '', middle: '', last: '' };
    if (parts.length === 1) return { first: parts[0], middle: '', last: '' };
    if (parts.length === 2) return { first: parts[0], middle: '', last: parts[1] };
    return {
        first: parts[0],
        middle: parts.slice(1, -1).join(' '),
        last: parts[parts.length - 1]
    };
}

function buildVCardPayload() {
    const isEn = currentLang === 'en';
    const charsetParam = isEn ? '' : ';CHARSET=UTF-8';

    const fullName = isEn
        ? (cardData.nameEn || 'Abdullah N. Eldaour')
        : (cardData.nameAr || 'عبدالله نبيل الداعور');
    const { first, middle, last } = splitFullName(fullName);
    const company = isEn
        ? (cardData.companyEn || 'AG auditor')
        : (cardData.companyAr || 'ايه جي أوديتور - محاسبون ومراجعون قانونيون');
    const title = isEn ? (cardData.titleEn || '') : (cardData.titleAr || '');
    const address = isEn ? (cardData.addressEn || '') : (cardData.addressAr || '');
    const country = isEn ? 'Saudi Arabia' : 'المملكة العربية السعودية';

    return [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `N${charsetParam}:${escapeVCardValue(last)};${escapeVCardValue(first)};${escapeVCardValue(middle)};;`,
        `FN${charsetParam}:${escapeVCardValue(fullName)}`,
        `ORG${charsetParam}:${escapeVCardValue(company)}`,
        title ? `TITLE${charsetParam}:${escapeVCardValue(title)}` : '',
        cardData.email ? `EMAIL;TYPE=PREF,INTERNET:${cardData.email.trim()}` : '',
        cardData.phone ? `TEL;TYPE=CELL,VOICE:${cardData.phone.replace(/\s+/g, '')}` : '',
        cardData.website ? `URL:https://${cardData.website.trim().replace(/^https?:\/\//i, '')}` : '',
        address ? `ADR;TYPE=WORK${charsetParam}:;;${escapeVCardValue(address)};;;${country}` : '',
        'END:VCARD'
    ].filter(Boolean).join('\r\n');
}

window.downloadVCard = function () {
    const strings = uiStrings[currentLang] || uiStrings.ar;
    const blob = new Blob([buildVCardPayload()], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Abdullah-Eldaour-AG-Auditor.vcf';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(strings.vcardSaved, 'fa-address-card');
};

window.toggleDarkMode = function () {
    document.body.classList.toggle('light-mode');
    const isLight = document.body.classList.contains('light-mode');
    localStorage.setItem('ag_auditor_theme', isLight ? 'light' : 'dark');
    setThemeIcon(isLight);
};

function setThemeIcon(isLight) {
    const icon = document.getElementById('dark-mode-icon');
    if (icon) {
        icon.classList.toggle('fa-moon', !isLight);
        icon.classList.toggle('fa-sun', isLight);
    }
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
        themeMeta.setAttribute('content', isLight ? '#f4f4f5' : '#0f1218');
    }
}

window.copyText = function (type) {
    const strings = uiStrings[currentLang] || uiStrings.ar;
    let text = '';
    let toastMsg = '';

    if (type === 'phone') {
        text = cardData.phone || document.getElementById('phone')?.textContent?.trim() || '';
        toastMsg = strings.copiedPhone;
    } else if (type === 'email') {
        text = cardData.email || document.getElementById('email')?.textContent?.trim() || '';
        toastMsg = strings.copiedEmail;
    } else if (type === 'website') {
        text = cardData.website || document.getElementById('website')?.textContent?.trim() || '';
        toastMsg = strings.copiedWebsite;
    } else if (type === 'address') {
        text = (currentLang === 'en' ? cardData.addressEn : cardData.addressAr)
            || document.getElementById('address-value')?.textContent?.trim()
            || '';
        toastMsg = strings.copiedAddress;
    }

    copyToClipboard(text, toastMsg, 'fa-check');
};

// Share Card (Windows / iOS / Android native share sheet)
let isSharingCard = false;

window.shareCard = function () {
    if (isSharingCard) return;

    const strings = uiStrings[currentLang] || uiStrings.ar;
    const isEn = currentLang === 'en';
    const company = (isEn ? cardData.companyEn : cardData.companyAr) || 'AG auditor';
    const name = (isEn ? cardData.nameEn : cardData.nameAr)
        || document.getElementById('person-name')?.textContent?.trim()
        || '';
    const title = (isEn ? cardData.titleEn : cardData.titleAr)
        || document.getElementById('person-title')?.textContent?.trim()
        || '';
    const shareText = [name, title].filter(Boolean).join(' - ') || company;

    const currentUrl = window.location.href;
    const isHttpUrl = /^https?:\/\//i.test(currentUrl);
    const shareData = isHttpUrl
        ? { title: company, text: shareText, url: currentUrl }
        : {
            title: company,
            text: [
                shareText,
                cardData.phone || '',
                cardData.email || '',
                cardData.website ? (/^https?:\/\//i.test(cardData.website) ? cardData.website : `https://${cardData.website}`) : ''
            ].filter(Boolean).join('\n')
        };

    const fallbackUrl = isHttpUrl
        ? currentUrl
        : (cardData.website ? (/^https?:\/\//i.test(cardData.website) ? cardData.website : `https://${cardData.website}`) : currentUrl);

    if (typeof navigator.share === 'function') {
        isSharingCard = true;
        // Call synchronously inside the user gesture so Windows Share Sheet / iOS Share Sheet opens
        navigator.share(shareData)
            .catch((err) => {
                if (err && (err.name === 'AbortError' || err.name === 'InvalidStateError')) {
                    return;
                }
                if (isHttpUrl && err && err.name === 'TypeError') {
                    return navigator.share({ title: company, url: currentUrl })
                        .catch((retryErr) => {
                            if (retryErr && (retryErr.name === 'AbortError' || retryErr.name === 'InvalidStateError')) {
                                return;
                            }
                            copyToClipboard(fallbackUrl, strings.copiedLink, 'fa-link');
                        });
                }
                copyToClipboard(fallbackUrl, strings.copiedLink, 'fa-link');
            })
            .finally(() => {
                isSharingCard = false;
            });
    } else {
        console.warn('Web Share API is unavailable. Open this page over HTTPS or http://localhost in Chrome/Edge/Safari to open the native share dialog.');
        copyToClipboard(fallbackUrl, strings.copiedLink, 'fa-link');
    }
};

function copyToClipboard(text, toastMsg, iconClass = 'fa-check') {
    if (!text) return;

    if (navigator.clipboard && window.isSecureContext && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text)
            .then(() => showToast(toastMsg, iconClass))
            .catch(() => legacyCopyText(text, toastMsg, iconClass));
    } else {
        legacyCopyText(text, toastMsg, iconClass);
    }
}

function legacyCopyText(text, toastMsg, iconClass = 'fa-check') {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    ta.style.fontSize = '16px';
    document.body.appendChild(ta);

    let copied = false;
    try {
        ta.focus({ preventScroll: true });
        ta.select();
        ta.setSelectionRange(0, text.length);
        copied = document.execCommand('copy');
    } catch (_) {
        copied = false;
    }

    document.body.removeChild(ta);

    if (copied) {
        showToast(toastMsg, iconClass);
    } else {
        const failMsg = currentLang === 'en' ? 'Copy failed' : 'فشل النسخ';
        showToast(failMsg, 'fa-times');
    }
}

// QR Code Modal (يُولّد بدقة عالية مع اللوجو من أول مرة، بدون وميض لرمز بدون لوجو)
function drawRoundedRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
}

function getCachedQr(targetUrl) {
    if (currentQrUrl === targetUrl && currentQrDataUrl) {
        return currentQrDataUrl;
    }
    try {
        const cached = localStorage.getItem(QR_CACHE_KEY);
        if (cached) {
            const parsed = JSON.parse(cached);
            if (parsed.url === targetUrl && parsed.dataUrl) {
                currentQrUrl = targetUrl;
                currentQrDataUrl = parsed.dataUrl;
                return parsed.dataUrl;
            }
        }
    } catch (_) { }
    return null;
}

function loadLogoImage(onDone) {
    const existingLogo = document.getElementById('logo');
    if (existingLogo && existingLogo.complete && existingLogo.naturalWidth > 0) {
        onDone(existingLogo);
        return;
    }
    const logo = new Image();
    logo.onload = () => onDone(logo);
    logo.onerror = () => onDone(null);
    logo.src = 'logo.png';
}

function generateHighResQR(targetUrl, onComplete) {
    if (typeof QRCode === 'undefined') {
        onComplete(null, null);
        return;
    }

    const finalSize = 800;
    const padding = 40;
    const qrSize = finalSize - padding * 2;

    // توليد الـ QR داخل عنصر مخفي حتى لا يظهر بدون اللوجو في المرة الأولى
    const offscreen = document.createElement('div');
    offscreen.style.position = 'fixed';
    offscreen.style.left = '-9999px';
    offscreen.style.top = '-9999px';
    offscreen.style.visibility = 'hidden';
    document.body.appendChild(offscreen);

    let sourceCanvas = null;
    try {
        new QRCode(offscreen, {
            text: targetUrl,
            width: qrSize,
            height: qrSize,
            colorDark: '#0f1218',
            colorLight: '#ffffff',
            correctLevel: QRCode.CorrectLevel.H
        });
        sourceCanvas = offscreen.querySelector('canvas');
    } catch (err) {
        console.error('QRCode.js error:', err);
    }

    if (!sourceCanvas) {
        document.body.removeChild(offscreen);
        onComplete(null, null);
        return;
    }

    const finalCanvas = document.createElement('canvas');
    finalCanvas.width = finalSize;
    finalCanvas.height = finalSize;
    const ctx = finalCanvas.getContext('2d');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, finalSize, finalSize);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sourceCanvas, padding, padding, qrSize, qrSize);

    document.body.removeChild(offscreen);

    loadLogoImage((logo) => {
        if (logo && logo.naturalWidth > 0 && logo.naturalHeight > 0) {
            const maxLogoSize = qrSize * 0.22;
            const scale = Math.min(maxLogoSize / logo.naturalWidth, maxLogoSize / logo.naturalHeight);
            const drawW = logo.naturalWidth * scale;
            const drawH = logo.naturalHeight * scale;
            const x = (finalSize - drawW) / 2;
            const y = (finalSize - drawH) / 2;
            const bgPad = 14;
            const bgSize = Math.max(drawW, drawH) + bgPad * 2;
            const bgX = (finalSize - bgSize) / 2;
            const bgY = (finalSize - bgSize) / 2;

            ctx.fillStyle = '#ffffff';
            drawRoundedRect(ctx, bgX, bgY, bgSize, bgSize, 22);
            ctx.fill();

            ctx.strokeStyle = 'rgba(15, 18, 24, 0.08)';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(logo, x, y, drawW, drawH);
        }

        let dataUrl = null;
        try {
            dataUrl = finalCanvas.toDataURL('image/png');
            currentQrUrl = targetUrl;
            currentQrDataUrl = dataUrl;
            localStorage.setItem(QR_CACHE_KEY, JSON.stringify({
                url: targetUrl,
                dataUrl
            }));
        } catch (_) {
            // قد يحدث SecurityError عند فتح الصفحة عبر file://
            dataUrl = null;
        }

        onComplete(dataUrl, finalCanvas);
    });
}

function renderQrResult(qrContainer, targetUrl, dataUrl, canvas) {
    qrContainer.innerHTML = '';
    if (dataUrl) {
        const img = document.createElement('img');
        img.src = dataUrl;
        img.alt = 'QR Code';
        qrContainer.appendChild(img);
    } else if (canvas) {
        qrContainer.appendChild(canvas);
    } else {
        const fallbackImg = document.createElement('img');
        fallbackImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=800x800&ecc=H&data=${encodeURIComponent(targetUrl)}`;
        fallbackImg.alt = 'QR Code';
        qrContainer.appendChild(fallbackImg);
    }
}

window.openQRModal = function () {
    const modal = document.getElementById('qr-modal');
    const qrContainer = document.getElementById('qr-container');
    if (!modal || !qrContainer) return;

    const targetUrl = window.location.href;
    modal.classList.add('active');

    const cachedDataUrl = getCachedQr(targetUrl);
    if (cachedDataUrl) {
        renderQrResult(qrContainer, targetUrl, cachedDataUrl, null);
        return;
    }

    if (isGeneratingQr) return;
    isGeneratingQr = true;
    qrContainer.innerHTML = '<div class="qr-loading" aria-label="Loading QR"></div>';

    // انتظار بسيط للسماح برسم نافذة المودال ثم التوليد بدقة عالية مع اللوجو مباشرةً
    requestAnimationFrame(() => {
        generateHighResQR(targetUrl, (dataUrl, canvas) => {
            isGeneratingQr = false;
            renderQrResult(qrContainer, targetUrl, dataUrl, canvas);
        });
    });
};

window.downloadQR = function () {
    const strings = uiStrings[currentLang] || uiStrings.ar;
    const targetUrl = window.location.href;

    const triggerDownload = (dataUrl) => {
        if (!dataUrl) {
            showToast(strings.qrDownloadFailed, 'fa-times');
            return;
        }
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = 'AG-Auditor-QR.png';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast(strings.qrDownloaded, 'fa-download');
    };

    const cachedDataUrl = getCachedQr(targetUrl);
    if (cachedDataUrl) {
        triggerDownload(cachedDataUrl);
        return;
    }

    generateHighResQR(targetUrl, (dataUrl) => {
        triggerDownload(dataUrl);
    });
};

window.closeQRModal = function (e) {
    if (e.target.id === 'qr-modal') e.target.classList.remove('active');
};

window.closeQRModalDirect = function () {
    const modal = document.getElementById('qr-modal');
    if (modal) modal.classList.remove('active');
};

const MAX_TOASTS = 3;

function showToast(message, iconClass = 'fa-check-circle') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    while (container.children.length >= MAX_TOASTS) {
        container.removeChild(container.firstElementChild);
    }

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<i class="fas ${iconClass}"></i> <span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 3000);
}