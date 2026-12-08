const categories = [
  "цвет", "животное", "стихия", "предмет, вещь",
  "погода", "песня", "растение", "еда",
  "природное явление", "птица", "запах", "космический объект"
];

// Стандартные портреты встроенных персонажей
const defaultPortraits = {
  vi: "../vi/viportrait.png",
  symmetra: "../symmetra/sym.png",
  anton: "../anton/anton.png",
  kieran: "../kieran/kieran.png",
  leone: "../leone/leone.png"
};

function getAssociationsData(charId) {
  const raw = localStorage.getItem(`moodboard_${charId}`);
  if (!raw) return null;
  const parsed = JSON.parse(raw);
  // Поддержка и старого формата (массив), и нового (объект с images и portrait)
  const arr = Array.isArray(parsed) ? parsed : (parsed.images || []);
  const filledCount = arr.filter(item => item !== null).length;
  return filledCount > 0 ? { images: arr, count: filledCount } : null;
}

function updateAssociationLinks() {
  const linkContainers = document.querySelectorAll(".assoc-link");
  linkContainers.forEach(el => {
    const charId = el.getAttribute("data-char-id");
    if (!charId) return;

    const data = getAssociationsData(charId);
    if (data) {
      el.innerHTML = `<a href="../association/associations.html?id=${charId}">Посмотреть ассоциации (${data.count}/12)</a>`;
    } else {
      el.innerHTML = `<a href="../association/associations.html?id=${charId}">Создать ассоциацию</a>`;
    }
  });
}

const grid = document.getElementById("grid");
const fileInput = document.getElementById("fileInput");
const saveBtn = document.getElementById("saveBtn");
const saveStatus = document.getElementById("saveStatus");

const portraitBox = document.getElementById("portraitBox");
const heroPortrait = document.getElementById("heroPortrait");
const portraitPlaceholder = document.getElementById("portraitPlaceholder");
const portraitInput = document.getElementById("portraitInput");
const changePortraitBtn = document.getElementById("changePortraitBtn");
const downloadBoardBtn = document.getElementById("downloadBoardBtn");

if (grid && fileInput) {
  const params = new URLSearchParams(window.location.search);
  const charId = params.get("id") || "vi";
  const storageKey = `moodboard_${charId}`;

  // Загружаем сохранённые данные
  const rawSaved = JSON.parse(localStorage.getItem(storageKey));
  let draftImages = Array(12).fill(null);
  let draftPortrait = null;

  if (Array.isArray(rawSaved)) {
    draftImages = rawSaved;
  } else if (rawSaved && typeof rawSaved === "object") {
    draftImages = rawSaved.images || Array(12).fill(null);
    draftPortrait = rawSaved.portrait || null;
  }

  // Если отдельный арт для мудборда не загружали, подтягиваем родной портрет персонажа
  if (!draftPortrait) {
    if (defaultPortraits[charId]) {
      draftPortrait = defaultPortraits[charId];
    } else if (charId.startsWith("custom_")) {
      const idx = Number(charId.replace("custom_", ""));
      const customChars = JSON.parse(localStorage.getItem("customCharacters")) || [];
      if (customChars[idx] && customChars[idx].image) {
        draftPortrait = customChars[idx].image;
      }
    }
  }

  let activeIndex = null;

  function renderPortrait() {
    if (draftPortrait) {
      heroPortrait.src = draftPortrait;
      heroPortrait.style.display = "block";
      portraitPlaceholder.style.display = "none";
    } else {
      heroPortrait.style.display = "none";
      portraitPlaceholder.style.display = "block";
    }
  }

  function renderBoard() {
    grid.innerHTML = "";
    categories.forEach((title, index) => {
      const cell = document.createElement("div");
      cell.className = "cell";

      const label = document.createElement("div");
      label.className = "cell-title";
      label.textContent = title;

      const box = document.createElement("div");
      box.className = "cell-box";
      box.title = "Нажмите, чтобы выбрать или заменить картинку";

      if (draftImages[index]) {
        const img = document.createElement("img");
        img.src = draftImages[index];
        box.appendChild(img);

        const delBtn = document.createElement("button");
        delBtn.className = "delete-img-btn";
        delBtn.textContent = "✕";
        delBtn.title = "Удалить картинку";
        delBtn.setAttribute("data-html2canvas-ignore", "true"); // Чтобы крестик не попал на скачанную картинку
        delBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          draftImages[index] = null;
          if (saveStatus) saveStatus.textContent = "Есть несохранённые изменения";
          renderBoard();
        });
        box.appendChild(delBtn);
      } else {
        const plus = document.createElement("span");
        plus.className = "placeholder";
        plus.textContent = "+";
        plus.setAttribute("data-html2canvas-ignore", "true"); // Чтобы плюсик в пустой ячейке не попал на скрин
        box.appendChild(plus);
      }

      box.addEventListener("click", () => {
        activeIndex = index;
        fileInput.click();
      });

      cell.appendChild(label);
      cell.appendChild(box);
      grid.appendChild(cell);
    });
  }

  // Загрузка картинки в ячейку сетки
  fileInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file || activeIndex === null) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxWidth = 250;
        const scale = maxWidth / img.width;
        canvas.width = maxWidth;
        canvas.height = img.height * scale;

        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        draftImages[activeIndex] = canvas.toDataURL("image/jpeg", 0.75);
        if (saveStatus) saveStatus.textContent = "Есть несохранённые изменения";
        renderBoard();
        fileInput.value = "";
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });

  // Загрузка или смена правого портрета
  if (portraitBox && portraitInput) {
    portraitBox.addEventListener("click", () => portraitInput.click());
    if (changePortraitBtn) {
      changePortraitBtn.addEventListener("click", () => portraitInput.click());
    }

    portraitInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const maxWidth = 400;
          const scale = maxWidth / img.width;
          canvas.width = maxWidth;
          canvas.height = img.height * scale;

          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          draftPortrait = canvas.toDataURL("image/jpeg", 0.85);
          if (saveStatus) saveStatus.textContent = "Портрет обновлён (нажмите Сохранить)";
          renderPortrait();
          portraitInput.value = "";
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // Кнопка "Сохранить"
  if (saveBtn) {
    saveBtn.addEventListener("click", () => {
      const hasAny = draftImages.some(item => item !== null);
      if (hasAny || draftPortrait) {
        localStorage.setItem(storageKey, JSON.stringify({
          images: draftImages,
          portrait: draftPortrait
        }));
      } else {
        localStorage.removeItem(storageKey);
      }
      if (saveStatus) {
        saveStatus.textContent = "Ассоциации сохранены!";
        setTimeout(() => { saveStatus.textContent = ""; }, 2500);
      }
    });
  }

  // Кнопка "Скачать ассоциации" (делает чистый PNG-снимок свитка и портрета)
 if (downloadBoardBtn) {
    downloadBoardBtn.addEventListener("click", async () => {
      downloadBoardBtn.textContent = "Создаём картинку...";
      downloadBoardBtn.disabled = true;

      try {
      const loadImg = (src) => new Promise((resolve) => {
  if (!src) return resolve(null);
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => resolve(null);
  img.src = src;
});

        // Ищем картинку по нескольким возможным путям
        const loadFirstAvailable = async (paths) => {
          for (const path of paths) {
            const img = await loadImg(path);
            if (img) return img;
          }
          return null;
        };

        const canvas = document.createElement("canvas");
        canvas.width = 1040;
        canvas.height = 680;
        const ctx = canvas.getContext("2d");

        // 1. Рисуем фон ночного леса на весь кадр (аналог background-size: cover)
        ctx.fillStyle = "#0a0a0a";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const forestImg = await loadFirstAvailable(["forest.png", "../create/forest.png", "../vi/forest.png"]);
        if (forestImg) {
          const scale = Math.max(canvas.width / forestImg.width, canvas.height / forestImg.height);
          const w = forestImg.width * scale;
          const h = forestImg.height * scale;
          ctx.drawImage(forestImg, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
        }

        // 2. Рисуем свиток слева с мягкой тенью
        const scrollX = 35;
        const scrollY = 25;
        const scrollW = 630;
        const scrollH = 630;

        ctx.save();
        ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
        ctx.shadowBlur = 25;
        ctx.shadowOffsetY = 12;

        const scrollImg = await loadFirstAvailable(["scrollist.png", "../charlist/scrollist.png"]);
        if (scrollImg) {
          ctx.drawImage(scrollImg, scrollX, scrollY, scrollW, scrollH);
        } else {
          ctx.fillStyle = "#d9cbb8";
          ctx.fillRect(scrollX, scrollY, scrollW, scrollH);
        }
        ctx.restore();

        // 3. Заголовок и перо на верхнем рулоне свитка
        ctx.fillStyle = "#141414";
        ctx.font = "800 21px 'Segoe UI', Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("МОЙ ПЕРСОНАЖ КАК", scrollX + scrollW / 2 - 20, scrollY + 46);

        const featherImg = await loadFirstAvailable(["feather.png", "../create/feather.png", "../charlist/feather.png"]);
        if (featherImg) {
          ctx.save();
          ctx.translate(scrollX + scrollW / 2 + 125, scrollY + 38);
          ctx.rotate((-10 * Math.PI) / 180);
          ctx.drawImage(featherImg, -21, -16, 42, 32);
          ctx.restore();
        }

        // 4. Сетка 4 x 3 строго внутри полотна свитка
        const startX = scrollX + 68;
        const startY = scrollY + 78;
        const colW = 113;
        const gapX = 14;
        const titleH = 26;
        const boxH = 104;
        const rowGap = 144;

        for (let i = 0; i < 12; i++) {
          const col = i % 4;
          const row = Math.floor(i / 4);
          const x = startX + col * (colW + gapX);
          const y = startY + row * rowGap;

          // Плашка заголовка категории
          ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
          ctx.fillRect(x, y, colW, titleH);
          ctx.strokeStyle = "#6b352c";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x, y, colW, titleH);

          ctx.fillStyle = "#5c261d";
          ctx.font = "bold 11px 'Segoe UI', Arial, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(categories[i], x + colW / 2, y + 17);

          // Рамка квадратика
          const boxY = y + titleH + 4;
          ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
          ctx.fillRect(x, boxY, colW, boxH);
          ctx.strokeRect(x, boxY, colW, boxH);

          if (draftImages[i]) {
            const cellImg = await loadImg(draftImages[i]);
            if (cellImg) {
              const scale = Math.max(colW / cellImg.width, boxH / cellImg.height);
              const w = cellImg.width * scale;
              const h = cellImg.height * scale;
              ctx.save();
              ctx.beginPath();
              ctx.rect(x + 1, boxY + 1, colW - 2, boxH - 2);
              ctx.clip();
              ctx.drawImage(cellImg, x + (colW - w) / 2, boxY + (boxH - h) / 2, w, h);
              ctx.restore();
            }
          }
        }

        // 5. Портрет персонажа справа в рамке с тенью
        const pX = 695;
        const pY = 115;
        const pW = 300;
        const pH = 450;

        ctx.save();
        ctx.shadowColor = "rgba(0, 0, 0, 0.95)";
        ctx.shadowBlur = 30;
        ctx.shadowOffsetY = 15;
        ctx.fillStyle = "#141414";
        ctx.fillRect(pX, pY, pW, pH);
        ctx.restore();

        if (draftPortrait) {
          const pImg = await loadImg(draftPortrait);
          if (pImg) {
            const scale = Math.max(pW / pImg.width, pH / pImg.height);
            const w = pImg.width * scale;
            const h = pImg.height * scale;
            ctx.save();
            ctx.beginPath();
            ctx.rect(pX, pY, pW, pH);
            ctx.clip();
            ctx.drawImage(pImg, pX + (pW - w) / 2, pY + (pH - h) / 2, w, h);
            ctx.restore();
          }
        }

        ctx.strokeStyle = "#595959";
        ctx.lineWidth = 3;
        ctx.strokeRect(pX, pY, pW, pH);

        // Скачивание готового PNG
        const link = document.createElement("a");
        link.download = `moodboard_${charId}.png`;
        link.href = canvas.toDataURL("image/png");
        link.click();
      } catch (err) {
        console.error(err);
        alert("Запустите страницу через Live Server в VS Code, чтобы браузер разрешил сохранить локальные картинки.");
      } finally {
        downloadBoardBtn.textContent = "Скачать ассоциации ⬇️";
        downloadBoardBtn.disabled = false;
      }
    });
  }
  renderPortrait();
  renderBoard();
}

document.addEventListener("DOMContentLoaded", updateAssociationLinks);