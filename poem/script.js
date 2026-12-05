



document.addEventListener("DOMContentLoaded", () => {
  const tear = document.getElementById("tear-sprite");
  if (!tear) return;

  tear.style.transform = "translate(0px, 0px)";

  setTimeout(() => {
    tear.style.transition = "transform 2.8s ease-in-out";
    tear.style.transform = "translate(-180px, -100px)";
  }, 38000);
});


document.addEventListener("DOMContentLoaded", () => {
  const audio = document.getElementById("bg-music");
  const btn = document.getElementById("audio-btn");
  if (!btn) return;

  let started = false;
  if (audio) audio.volume = 0.35;

  const syncLabel = () => {
    btn.textContent = audio && !audio.paused && !audio.muted ? "השתק" : "נגן";
  };

  const playSound = () => {
    if (!audio) return syncLabel();
    audio.muted = false;
    audio.play().then(syncLabel).catch(syncLabel);
  };

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!started) {
      started = true;
      document.body.classList.add("is-playing");
      document.dispatchEvent(new Event("experience:start"));
      playSound();
      return;
    }
    if (!audio) return;
    audio.paused ? playSound() : ((audio.muted = !audio.muted), syncLabel());
  });

  ["play", "pause", "volumechange"].forEach((ev) => audio?.addEventListener(ev, syncLabel));
  syncLabel();
});