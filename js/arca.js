const articleContent = document.querySelector(".article-content");

if (articleContent) {
  const imageSelector = "p img:not(.arca-emoticon)";
  const viewer = document.createElement("dialog");
  viewer.className = "web-img-viewer";
  viewer.setAttribute("aria-label", "이미지 뷰어");
  viewer.innerHTML = `
    <header class="web-img-viewer__header">
      <output class="web-img-viewer__page" aria-live="polite"></output>
      <button type="button" class="web-img-viewer__close" aria-label="뷰어 닫기" autofocus>×</button>
    </header>
    <div class="web-img-viewer__body">
      <img class="web-img-viewer__image" alt="">
      <img class="web-img-viewer__image" alt="" hidden>
    </div>
  `;

  const page = viewer.querySelector(".web-img-viewer__page");
  const closeButton = viewer.querySelector(".web-img-viewer__close");
  const body = viewer.querySelector(".web-img-viewer__body");
  const [firstImage, secondImage] = body.querySelectorAll("img");
  let images = [];
  let currentIndex = 0;
  let selectedIndex = 0;
  let visibleCount = 1;
  let rightToLeft = false;
  let pageLayout = "single";

  chrome.storage.local
    .get(["readingDirection", "pageLayout"])
    .then((settings) => applySettings(settings))
    .catch(() => {});

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local") return;
    const settings = {};
    if (changes.readingDirection)
      settings.readingDirection = changes.readingDirection.newValue;
    if (changes.pageLayout) settings.pageLayout = changes.pageLayout.newValue;
    applySettings(settings);
  });

  function applySettings(settings) {
    if ("readingDirection" in settings) {
      rightToLeft = settings.readingDirection === "rtl";
      body.dir = rightToLeft ? "rtl" : "ltr";
    }
    if ("pageLayout" in settings) {
      pageLayout = settings.pageLayout;
      if (viewer.open) showImage(selectedIndex);
    }
  }

  function setImage(target, original) {
    target.alt = original.alt;
    target.src = original.currentSrc || original.src;
  }

  function showImage(index) {
    if (index < 0 || index >= images.length) return;

    selectedIndex = index;
    const pairsStart = pageLayout === "cover" ? 1 : 0;
    const paired =
      (pageLayout === "double" || pageLayout === "cover") &&
      index >= pairsStart;
    currentIndex = paired ? index - ((index - pairsStart) % 2) : index;
    const second = paired ? images[currentIndex + 1] : undefined;
    visibleCount = second ? 2 : 1;

    setImage(firstImage, images[currentIndex]);
    secondImage.hidden = !second;
    if (second) setImage(secondImage, second);
    body.classList.toggle("web-img-viewer__body--paired", Boolean(second));
    const range = second
      ? `${currentIndex + 1}–${currentIndex + 2}`
      : currentIndex + 1;
    page.textContent = `${range} / ${images.length}`;
  }

  articleContent.addEventListener(
    "click",
    (event) => {
      const original = event.target;
      if (
        !(original instanceof HTMLImageElement) ||
        !original.matches(imageSelector)
      )
        return;

      event.preventDefault();
      images = Array.from(articleContent.querySelectorAll(imageSelector));
      showImage(images.indexOf(original));

      if (!viewer.isConnected) document.body.append(viewer);
      if (!viewer.open) viewer.showModal();
    },
    { capture: true },
  );

  closeButton.addEventListener("click", () => {
    viewer.close();
  });

  function turnPage(left) {
    showImage(currentIndex + (left === rightToLeft ? visibleCount : -1));
  }

  viewer.addEventListener("click", (event) => {
    if (closeButton.contains(event.target)) return;

    const { left, width } = viewer.getBoundingClientRect();
    turnPage(event.clientX < left + width / 2);
  });

  viewer.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

    event.preventDefault();
    event.stopPropagation();
    turnPage(event.key === "ArrowLeft");
  });
}
