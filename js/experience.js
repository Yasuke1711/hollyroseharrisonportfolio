(function initHollyExperience() {
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const veil = document.getElementById('spellVeil');
  const introUI = document.getElementById('spellIntroUI');
  const skipButton = document.getElementById('skipIntro');
  const introPending = document.documentElement.classList.contains('intro-pending');
  const scene = window.HollyMagicScene;

  function revealSiteImmediately() {
    document.documentElement.classList.remove('intro-pending');
    document.body.classList.remove('intro-active');
    if (veil) veil.hidden = true;
    if (introUI) introUI.hidden = true;
    if (scene && scene.dismissSigil) scene.dismissSigil();
    try { sessionStorage.setItem('hrh-intro-seen', '1'); } catch (error) {}
  }

  if (!gsap || !ScrollTrigger) {
    revealSiteImmediately();
    document.querySelectorAll('.reveal').forEach((item) => item.classList.add('is-visible'));
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  // Lenis keeps the browser's native scrolling model while adding a little weight.
  let lenis = null;
  if (!reducedMotion && window.Lenis) {
    try {
      lenis = new window.Lenis({
        duration: 1.08,
        easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
        smoothWheel: true,
        syncTouch: false,
        anchors: true
      });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);
      if (introPending) lenis.stop();
    } catch (error) {
      lenis = null;
    }
  }

  function animateHero() {
    const hero = gsap.timeline({ defaults: { ease: 'power3.out' } });
    hero.fromTo('.hero-kicker', { autoAlpha: 0, y: 18 }, {
      autoAlpha: 1, y: 0, duration: 0.72, clearProps: 'all'
    }, 0);
    hero.fromTo('.hero-title .name-line', { autoAlpha: 0, y: 42, rotateX: -12, transformOrigin: '50% 100%' }, {
      autoAlpha: 1, y: 0, rotateX: 0, duration: 1.05, clearProps: 'transform'
    }, 0.12);
    hero.fromTo('.hero-title .surname', { autoAlpha: 0, y: 48, skewY: 4 }, {
      autoAlpha: 1, y: 0, skewY: 0, duration: 1.12, clearProps: 'transform'
    }, 0.32);
    hero.fromTo('.hero-rule, .hero-description', { autoAlpha: 0, y: 20 }, {
      autoAlpha: 1, y: 0, duration: 0.82, stagger: 0.12, clearProps: 'all'
    }, 0.55);
    hero.fromTo('.hero-actions', { autoAlpha: 0, y: 18 }, {
      autoAlpha: 1, y: 0, duration: 0.72, clearProps: 'all'
    }, 0.86);
    hero.fromTo('.hero-note', { autoAlpha: 0, y: 12 }, {
      autoAlpha: 1, y: 0, duration: 0.65, clearProps: 'all'
    }, 1.02);
    hero.fromTo('.hero-visual', { autoAlpha: 0, scale: 0.94, y: 26, filter: 'blur(10px)' }, {
      autoAlpha: 1, scale: 1, y: 0, filter: 'blur(0px)', duration: 1.25, ease: 'power2.out', clearProps: 'all'
    }, 0.24);
    hero.fromTo('.portrait-halo', { scale: 0.82, autoAlpha: 0 }, {
      scale: 1, autoAlpha: 1, duration: 1.4, ease: 'power2.out', clearProps: 'all'
    }, 0.35);
    hero.fromTo('.hero-index, .scroll-cue', { autoAlpha: 0 }, {
      autoAlpha: 1, duration: 0.8, stagger: 0.12, clearProps: 'all'
    }, 1.18);
    return hero;
  }

  let scrollAnimationsReady = false;

  function setupScrollAnimations() {
    if (scrollAnimationsReady) return;
    scrollAnimationsReady = true;

    // Each content block arrives when it earns the visitor's attention.
    const revealTargets = [
      '#about .about-aside',
      '#about .about-copy',
      '#grimoire .section-topline',
      '#grimoire .gallery-controls',
      '#offerings .services-heading',
      '#contact .contact-copy',
      '#contact .contact-form'
    ];

    revealTargets.forEach(function (selector, index) {
      const target = document.querySelector(selector);
      if (!target) return;
      gsap.fromTo(target, {
        autoAlpha: 0,
        y: index % 2 === 0 ? 34 : 42,
        filter: 'blur(7px)'
      }, {
        autoAlpha: 1,
        y: 0,
        filter: 'blur(0px)',
        duration: 1.05,
        ease: 'power3.out',
        clearProps: 'all',
        scrollTrigger: {
          trigger: target,
          start: 'top 84%',
          once: true
        }
      });
    });

    const folios = gsap.utils.toArray('#grimoire .gallery-item');
    folios.forEach(function (folio, index) {
      gsap.fromTo(folio, {
        autoAlpha: 0,
        clipPath: 'inset(12% 8% 12% 8% round 28px)',
        y: 34
      }, {
        autoAlpha: 1,
        clipPath: 'inset(0% 0% 0% 0% round 27px)',
        y: 0,
        duration: 1.12,
        delay: index * 0.09,
        ease: 'power3.out',
        clearProps: 'all',
        scrollTrigger: {
          trigger: '#grimoire',
          start: 'top 65%',
          once: true
        }
      });
    });

    const services = gsap.utils.toArray('#offerings .service-card');
    services.forEach(function (card, index) {
      gsap.fromTo(card, {
        autoAlpha: 0,
        y: 46,
        rotateY: index === 1 ? 0 : (index === 0 ? -5 : 5),
        transformPerspective: 900
      }, {
        autoAlpha: 1,
        y: 0,
        rotateY: 0,
        duration: 1.05,
        delay: index * 0.15,
        ease: 'power3.out',
        clearProps: 'all',
        scrollTrigger: {
          trigger: '#offerings',
          start: 'top 68%',
          once: true
        }
      });
    });

    // The portrait halo and gallery plates move at different rates for a parallax depth cue.
    gsap.to('.portrait-halo', {
      rotation: 16,
      ease: 'none',
      scrollTrigger: {
        trigger: '#home',
        start: 'top top',
        end: 'bottom top',
        scrub: 1
      }
    });

    gsap.utils.toArray('.gallery-trigger img').forEach(function (image) {
      gsap.fromTo(image, { objectPosition: '50% 42%' }, {
        objectPosition: '50% 58%',
        ease: 'none',
        scrollTrigger: {
          trigger: image.closest('.gallery-item'),
          start: 'top bottom',
          end: 'bottom top',
          scrub: 1
        }
      });
    });

    gsap.fromTo('.contact-section .section-heading', {
      letterSpacing: '-0.075em'
    }, {
      letterSpacing: '-0.025em',
      ease: 'none',
      scrollTrigger: {
        trigger: '#contact',
        start: 'top 78%',
        end: 'top 25%',
        scrub: 1
      }
    });

    const progressFill = document.getElementById('scrollProgressFill');
    if (progressFill) {
      gsap.to(progressFill, {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: document.documentElement,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.25
        }
      });
    }

    requestAnimationFrame(function () { ScrollTrigger.refresh(); });
  }

  function finishIntro() {
    document.documentElement.classList.remove('intro-pending');
    if (veil) veil.hidden = true;
    if (introUI) introUI.hidden = true;
    document.body.classList.remove('intro-active');
    try { sessionStorage.setItem('hrh-intro-seen', '1'); } catch (error) {}
    if (lenis) lenis.start();
    animateHero();
    setupScrollAnimations();
    requestAnimationFrame(function () { ScrollTrigger.refresh(); });
  }

  function playIntro() {
    if (!veil || !introUI || reducedMotion) {
      revealSiteImmediately();
      animateHero();
      setupScrollAnimations();
      return;
    }

    veil.hidden = false;
    introUI.hidden = false;
    document.body.classList.add('intro-active');
    if (lenis) lenis.stop();

    const svg = introUI.querySelector('.spell-sigil');
    const outerWheel = introUI.querySelector('.spell-sigil__wheel--outer');
    const innerWheel = introUI.querySelector('.spell-sigil__wheel--inner');
    const core = introUI.querySelector('.spell-sigil__core');
    const flash = introUI.querySelector('.spell-sigil__flash');
    const drawPaths = Array.from(introUI.querySelectorAll('.spell-sigil .draw'));
    const runes = gsap.utils.toArray('.spell-sigil__rune', svg);

    drawPaths.forEach(function (path) {
      let length = 0;
      try { length = path.getTotalLength(); } catch (error) {}
      if (length > 0) {
        gsap.set(path, { strokeDasharray: length, strokeDashoffset: length, autoAlpha: 0.95 });
      }
    });

    gsap.set(svg, { autoAlpha: 1, scale: 0.76, rotation: -7, transformOrigin: '50% 50%' });
    gsap.set('.spell-intro__copy', { autoAlpha: 0, y: 18 });
    gsap.set(runes, { autoAlpha: 0, scale: 0.35, transformOrigin: '50% 50%' });
    gsap.set(flash, { autoAlpha: 0, scale: 0.25, transformOrigin: '50% 50%' });

    const timeline = gsap.timeline({ onComplete: finishIntro });
    window.hollyIntroTimeline = timeline;

    timeline.to(svg, {
      scale: 1,
      rotation: 0,
      duration: 1.28,
      ease: 'back.out(1.35)'
    }, 0.05);

    timeline.to(drawPaths.filter((path) => path.classList.contains('sigil-draw--outer')), {
      strokeDashoffset: 0,
      duration: 1.32,
      stagger: 0.035,
      ease: 'power2.inOut'
    }, 0.12);

    timeline.to(drawPaths.filter((path) => path.classList.contains('sigil-draw--inner')), {
      strokeDashoffset: 0,
      duration: 1.08,
      stagger: 0.045,
      ease: 'power2.inOut'
    }, 0.68);

    timeline.to(runes, {
      autoAlpha: 0.82,
      scale: 1,
      duration: 0.58,
      stagger: 0.075,
      ease: 'back.out(2)'
    }, 1.08);

    timeline.to(outerWheel, {
      rotation: 360,
      transformOrigin: '50% 50%',
      duration: 2.65,
      ease: 'power2.out'
    }, 0.28);

    timeline.to(innerWheel, {
      rotation: -540,
      transformOrigin: '50% 50%',
      duration: 2.65,
      ease: 'power2.out'
    }, 0.28);

    timeline.to(core, {
      rotation: 45,
      scale: 1.08,
      transformOrigin: '50% 50%',
      duration: 1.1,
      ease: 'back.out(2)'
    }, 1.18);

    timeline.to('.spell-intro__copy', {
      autoAlpha: 1,
      y: 0,
      duration: 0.72,
      ease: 'power3.out'
    }, 1.58);

    timeline.to(flash, {
      autoAlpha: 0.88,
      scale: 1.35,
      duration: 0.3,
      ease: 'power3.out'
    }, 2.52);

    timeline.to(flash, {
      autoAlpha: 0,
      scale: 2.55,
      duration: 0.75,
      ease: 'power2.out'
    }, 2.78);

    timeline.to(svg, {
      scale: 1.8,
      rotation: 14,
      autoAlpha: 0,
      filter: 'blur(7px)',
      duration: 1.18,
      ease: 'power3.in'
    }, 2.78);

    timeline.to(veil, {
      '--iris': '160%',
      duration: 1.26,
      ease: 'power4.inOut'
    }, 2.82);

    timeline.call(function () {
      document.documentElement.classList.remove('intro-pending');
      if (scene && scene.dismissSigil) scene.dismissSigil();
    }, [], 2.82);
  }

  if (reducedMotion) {
    revealSiteImmediately();
    document.querySelectorAll('.reveal').forEach((item) => item.classList.add('is-visible'));
  } else if (introPending) {
    playIntro();
  } else {
    revealSiteImmediately();
    animateHero();
    setupScrollAnimations();
  }

  if (skipButton) {
    skipButton.addEventListener('click', function () {
      if (window.hollyIntroTimeline) window.hollyIntroTimeline.progress(1);
      else finishIntro();
    });
  }

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && document.body.classList.contains('intro-active')) {
      if (window.hollyIntroTimeline) window.hollyIntroTimeline.progress(1);
      else finishIntro();
    }
  });
})();