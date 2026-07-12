// ==========================================
// 1. Loading Animation
// ==========================================
window.addEventListener('load', () => {
    const loader = document.getElementById('loader');
    setTimeout(() => {
        loader.style.opacity = '0';
        setTimeout(() => {
            loader.style.display = 'none';
        }, 500);
    }, 1000); 
});

// ==========================================
// 2. Mobile Navigation Toggle
// ==========================================
const mobileBtn = document.querySelector('.mobile-menu-btn');
const navLinks = document.querySelector('.nav-links');
const navItems = document.querySelectorAll('.nav-link');

mobileBtn.addEventListener('click', () => {
    navLinks.classList.toggle('active');
    const icon = mobileBtn.querySelector('i');
    if(navLinks.classList.contains('active')) {
        icon.classList.remove('fa-bars');
        icon.classList.add('fa-xmark');
    } else {
        icon.classList.remove('fa-xmark');
        icon.classList.add('fa-bars');
    }
});

navItems.forEach(item => {
    item.addEventListener('click', () => {
        if(navLinks.classList.contains('active')){
            navLinks.classList.remove('active');
            const icon = mobileBtn.querySelector('i');
            icon.classList.remove('fa-xmark');
            icon.classList.add('fa-bars');
        }
    });
});

// ==========================================
// 3. Header Scroll Effect & Active Nav
// ==========================================
const header = document.querySelector('.clay-nav');
const sections = document.querySelectorAll('section');

window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
        header.classList.add('scrolled');
    } else {
        header.classList.remove('scrolled');
    }

    let current = '';
    sections.forEach(section => {
        const sectionTop = section.offsetTop;
        const sectionHeight = section.clientHeight;
        if (pageYOffset >= (sectionTop - 200)) {
            current = section.getAttribute('id');
        }
    });

    navItems.forEach(item => {
        item.classList.remove('active');
        if (item.getAttribute('href').includes(current)) {
            item.classList.add('active');
        }
    });
});

// ==========================================
// 4. Scroll Progress Bar & Back to Top
// ==========================================
const scrollBar = document.getElementById('scroll-bar');
const backToTopBtn = document.getElementById('back-to-top');

window.addEventListener('scroll', () => {
    const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
    const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const scrolled = (winScroll / height) * 100;
    scrollBar.style.width = scrolled + "%";

    if (window.scrollY > 500) {
        backToTopBtn.classList.add('show');
    } else {
        backToTopBtn.classList.remove('show');
    }
});

backToTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
});

// ==========================================
// 5. Typing Effect
// ==========================================
const typedTextSpan = document.querySelector(".typed-text");
const textArray = ["AI Software Engineer", "Full Stack Developer", "Problem Solver"];
const typingDelay = 100;
const erasingDelay = 50;
const newTextDelay = 2000;
let textArrayIndex = 0;
let charIndex = 0;

function type() {
    if (charIndex < textArray[textArrayIndex].length) {
        typedTextSpan.textContent += textArray[textArrayIndex].charAt(charIndex);
        charIndex++;
        setTimeout(type, typingDelay);
    } else {
        setTimeout(erase, newTextDelay);
    }
}

function erase() {
    if (charIndex > 0) {
        typedTextSpan.textContent = textArray[textArrayIndex].substring(0, charIndex - 1);
        charIndex--;
        setTimeout(erase, erasingDelay);
    } else {
        textArrayIndex++;
        if (textArrayIndex >= textArray.length) textArrayIndex = 0;
        setTimeout(type, typingDelay + 1100);
    }
}

document.addEventListener("DOMContentLoaded", function() {
    if(textArray.length && typedTextSpan) setTimeout(type, newTextDelay + 250);
});

// ==========================================
// 6. Scroll Reveal, Skill Bars & Counters
// ==========================================
const revealElements = document.querySelectorAll('.reveal');

const revealCallback = (entries, observer) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('active');
            
            // Skill Progress Bars Animation
            if(entry.target.classList.contains('skill-card')) {
                const bars = entry.target.querySelectorAll('.clay-progress-fill');
                bars.forEach(bar => {
                    const width = bar.getAttribute('data-width');
                    bar.style.width = width;
                });
            }

            // Counters Animation
            if(entry.target.classList.contains('achievement-card')) {
                const counter = entry.target.querySelector('.counter');
                if(counter && !counter.classList.contains('counted')) {
                    counter.classList.add('counted');
                    const target = +counter.getAttribute('data-target');
                    const duration = 2000;
                    const increment = target / (duration / 16);
                    let current = 0;
                    
                    const updateCounter = () => {
                        current += increment;
                        if(current < target) {
                            counter.innerText = Math.ceil(current);
                            requestAnimationFrame(updateCounter);
                        } else {
                            counter.innerText = target;
                        }
                    };
                    updateCounter();
                }
            }
            observer.unobserve(entry.target);
        }
    });
};

const revealObserver = new IntersectionObserver(revealCallback, {
    threshold: 0.1, rootMargin: "0px 0px -50px 0px"
});

revealElements.forEach(el => revealObserver.observe(el));

// ==========================================
// 6b. Button Click Sound (Web Audio API)
// ==========================================

// One shared AudioContext - created on first user gesture
let sharedAudioCtx = null;

function getAudioCtx() {
    if (!sharedAudioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        sharedAudioCtx = new AC();
    }
    // Resume if browser suspended it (autoplay policy)
    if (sharedAudioCtx.state === 'suspended') {
        sharedAudioCtx.resume();
    }
    return sharedAudioCtx;
}

function playClickSound() {
    try {
        const ctx = getAudioCtx();
        if (!ctx) return;

        const now = ctx.currentTime;

        // --- Layer 1: Soft clay thud (noise burst) ---
        const bufferSize = Math.floor(ctx.sampleRate * 0.15);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 5);
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const lowpass = ctx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.setValueAtTime(800, now);
        lowpass.frequency.exponentialRampToValueAtTime(150, now + 0.12);

        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.7, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

        noise.connect(lowpass);
        lowpass.connect(noiseGain);
        noiseGain.connect(ctx.destination);
        noise.start(now);

        // --- Layer 2: Crisp high-pitched tick ---
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1400, now);
        osc.frequency.exponentialRampToValueAtTime(500, now + 0.05);
        oscGain.gain.setValueAtTime(0.3, now);
        oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.connect(oscGain);
        oscGain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.05);

    } catch(e) { console.warn('Sound error:', e); }
}

// Apply press animation + sound to all clay buttons
document.querySelectorAll('.clay-btn').forEach(btn => {
    btn.addEventListener('mousedown', () => {
        btn.classList.add('pressing');
        playClickSound();
    });
    btn.addEventListener('mouseup', () => btn.classList.remove('pressing'));
    btn.addEventListener('mouseleave', () => btn.classList.remove('pressing'));
});


// ==========================================
// 7. Particle Background Canvas (Clay colors)
// ==========================================
const canvas = document.getElementById('particles-canvas');
if(canvas) {
    const ctx = canvas.getContext('2d');
    let particlesArray;

    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    class Particle {
        constructor(x, y, directionX, directionY, size, color) {
            this.x = x; this.y = y;
            this.directionX = directionX; this.directionY = directionY;
            this.size = size; this.color = color;
        }
        draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2, false);
            ctx.fillStyle = this.color;
            ctx.fill();
        }
        update() {
            if (this.x > canvas.width || this.x < 0) this.directionX = -this.directionX;
            if (this.y > canvas.height || this.y < 0) this.directionY = -this.directionY;
            this.x += this.directionX;
            this.y += this.directionY;
            this.draw();
        }
    }

    function initParticles() {
        particlesArray = [];
        let numberOfParticles = Math.min((canvas.height * canvas.width) / 12000, 80);
        // Dark theme — glowing neon dots
        const colors = [
            'rgba(124, 109, 250, 0.6)',  /* Purple */
            'rgba(250, 109, 181, 0.5)',  /* Pink */
            'rgba(77, 255, 195, 0.45)',  /* Teal/accent */
            'rgba(157, 109, 255, 0.4)'  /* Violet */
        ];
        
        for (let i = 0; i < numberOfParticles; i++) {
            let size = (Math.random() * 2.5) + 1;
            let x = (Math.random() * ((innerWidth - size * 2) - (size * 2)) + size * 2);
            let y = (Math.random() * ((innerHeight - size * 2) - (size * 2)) + size * 2);
            let directionX = (Math.random() * 0.6) - 0.3;
            let directionY = (Math.random() * 0.6) - 0.3;
            let color = colors[Math.floor(Math.random() * colors.length)];
            particlesArray.push(new Particle(x, y, directionX, directionY, size, color));
        }
    }

    function animateParticles() {
        requestAnimationFrame(animateParticles);
        ctx.clearRect(0, 0, innerWidth, innerHeight);
        for (let i = 0; i < particlesArray.length; i++) {
            particlesArray[i].update();
        }
    }

    initParticles();
    animateParticles();
}

// ==========================================
// 8. 3D Tilt Effect on About Image Wrapper
// ==========================================
const tiltCard = document.getElementById('tilt-card');
if(tiltCard) {
    const tiltImgFrame = tiltCard.querySelector('.clay-img-frame');

    tiltCard.addEventListener('mousemove', (e) => {
        const rect = tiltCard.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        
        const rotateX = ((y - centerY) / centerY) * -10; 
        const rotateY = ((x - centerX) / centerX) * 10;
        
        tiltImgFrame.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
    });

    tiltCard.addEventListener('mouseleave', () => {
        tiltImgFrame.style.transform = `rotateX(0) rotateY(0) scale3d(1, 1, 1)`;
    });
}

// ==========================================
// 9. Form Submission
// ==========================================
const contactForm = document.getElementById('contact-form');
if(contactForm) {
    contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const btn = contactForm.querySelector('.btn-submit');
        const originalText = btn.innerHTML;
        
        btn.innerHTML = '<span>Sent!</span> <i class="fa-solid fa-check"></i>';
        btn.classList.remove('btn-primary');
        btn.style.background = 'var(--accent)';
        
        setTimeout(() => {
            contactForm.reset();
            btn.innerHTML = originalText;
            btn.classList.add('btn-primary');
            btn.style.background = '';
        }, 3000);
    });
}

// ==========================================
// 10. Hire Me Modal + EmailJS + Contact Methods
// ==========================================

// ── EMAILJS CONFIGURATION ────────────────
// SETUP STEPS (free, takes 5 min):
// 1. Go to https://emailjs.com and sign up (free)
// 2. Add a Gmail service → copy the Service ID below
// 3. Create a template with these variables:
//    {{from_name}}, {{project_type}}, {{contact_method}},
//    {{contact_detail}}, {{budget}}, {{message}}
//    Set "To Email" to your Gmail address in the template.
// 4. Go to Account → copy your Public Key below
emailjs.init('ktQGgnA57jL2OxELn'); // ← paste your EmailJS public key here

const EMAILJS_SERVICE_ID  = 'service_ga07e2r';  // ← e.g. 'service_abc123'
const EMAILJS_TEMPLATE_ID = 'template_mwxiali'; // ← e.g. 'template_xyz789'

// ── CONTACT METHOD CONFIG ─────────────────
const contactMethodConfig = {
    email: {
        label: 'Your Email Address',
        placeholder: 'you@gmail.com',
        icon: '<i class="fa-solid fa-envelope"></i>',
        hint: 'I\'ll send a detailed reply to this email.',
        type: 'email'
    },
    whatsapp: {
        label: 'Your WhatsApp Number',
        placeholder: '+92 300 1234567 (with country code)',
        icon: '<i class="fa-brands fa-whatsapp"></i>',
        hint: 'Include your country code. I\'ll message you on WhatsApp.',
        type: 'tel'
    },
    instagram: {
        label: 'Your Instagram Handle',
        placeholder: '@yourusername',
        icon: '<i class="fa-brands fa-instagram"></i>',
        hint: 'I\'ll send you a DM on Instagram.',
        type: 'text'
    },
    linkedin: {
        label: 'Your LinkedIn Profile URL',
        placeholder: 'linkedin.com/in/yourname',
        icon: '<i class="fa-brands fa-linkedin"></i>',
        hint: 'I\'ll connect and message you on LinkedIn.',
        type: 'url'
    },
    phone: {
        label: 'Your Phone Number',
        placeholder: '+92 300 1234567',
        icon: '<i class="fa-solid fa-phone"></i>',
        hint: 'I\'ll call you during business hours (9AM–6PM PKT).',
        type: 'tel'
    }
};

// ── DOM REFERENCES ────────────────────────
const hireMeBtn        = document.getElementById('hire-me-btn');
const hireModal        = document.getElementById('hire-modal');
const modalClose       = document.getElementById('modal-close');
const hireForm         = document.getElementById('hire-form');
const hireSuccess      = document.getElementById('hire-success');
const hireSuccessClose = document.getElementById('hire-success-close');

const contactDetailGroup = document.getElementById('contact-detail-group');
const contactDetailLabel = document.getElementById('contact-detail-label');
const contactDetailIcon  = document.getElementById('contact-detail-icon');
const contactDetailInput = document.getElementById('hire-contact-detail');
const contactDetailHint  = document.getElementById('contact-detail-hint');

// ── MODAL OPEN / CLOSE ────────────────────
function openModal() {
    hireModal.classList.add('open');
    document.body.style.overflow = 'hidden';
    playClickSound();
}
function closeModal() {
    hireModal.classList.remove('open');
    document.body.style.overflow = '';
    setTimeout(() => {
        hireForm.style.display = 'flex';
        hireSuccess.style.display = 'none';
        hireForm.reset();
        contactDetailGroup.style.display = 'none';
        const btn = hireForm.querySelector('.btn-hire-submit');
        btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i><span>Send Inquiry</span>';
        btn.disabled = false;
    }, 350);
}

if (hireMeBtn)  hireMeBtn.addEventListener('click', openModal);
if (modalClose) modalClose.addEventListener('click', closeModal);
if (hireModal)  hireModal.addEventListener('click', e => { if (e.target === hireModal) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && hireModal?.classList.contains('open')) closeModal(); });

// ── DYNAMIC CONTACT METHOD FIELD ──────────
document.querySelectorAll('input[name="contact_method"]').forEach(radio => {
    radio.addEventListener('change', () => {
        const config = contactMethodConfig[radio.value];
        if (!config) return;

        // Update label, icon, placeholder, hint, input type
        contactDetailLabel.textContent = config.label;
        contactDetailIcon.innerHTML = config.icon;
        contactDetailInput.placeholder = config.placeholder;
        contactDetailInput.type = config.type;
        contactDetailHint.textContent = config.hint;
        contactDetailInput.value = '';

        // Animate in
        contactDetailGroup.style.display = 'block';
        contactDetailGroup.style.animation = 'slideDown 0.3s ease';
        contactDetailInput.focus();
    });
});

// ── FORM SUBMIT → EMAILJS ─────────────────
if (hireForm) {
    hireForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = hireForm.querySelector('.btn-hire-submit');

        // Validate contact method selected
        const selectedMethod = hireForm.querySelector('input[name="contact_method"]:checked');
        if (!selectedMethod) {
            contactDetailGroup.style.boxShadow = '0 0 0 2px var(--secondary)';
            alert('Please select how you\'d like to be contacted.');
            return;
        }

        const budgetEl = hireForm.querySelector('input[name="budget"]:checked');

        // Build template params
        const templateParams = {
            from_name:      document.getElementById('hire-name').value.trim(),
            project_type:   document.getElementById('hire-type').value,
            contact_method: selectedMethod.value.charAt(0).toUpperCase() + selectedMethod.value.slice(1),
            contact_detail: contactDetailInput.value.trim(),
            budget:         budgetEl ? budgetEl.value : 'Not specified',
            message:        document.getElementById('hire-message').value.trim(),
        };

        // Loading state
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> <span>Sending...</span>';
        btn.disabled = true;

        try {
            await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, templateParams);
            // Show success
            hireForm.style.display = 'none';
            hireSuccess.style.display = 'flex';
        } catch (err) {
            console.error('EmailJS Error:', err);
            btn.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> <span>Failed — Try Again</span>';
            btn.style.background = 'linear-gradient(135deg,#ff4444,#ff7b7b)';
            btn.disabled = false;
            setTimeout(() => {
                btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i><span>Send Inquiry</span>';
                btn.style.background = '';
            }, 3000);
        }
    });
}

if (hireSuccessClose) hireSuccessClose.addEventListener('click', closeModal);
if (hireMeBtn) hireMeBtn.addEventListener('mousedown', () => playClickSound());

