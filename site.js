const projects = [
  { slug: "automotive", title: "Automotive cut", category: "Automotive", filter: "short", format: "portrait", drive: "1pnnFXzysh-OujFoidZW_kao45tsLjj_B" },
  { slug: "studio", title: "Voidcut studio ad", category: "Motion", filter: "motion", format: "portrait", drive: "1_HlXWXiHM7uS-ExASgQgjBIYg1soCW5I" },
  { slug: "short-form", title: "Short-form edit", category: "Short form", filter: "short", format: "portrait", drive: "1trTKFVBndTG2q99paJkQmXECF3wjHL4o" },
  { slug: "long-form", title: "Long-form edit", category: "Long form", filter: "long", format: "landscape", drive: "1jYbBhsGiAAvdYY1k_49v_MkpcuCHBHdw" },
  { slug: "event", title: "Event recap", category: "Event", filter: "short", format: "landscape", drive: "1AzjDbnH9O3sHPcqzSGCdl2UxDJoIuoaP" },
  { slug: "podcast", title: "Podcast intro", category: "Podcast", filter: "podcast", format: "portrait", drive: "1b_KeghOoJcoNe0IRFnVg92VfwPLozPCy" },
  { slug: "real-estate", title: "Property edit", category: "Real estate", filter: "short", format: "portrait", drive: "1QxwBuJw3GCVHI7jkcE3oZvPZUzXmtsBP" },
  { slug: "music-video", title: "Music video", category: "Music video", filter: "long", format: "embed", drive: "1eJyivKVeVmpqwom0o5gaC1i7BlSHlj5m", external: true },
];

const grid = document.querySelector("#work-grid");
const filters = [...document.querySelectorAll("[data-filter]")];
const status = document.querySelector("#work-status");
const hero = document.querySelector("#hero-film");
const filmControls = document.querySelector(".hero-controls");
const filmPlay = document.querySelector("[data-film-play]");
const filmSound = document.querySelector("[data-film-sound]");
const filmStatus = document.querySelector("[data-film-status]");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let heroVisible = false;
let allowAutoPlay = true;
let activeGalleryVideo;
let activeDrivePlayer;
const previewToggle = document.querySelector("[data-preview-toggle]");
const previewVisibility = new Map();
let previewsEnabled = !reducedMotion.matches;

const driveURL = project => `https://drive.google.com/file/d/${project.drive}/view`;

function projectCard(project) {
  const article = document.createElement("article");
  article.className = "project";
  article.dataset.category = project.filter;
  article.dataset.format = project.format;
  article.dataset.reveal = "";
  const [posterWidth, posterHeight] = project.format === "portrait" ? [720, 1280] : [1280, 720];
  const artwork = project.external
    ? `<span class="media-fallback">${project.title}</span>`
    : `<img src="assets/work/${project.slug}.webp" alt="" width="${posterWidth}" height="${posterHeight}" loading="lazy" decoding="async">
       <video class="work-preview" data-source="assets/work/previews/${project.slug}.mp4" muted playsinline loop preload="none" aria-hidden="true" disablepictureinpicture></video>`;
  article.innerHTML = `
    <div class="work-image">
      <a href="${driveURL(project)}" class="project-trigger" aria-label="Play ${project.title}">
        ${artwork}
        <span class="play-mark" aria-hidden="true"><svg class="icon"><use href="#play"/></svg></span>
      </a>
    </div>
    <div class="project-caption"><h3>${project.title}</h3><span>${project.category}</span></div>`;
  const preview = article.querySelector(".work-preview");
  if (preview) preparePreview(preview);
  const trigger = article.querySelector(".project-trigger");
  trigger.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (project.external) playDriveProject(trigger, project);
    else playProject(trigger, project);
  });
  return article;
}

const cards = projects.map(projectCard);
grid.append(...cards);

function filterWork(filter) {
  grid.dataset.filter = filter;
  filters.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.filter === filter)));
  let visible = 0;
  for (const card of cards) {
    card.hidden = filter !== "all" && card.dataset.category !== filter;
    if (card.hidden) card.querySelector(".project-film")?.pause();
    else visible++;
  }
  if (activeDrivePlayer?.frame.closest(".project").hidden) closeDriveProject();
  refreshPreviews();
  status.textContent = `${visible} ${visible === 1 ? "project" : "projects"} shown`;
}

filters.forEach(button => button.addEventListener("click", () => filterWork(button.dataset.filter)));
filterWork("all");
document.querySelector("[data-work-filter]").addEventListener("click", event => filterWork(event.currentTarget.dataset.workFilter));

function preparePreview(video) {
  video.muted = true;
  video.addEventListener("playing", () => video.classList.add("has-frame"), { once: true });
  previewVisibility.set(video, false);
}

function refreshPreviews() {
  for (const [video, visible] of previewVisibility) {
    if (!previewsEnabled || document.hidden || !visible || !video.isConnected || video.closest("[hidden]")) {
      video.pause();
      continue;
    }
    if (!video.hasAttribute("src")) video.src = video.dataset.source;
    if (video.paused) video.play().catch(() => { /* Keep the poster when autoplay is unavailable. */ });
  }
}

function syncPreviewToggle() {
  previewToggle.querySelector("span").textContent = previewsEnabled ? "Pause previews" : "Play previews";
  previewToggle.querySelector("use").setAttribute("href", previewsEnabled ? "#pause" : "#play");
}

const previewObserver = "IntersectionObserver" in window && new IntersectionObserver(entries => {
  for (const entry of entries) previewVisibility.set(entry.target, entry.intersectionRatio >= 0.22);
  refreshPreviews();
}, { threshold: 0.22 });

if (previewObserver) {
  for (const video of previewVisibility.keys()) previewObserver.observe(video);
  previewToggle.hidden = false;
  syncPreviewToggle();
}

previewToggle.addEventListener("click", () => {
  previewsEnabled = !previewsEnabled;
  syncPreviewToggle();
  refreshPreviews();
});

document.addEventListener("visibilitychange", refreshPreviews);
reducedMotion.addEventListener("change", event => {
  previewsEnabled = !event.matches;
  syncPreviewToggle();
  refreshPreviews();
});

function closeDriveProject() {
  if (!activeDrivePlayer) return;
  const { frame, trigger, originalLink, category } = activeDrivePlayer;
  frame.replaceWith(trigger);
  originalLink.replaceWith(category);
  activeDrivePlayer = undefined;
}

function playDriveProject(trigger, project) {
  hero.pause();
  activeGalleryVideo?.pause();
  const category = trigger.closest(".project").querySelector(".project-caption span");
  const frame = document.createElement("iframe");
  frame.title = project.title;
  frame.src = `https://drive.google.com/file/d/${project.drive}/preview`;
  frame.allow = "autoplay; fullscreen";
  const originalLink = document.createElement("a");
  originalLink.href = driveURL(project);
  originalLink.className = "text-link";
  originalLink.target = "_blank";
  originalLink.rel = "noopener";
  originalLink.textContent = "Open on Drive";
  trigger.replaceWith(frame);
  category.replaceWith(originalLink);
  activeDrivePlayer = { frame, trigger, originalLink, category };
  frame.focus({ preventScroll: true });
}

function playProject(trigger, project) {
  hero.pause();
  closeDriveProject();
  activeGalleryVideo?.pause();
  const preview = trigger.querySelector(".work-preview");
  preview.pause();
  previewObserver?.unobserve?.(preview);
  previewVisibility.set(preview, false);
  const video = document.createElement("video");
  video.className = "project-film";
  video.controls = true;
  video.playsInline = true;
  video.setAttribute("playsinline", "");
  video.setAttribute("aria-label", project.title);
  video.poster = `assets/work/${project.slug}.webp`;
  video.src = `assets/work/${project.slug}.mp4`;
  video.addEventListener("play", () => {
    hero.pause();
    closeDriveProject();
    if (activeGalleryVideo !== video) activeGalleryVideo?.pause();
    activeGalleryVideo = video;
  });
  video.addEventListener("error", () => {
    trigger.setAttribute("aria-label", `Open ${project.title} on Google Drive`);
    const fallback = trigger.cloneNode(true);
    fallback.querySelector(".work-preview").remove();
    clearPlayer.remove();
    previewVisibility.delete(preview);
    fallback.target = "_blank";
    fallback.rel = "noopener";
    video.replaceWith(fallback);
    if (activeGalleryVideo === video) activeGalleryVideo = undefined;
    fallback.focus({ preventScroll: true });
  }, { once: true });
  const clearPlayer = document.createElement("button");
  clearPlayer.type = "button";
  clearPlayer.className = "clear-player";
  clearPlayer.setAttribute("aria-label", `Back to preview for ${project.title}`);
  clearPlayer.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#close"/></svg>';
  clearPlayer.addEventListener("click", () => {
    video.pause();
    if (activeGalleryVideo === video) activeGalleryVideo = undefined;
    video.removeAttribute("src");
    video.load();
    video.replaceWith(trigger);
    clearPlayer.remove();
    previewObserver?.observe?.(preview);
    trigger.focus({ preventScroll: true });
  });
  trigger.replaceWith(video);
  video.after(clearPlayer);
  video.focus({ preventScroll: true });
  video.play().catch(() => { /* Play remains available in the native controls. */ });
}

function updateFilmControls() {
  const paused = hero.paused;
  filmPlay.querySelector("span").textContent = paused ? "Play" : "Pause";
  filmPlay.querySelector("use").setAttribute("href", paused ? "#play" : "#pause");
  filmSound.querySelector("span").textContent = hero.muted ? "Unmute" : "Mute";
  filmSound.querySelector("use").setAttribute("href", hero.muted ? "#sound-off" : "#sound-on");
}

function playHero(userInitiated = false) {
  hero.play().catch(() => {
    if (userInitiated && hero.error) filmStatus.textContent = "The featured film could not load.";
    updateFilmControls();
  });
}

filmPlay.addEventListener("click", () => {
  allowAutoPlay = false;
  if (hero.paused) playHero(true);
  else hero.pause();
});

filmSound.addEventListener("click", () => {
  allowAutoPlay = false;
  hero.muted = !hero.muted;
  if (!hero.muted && hero.paused) playHero(true);
});

for (const event of ["play", "pause", "volumechange"]) {
  hero.addEventListener(event, updateFilmControls);
}
hero.addEventListener("play", () => {
  activeGalleryVideo?.pause();
  closeDriveProject();
});
hero.addEventListener("playing", () => hero.classList.add("is-playing"), { once: true });
hero.addEventListener("error", () => {
  filmControls.hidden = true;
  filmStatus.textContent = "The featured film could not load.";
}, true);
hero.muted = true;
updateFilmControls();
filmControls.hidden = false;

function updateAutoPlay() {
  if (!heroVisible || document.hidden) {
    hero.pause();
    return;
  }
  if (allowAutoPlay && !reducedMotion.matches && hero.muted && !activeDrivePlayer && (!activeGalleryVideo || activeGalleryVideo.paused)) {
    playHero();
  }
}

if ("IntersectionObserver" in window) {
  const filmVisibility = new IntersectionObserver(([entry]) => {
    heroVisible = entry.intersectionRatio >= 0.3;
    updateAutoPlay();
  }, { threshold: 0.3 });
  filmVisibility.observe(hero);
} else {
  heroVisible = true;
  updateAutoPlay();
}

document.addEventListener("visibilitychange", updateAutoPlay);
reducedMotion.addEventListener("change", () => {
  if (reducedMotion.matches) hero.pause();
  else updateAutoPlay();
});

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-revealed");
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.12 });

  document.querySelectorAll("[data-reveal]").forEach(section => {
    if (section.getBoundingClientRect().top >= window.innerHeight) {
      section.classList.add("will-reveal");
      observer.observe(section);
    }
  });
}
