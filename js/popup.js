const settings = document.querySelectorAll("select[name]");
const settingsStatus = document.querySelector("#settings-status");

async function loadSettings() {
  try {
    const saved = await chrome.storage.local.get(["readingDirection", "pageLayout"]);
    for (const select of settings) {
      const option = Array.from(select.options).find(({ value }) => value === saved[select.name]);
      select.value = (option || select.options[0]).value;
      select.disabled = false;
    }
  } catch {
    settingsStatus.textContent = "설정을 불러오지 못했습니다.";
  }
}

for (const select of settings) {
  select.addEventListener("change", async () => {
    for (const setting of settings) setting.disabled = true;
    try {
      await chrome.storage.local.set({ [select.name]: select.value });
      settingsStatus.textContent = "";
      for (const setting of settings) setting.disabled = false;
    } catch {
      settingsStatus.textContent = "설정을 저장하지 못했습니다.";
      await loadSettings();
    }
  });
}

loadSettings();
