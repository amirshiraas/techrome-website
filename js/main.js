(function () {
    "use strict";

    var root = document.documentElement;
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    var wideScreen = window.matchMedia("(min-width: 768px)");

    /* ---------- Mobile navigation ---------- */

    var toggle = document.querySelector(".nav-toggle");
    var menu = document.getElementById("mainNav");

    var setMenu = function (open) {
        if (!toggle || !menu) {
            return;
        }
        menu.classList.toggle("is-open", open);
        toggle.setAttribute("aria-expanded", String(open));
    };

    if (toggle && menu) {
        toggle.addEventListener("click", function () {
            setMenu(toggle.getAttribute("aria-expanded") !== "true");
        });

        menu.addEventListener("click", function (event) {
            if (event.target.closest("a")) {
                setMenu(false);
            }
        });

        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape" && menu.classList.contains("is-open")) {
                setMenu(false);
                toggle.focus();
            }
        });
    }

    /* ---------- Active nav link ---------- */

    var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav-link[href^='#']"));
    var sections = navLinks
        .map(function (link) { return document.querySelector(link.getAttribute("href")); })
        .filter(Boolean);

    var setActiveNav = function (id) {
        navLinks.forEach(function (link) {
            var isActive = link.getAttribute("href") === "#" + id;
            link.classList.toggle("active", isActive);
            if (isActive) {
                link.setAttribute("aria-current", "true");
            } else {
                link.removeAttribute("aria-current");
            }
        });
    };

    /* ---------- Scroll reveal (only when enabled in <head>) ---------- */

    var revealItems = Array.prototype.slice.call(document.querySelectorAll(".js-reveal"));
    var showAll = function () {
        revealItems.forEach(function (item) { item.classList.add("is-visible"); });
    };

    if ("IntersectionObserver" in window) {
        if (root.classList.contains("reveal-on")) {
            var revealObserver = new IntersectionObserver(function (entries, observer) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("is-visible");
                        observer.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

            revealItems.forEach(function (item) { revealObserver.observe(item); });

            // Safety net: never leave content hidden (e.g. when printing or if the observer misfires).
            window.addEventListener("beforeprint", showAll);
            window.setTimeout(function () {
                revealItems.forEach(function (item) {
                    if (item.getBoundingClientRect().top < window.innerHeight) {
                        item.classList.add("is-visible");
                    }
                });
            }, 1200);
        }

        var sectionObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    setActiveNav(entry.target.id);
                }
            });
        }, { rootMargin: "-45% 0px -50% 0px" });

        sections.forEach(function (section) { sectionObserver.observe(section); });

        // Clear the highlight when the visitor is back at the hero.
        var hero = document.getElementById("home");
        if (hero) {
            sectionObserver.observe(hero);
        }
    } else {
        showAll();
    }

    reduceMotion.addEventListener && reduceMotion.addEventListener("change", function (event) {
        if (event.matches) {
            root.classList.remove("reveal-on");
            showAll();
        }
    });

    /* ---------- Hero video: wide screens without reduced motion only ---------- */

    var video = document.querySelector(".hero-video");

    var updateVideo = function () {
        if (!video) {
            return;
        }
        var allowVideo = wideScreen.matches && !reduceMotion.matches;

        if (allowVideo && !video.getAttribute("src")) {
            video.setAttribute("src", video.getAttribute("data-src"));
            video.muted = true;
            var playing = video.play();
            if (playing && playing.catch) {
                playing.catch(function () { /* Autoplay blocked: the poster stays visible. */ });
            }
        } else if (!allowVideo && video.getAttribute("src")) {
            video.pause();
            video.removeAttribute("src");
            video.load();
        }
    };

    if (video) {
        // If the video file is missing, fall back to the poster image.
        video.addEventListener("error", function () {
            video.removeAttribute("src");
        });
        updateVideo();
        wideScreen.addEventListener && wideScreen.addEventListener("change", updateVideo);
        reduceMotion.addEventListener && reduceMotion.addEventListener("change", updateVideo);
    }

    /* ---------- Back to top ---------- */

    var backToTop = document.querySelector(".back-to-top");
    var updateBackToTop = function () {
        if (backToTop) {
            backToTop.classList.toggle("is-visible", window.scrollY > 600);
        }
    };
    updateBackToTop();
    window.addEventListener("scroll", updateBackToTop, { passive: true });

    /* ---------- Contact form ----------
       The site is static (no server), so the form hands the message to the
       visitor's email app (mailto:) or to WhatsApp, pre-filled. */

    var form = document.getElementById("contactForm");
    var status = document.getElementById("formStatus");
    var EMAIL_TO = "info@techromeinternational.com";
    var WHATSAPP_NUMBER = "94774522112";

    if (form && status) {
        var whatsappButton = form.querySelector("[data-channel='whatsapp']");
        if (whatsappButton) {
            whatsappButton.hidden = false;
        }

        var setStatus = function (message, type) {
            status.className = "form-status " + (type ? "is-" + type : "");
            status.textContent = message;
        };

        var field = function (name) {
            return form.elements[name] ? form.elements[name].value.trim() : "";
        };

        form.addEventListener("submit", function (event) {
            event.preventDefault();

            var channel = (event.submitter && event.submitter.getAttribute("data-channel")) || "email";
            var required = ["name", "email", "message"];
            var firstInvalid = null;

            required.forEach(function (name) {
                var input = form.elements[name];
                var valid = input.checkValidity() && input.value.trim() !== "";
                input.setAttribute("aria-invalid", valid ? "false" : "true");
                if (!valid && !firstInvalid) {
                    firstInvalid = input;
                }
            });

            if (firstInvalid) {
                setStatus("Please fill in your name, a valid email address and your message.", "error");
                firstInvalid.focus();
                return;
            }

            var service = field("service") || "Not sure yet";
            var lines = [
                "Name: " + field("name"),
                "Email: " + field("email"),
                "Phone: " + (field("phone") || "-"),
                "Service: " + service,
                "",
                field("message")
            ];

            if (channel === "whatsapp") {
                var waText = "Hello Techrome, I'd like to enquire about: " + service + "\n\n" + lines.join("\n");
                window.open("https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(waText), "_blank", "noopener");
                setStatus("Thank you, " + field("name") + ". WhatsApp has opened with your message ready. Press send in WhatsApp to deliver it.", "success");
            } else {
                var subject = "Website enquiry: " + service + " (" + field("name") + ")";
                window.location.href = "mailto:" + EMAIL_TO +
                    "?subject=" + encodeURIComponent(subject) +
                    "&body=" + encodeURIComponent(lines.join("\n"));
                setStatus("Thank you, " + field("name") + ". Your email app has opened with your message ready. Press send there to deliver it. If nothing opened, email us at " + EMAIL_TO + " or call +94 774 522 112.", "success");
            }
        });

        form.addEventListener("input", function (event) {
            if (event.target.getAttribute("aria-invalid") === "true" && event.target.checkValidity() && event.target.value.trim() !== "") {
                event.target.setAttribute("aria-invalid", "false");
            }
        });
    }
})();
