(() => {
  const STORAGE_KEYS = {
    price: 'elektrik_price_v1',
    devices: 'elektrik_devices_v1',
    theme: 'elektrik_theme_v1',
  };

  const priceInput = document.getElementById('priceInput');
  const wattInput = document.getElementById('wattInput');
  const hoursInput = document.getElementById('hoursInput');
  const deviceNameInput = document.getElementById('deviceNameInput');
  const calcForm = document.getElementById('calcForm');

  const costOutput = document.getElementById('costOutput');
  const kwhOutput = document.getElementById('kwhOutput');
  const formulaOutput = document.getElementById('formulaOutput');
  const monthlyOutput = document.getElementById('monthlyOutput');
  const yearlyOutput = document.getElementById('yearlyOutput');

  const deviceListEl = document.getElementById('deviceList');
  const listCountEl = document.getElementById('listCount');
  const clearListBtn = document.getElementById('clearListBtn');
  const listTotalBox = document.getElementById('listTotalBox');
  const listTotalKwh = document.getElementById('listTotalKwh');
  const listTotalPrice = document.getElementById('listTotalPrice');
  const themeToggle = document.getElementById('themeToggle');

  let devices = [];

  const currencyFmt = new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const kwhFmt = new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 3,
  });

  function parseNumber(raw) {
    if (typeof raw !== 'string') return 0;
    const cleaned = raw.trim().replace(/\s+/g, '').replace(',', '.');
    const val = Number.parseFloat(cleaned);
    return Number.isFinite(val) && val > 0 ? val : 0;
  }

  function formatTL(value) {
    return `${currencyFmt.format(value)} ₺`;
  }

  function formatKwh(value) {
    return `${kwhFmt.format(value)} kWh`;
  }

  function formatInputNumber(num) {
    return String(num).replace('.', ',');
  }

  function calculateAndRender() {
    const price = parseNumber(priceInput.value);
    const watt = parseNumber(wattInput.value);
    const hours = parseNumber(hoursInput.value);

    const kwh = (watt * hours) / 1000;
    const cost = kwh * price;

    costOutput.textContent = formatTL(cost);
    kwhOutput.textContent = formatKwh(kwh);
    monthlyOutput.textContent = formatTL(cost * 30);
    yearlyOutput.textContent = formatTL(cost * 365);
    formulaOutput.textContent = `${watt} W × ${formatInputNumber(hours)} saat ÷ 1000 × ${currencyFmt.format(price)} ₺`;

    try {
      if (priceInput.value.trim() !== '') {
        localStorage.setItem(STORAGE_KEYS.price, priceInput.value.trim());
      }
    } catch (_) {
      // ignore storage errors
    }

    // Birim fiyat değiştiğinde listedeki maliyetleri de güncel fiyatla yeniden hesapla
    renderDeviceList();
  }

  function saveDevices() {
    try {
      localStorage.setItem(STORAGE_KEYS.devices, JSON.stringify(devices));
    } catch (_) {
      // ignore storage errors
    }
  }

  function loadState() {
    try {
      const savedPrice = localStorage.getItem(STORAGE_KEYS.price);
      if (savedPrice) {
        priceInput.value = savedPrice;
      }
      const savedDevices = localStorage.getItem(STORAGE_KEYS.devices);
      if (savedDevices) {
        const parsed = JSON.parse(savedDevices);
        if (Array.isArray(parsed)) {
          devices = parsed;
        }
      }
    } catch (_) {
      devices = [];
    }
  }

  function renderDeviceList() {
    const currentPrice = parseNumber(priceInput.value);
    deviceListEl.innerHTML = '';

    if (devices.length === 0) {
      listCountEl.textContent = 'Henüz cihaz eklenmedi';
      clearListBtn.hidden = true;
      listTotalBox.hidden = true;
      return;
    }

    listCountEl.textContent = `${devices.length} cihaz eklendi`;
    clearListBtn.hidden = false;
    listTotalBox.hidden = false;

    let totalKwh = 0;
    let totalCost = 0;

    devices.forEach((item) => {
      const kwh = (item.watt * item.hours) / 1000;
      const cost = kwh * currentPrice;
      totalKwh += kwh;
      totalCost += cost;

      const li = document.createElement('li');
      li.className = 'device-item';

      const info = document.createElement('div');
      info.className = 'device-info';

      const nameEl = document.createElement('div');
      nameEl.className = 'device-name';
      nameEl.textContent = item.name;

      const metaEl = document.createElement('div');
      metaEl.className = 'device-meta';
      metaEl.textContent = `${item.watt} W • ${formatInputNumber(item.hours)} saat • ${formatKwh(kwh)}`;

      info.appendChild(nameEl);
      info.appendChild(metaEl);

      const actions = document.createElement('div');
      actions.className = 'device-actions';

      const costEl = document.createElement('span');
      costEl.className = 'device-cost';
      costEl.textContent = formatTL(cost);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'delete-btn';
      delBtn.setAttribute('aria-label', `${item.name} cihazını sil`);
      delBtn.textContent = '×';
      delBtn.addEventListener('click', () => {
        devices = devices.filter((d) => d.id !== item.id);
        saveDevices();
        renderDeviceList();
      });

      actions.appendChild(costEl);
      actions.appendChild(delBtn);

      li.appendChild(info);
      li.appendChild(actions);
      deviceListEl.appendChild(li);
    });

    listTotalKwh.textContent = formatKwh(totalKwh);
    listTotalPrice.textContent = formatTL(totalCost);
  }

  // Canlı hesaplama
  [priceInput, wattInput, hoursInput].forEach((input) => {
    input.addEventListener('input', calculateAndRender);
  });

  // Hazır butonlar (Watt & Saat)
  document.querySelectorAll('.chip[data-watt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      wattInput.value = btn.dataset.watt;
      if (btn.dataset.name) {
        deviceNameInput.value = btn.dataset.name;
      }
      calculateAndRender();
    });
  });

  document.querySelectorAll('.chip[data-hours]').forEach((btn) => {
    btn.addEventListener('click', () => {
      hoursInput.value = formatInputNumber(btn.dataset.hours);
      calculateAndRender();
    });
  });

  // Listeye cihaz ekle
  calcForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const watt = parseNumber(wattInput.value);
    const hours = parseNumber(hoursInput.value);
    if (watt <= 0 || hours <= 0) {
      if (watt <= 0) wattInput.focus();
      else hoursInput.focus();
      return;
    }

    const name = deviceNameInput.value.trim() || `Cihaz (${watt} W)`;
    devices.unshift({
      id: Date.now() + Math.random(),
      name,
      watt,
      hours,
    });

    deviceNameInput.value = '';
    saveDevices();
    renderDeviceList();
  });

  clearListBtn.addEventListener('click', () => {
    devices = [];
    saveDevices();
    renderDeviceList();
  });

  // Tema yönetimi
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch (_) {
      // ignore
    }
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem(STORAGE_KEYS.theme);
    } catch (_) {
      // ignore
    }
    if (saved === 'dark' || saved === 'light') {
      applyTheme(saved);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      applyTheme('dark');
    } else {
      applyTheme('light');
    }
  }

  themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });

  // Başlat
  initTheme();
  loadState();
  calculateAndRender();
})();
