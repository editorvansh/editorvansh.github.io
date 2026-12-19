// EDITOR VANSH — V3.1 interactions (vanilla JS, transform/opacity only)
// Signature motion: paper-slap entrances, marker-swipe titles with red
// SVG underline draw-on, velocity-reactive marquee, editing-timeline
// playhead scrub, torn clip-path wipes, stacking work cards (desktop).
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- hero: split VANSH into slamming letters ---------- */
  var vansh = document.querySelector(".hero h1 .vansh");
  if (vansh && !reduced) {
    var word = vansh.textContent.trim();
    vansh.textContent = "";
    word.split("").forEach(function (ch, i) {
      var s = document.createElement("span");
      s.className = "ltr";
      s.style.setProperty("--i", i);
      s.textContent = ch;
      vansh.appendChild(s);
    });
  }
  document.querySelectorAll(".hero-tags span").forEach(function (el, i) {
    el.style.setProperty("--i", i);
  });

  /* ---------- red marker underline under each section-title highlight ---------- */
  document.querySelectorAll("h2.title .hl").forEach(function (hl) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "marker-line");
    svg.setAttribute("viewBox", "0 0 300 22");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");
    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M4 14 C 70 6, 150 18, 296 8");
    svg.appendChild(path);
    hl.appendChild(svg);
  });

  /* ---------- paper-slap reveals + torn wipes (staggered per group) ---------- */
  ["svc-grid", "work-grid", "steps", "photo-strip"].forEach(function (cls) {
    document.querySelectorAll("." + cls + " > .reveal").forEach(function (el, i) {
      el.style.setProperty("--d", (i * 0.09) + "s");
    });
  });
  var revealEls = document.querySelectorAll(".reveal, .torn-wipe");
  function markIn(el) {
    el.classList.add("in");
    // clear stagger delay after entrance so hovers stay snappy
    setTimeout(function () { el.style.transitionDelay = "0s"; }, 1100);
  }
  var pendingReveals = [];
  if ("IntersectionObserver" in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          markIn(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach(function (el) { io.observe(el); pendingReveals.push(el); });
  } else {
    revealEls.forEach(markIn);
  }
  // safety net: rAF loop also reveals anything in view, so content can
  // never stay stuck hidden if IntersectionObserver misbehaves
  function sweepReveals(vh) {
    for (var i = pendingReveals.length - 1; i >= 0; i--) {
      var el = pendingReveals[i];
      if (el.classList.contains("in")) { pendingReveals.splice(i, 1); continue; }
      var r = el.getBoundingClientRect();
      if (r.top < vh * 0.94 && r.bottom > 0) {
        markIn(el);
        pendingReveals.splice(i, 1);
      }
    }
  }
  if (pendingReveals.length) {
    var sweepTimer = setInterval(function () {
      sweepReveals(window.innerHeight);
      if (!pendingReveals.length) clearInterval(sweepTimer);
    }, 300);
    window.addEventListener("scroll", function () {
      sweepReveals(window.innerHeight);
    }, { passive: true });
    sweepReveals(window.innerHeight);
  }

  /* ---------- toast ---------- */
  var toast = document.getElementById("toast");
  var toastTimer = null;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove("show"); }, 2600);
  }

  /* ---------- inline video players ----------
     Videos live at videos/*.mp4 (same relative paths in preview + index).
     Desktop hover = muted preview loop; click/tap = play with sound here. */
  var hoverable = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  document.querySelectorAll(".player").forEach(function (player) {
    var video = player.querySelector("video");
    var overlay = player.querySelector(".play-overlay");
    if (!overlay) return;

    overlay.addEventListener("click", function () {
      if (!video) { // honest placeholder slot (gaming edits still coming)
        showToast(player.getAttribute("data-soon") || "Video jald aa raha hai 🎬");
        return;
      }
      document.querySelectorAll(".player video").forEach(function (v) {
        if (v !== video && !v.paused) v.pause();
      });
      player.classList.remove("previewing");
      video.muted = false;
      video.controls = true;
      var p = video.play();
      if (p && p.catch) {
        p.catch(function () {
          showToast("Video file coming soon — DM to see the work 🎬");
        });
      }
    });

    if (video) {
      video.addEventListener("play", function () {
        if (!video.muted) player.classList.add("playing");
      });
      video.addEventListener("pause", function () {
        player.classList.remove("playing", "previewing");
      });
      video.addEventListener("ended", function () {
        player.classList.remove("playing", "previewing");
      });
      video.addEventListener("error", function () {
        player.classList.remove("playing", "previewing");
      }, true);

    }
  });

  /* ---------- scroll-driven motion (one rAF loop) ----------
     marquee velocity + skew, timeline playhead scrub,
     stacking work cards, subtle poster parallax. */
  var track = document.querySelector(".marquee-track");
  var timeline = document.getElementById("timeline");
  var steps = timeline ? timeline.querySelectorAll(".step") : [];
  var workCards = document.querySelectorAll(".work-card");
  var poster = document.querySelector(".poster-card");
  var desktopMQ = window.matchMedia("(min-width: 981px)");

  if (reduced) {
    if (timeline) {
      timeline.style.setProperty("--prog", 1);
      steps.forEach(function (s) { s.classList.add("active"); });
    }
    return;
  }

  var marqueeX = 0, velocity = 0, lastY = window.scrollY;
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function frame() {
    var y = window.scrollY;
    var vh = window.innerHeight;
    velocity = velocity * 0.9 + (y - lastY) * 0.1;
    lastY = y;
    if (pendingReveals.length) sweepReveals(vh);

    // marquee: constant drift + scroll-velocity boost + skew lean
    if (track) {
      var half = track.scrollWidth / 2;
      marqueeX -= 0.9 + clamp(Math.abs(velocity), 0, 60) * 0.55;
      if (half > 0) marqueeX = ((marqueeX % half) + half) % half - half;
      var skew = clamp(velocity * -0.35, -7, 7);
      track.style.transform = "translateX(" + marqueeX + "px) skewX(" + skew + "deg)";
    }

    // process timeline: playhead scrubs DM -> Share -> Edit -> Delivery
    if (timeline) {
      var r = timeline.getBoundingClientRect();
      var prog = clamp((vh * 0.82 - r.top) / (r.height + vh * 0.25), 0, 1);
      timeline.style.setProperty("--prog", prog.toFixed(4));
      steps.forEach(function (step, i) {
        step.classList.toggle("active", prog >= (i + 0.12) / steps.length);
      });
    }

    // desktop work stack: covered card shrinks/slides under the next
    if (desktopMQ.matches) {
      for (var i = 0; i < workCards.length - 1; i++) {
        var nextTop = workCards[i + 1].getBoundingClientRect().top;
        var p = clamp(1 - (nextTop - 104) / (vh * 0.75), 0, 1);
        workCards[i].style.setProperty("--ss", (1 - p * 0.055).toFixed(4));
        workCards[i].style.setProperty("--sy", (-16 * p).toFixed(1) + "px");
      }
    }

    // hero poster: subtle parallax drift while hero scrolls away
    if (poster && y < vh) {
      poster.style.setProperty("--py", (y * 0.06).toFixed(1) + "px");
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
