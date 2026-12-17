/* global document, window, fetch, FormData, localStorage, URL, navigator */

const DEFAULT_NURSERY_PLANTS = [
  'Grafted Fruit Bearings',
  'Budded Calamansi',
  'Dwarf Coconuts',
  'Forest Trees',
  'Ornamental Trees',
  'Plant Cuttings',
  'Seed-grown Plants',
  'Garden Soil',
];

const state = {
  appMode: 'record', // 'schedule' | 'record'
  labelPosition: 'bottom', // 'top' | 'center' | 'bottom' (applied to all photos)
  locations: { provinces: [] },
  lastSelectedProvince: '',
  nextId: 1,
  items: [],
  schedNextId: 1,
  schedAreas: [],
  schedLastProvince: '',
  schedSelectedPlants: new Set(DEFAULT_NURSERY_PLANTS),
  processedImages: [],
  lastProcessedDate: null,
  serverStatus: {
    watermarkAvailable: true,
    serverAiConfigured: false,
  },
};

const els = {
  btnModeSchedule: document.getElementById('btnModeSchedule'),
  btnModeRecord: document.getElementById('btnModeRecord'),
  scheduleWorkspace: document.getElementById('scheduleWorkspace'),
  recordWorkspace: document.getElementById('recordWorkspace'),
  floatingAddBar: document.getElementById('floatingAddBar'),
  schedDate: document.getElementById('schedDate'),
  schedStyle: document.getElementById('schedStyle'),
  btnAddSchedArea: document.getElementById('btnAddSchedArea'),
  schedAreasContainer: document.getElementById('schedAreasContainer'),
  chkSchedFreeDelivery: document.getElementById('chkSchedFreeDelivery'),
  chkSchedCOD: document.getElementById('chkSchedCOD'),
  chkSchedBulkDiscount: document.getElementById('chkSchedBulkDiscount'),
  chkSchedShortProv: document.getElementById('chkSchedShortProv'),
  schedPlantsGrid: document.getElementById('schedPlantsGrid'),
  schedExtraNote: document.getElementById('schedExtraNote'),
  btnGenerateSchedule: document.getElementById('btnGenerateSchedule'),
  schedSourceBadge: document.getElementById('schedSourceBadge'),
  btnRegenSchedule: document.getElementById('btnRegenSchedule'),
  btnCopySchedule: document.getElementById('btnCopySchedule'),
  schedAiPromptBanner: document.getElementById('schedAiPromptBanner'),
  btnOpenAiFromSched: document.getElementById('btnOpenAiFromSched'),
  schedWarning: document.getElementById('schedWarning'),
  schedCaptionOutput: document.getElementById('schedCaptionOutput'),
  schedCharCount: document.getElementById('schedCharCount'),
  postDate: document.getElementById('postDate'),
  labelPositionGroup: document.getElementById('labelPositionGroup'),
  plantsNote: document.getElementById('plantsNote'),
  chkFreeDelivery: document.getElementById('chkFreeDelivery'),
  chkLateUpload: document.getElementById('chkLateUpload'),
  chkWatermark: document.getElementById('chkWatermark'),
  watermarkToggleWrap: document.getElementById('watermarkToggleWrap'),
  chkShortProvince: document.getElementById('chkShortProvince'),
  chkIncludeNoPhoto: document.getElementById('chkIncludeNoPhoto'),
  itemsContainer: document.getElementById('itemsContainer'),
  itemCountBadge: document.getElementById('itemCountBadge'),
  btnAddDelivery: document.getElementById('btnAddDelivery'),
  btnAddMeetup: document.getElementById('btnAddMeetup'),
  btnAddPickup: document.getElementById('btnAddPickup'),
  btnProcess: document.getElementById('btnProcess'),
  captionOutput: document.getElementById('captionOutput'),
  captionCharCount: document.getElementById('captionCharCount'),
  captionSourceBadge: document.getElementById('captionSourceBadge'),
  captionWarning: document.getElementById('captionWarning'),
  btnShuffleCaption: document.getElementById('btnShuffleCaption'),
  btnCopyCaption: document.getElementById('btnCopyCaption'),
  processedCountBadge: document.getElementById('processedCountBadge'),
  batchDownloadActions: document.getElementById('batchDownloadActions'),
  btnDownloadZip: document.getElementById('btnDownloadZip'),
  btnDownloadEach: document.getElementById('btnDownloadEach'),
  processedGallery: document.getElementById('processedGallery'),
  lightboxModal: document.getElementById('lightboxModal'),
  lightboxTitle: document.getElementById('lightboxTitle'),
  lightboxImg: document.getElementById('lightboxImg'),
  lightboxDownload: document.getElementById('lightboxDownload'),
  btnAiSettings: document.getElementById('btnAiSettings'),
  aiStatusDot: document.getElementById('aiStatusDot'),
  aiSettingsModal: document.getElementById('aiSettingsModal'),
  chkUseAi: document.getElementById('chkUseAi'),
  inputApiKey: document.getElementById('inputApiKey'),
  serverKeyHint: document.getElementById('serverKeyHint'),
  btnClearApiKey: document.getElementById('btnClearApiKey'),
  btnSaveAiSettings: document.getElementById('btnSaveAiSettings'),
  toastContainer: document.getElementById('toastContainer'),
};

function getTodayIso(offsetDays = 0) {
  const now = new Date();
  now.setDate(now.getDate() + offsetDays);
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function setAppMode(mode) {
  state.appMode = mode;
  const isSchedule = mode === 'schedule';

  els.scheduleWorkspace.classList.toggle('hidden', !isSchedule);
  els.scheduleWorkspace.classList.toggle('flex', isSchedule);

  els.recordWorkspace.classList.toggle('hidden', isSchedule);
  els.recordWorkspace.classList.toggle('flex', !isSchedule);

  els.floatingAddBar.classList.toggle('hidden', isSchedule);

  const schedPill = els.btnModeSchedule.querySelector('[data-role="active-pill"]');
  const recordPill = els.btnModeRecord.querySelector('[data-role="active-pill"]');

  if (isSchedule) {
    els.btnModeSchedule.classList.add('border-primary', 'shadow-xs');
    els.btnModeSchedule.classList.remove('border-base-300');
    els.btnModeRecord.classList.remove('border-primary', 'shadow-xs');
    els.btnModeRecord.classList.add('border-base-300');
    if (schedPill) schedPill.classList.remove('hidden');
    if (recordPill) recordPill.classList.add('hidden');
  } else {
    els.btnModeRecord.classList.add('border-primary', 'shadow-xs');
    els.btnModeRecord.classList.remove('border-base-300');
    els.btnModeSchedule.classList.remove('border-primary', 'shadow-xs');
    els.btnModeSchedule.classList.add('border-base-300');
    if (recordPill) recordPill.classList.remove('hidden');
    if (schedPill) schedPill.classList.add('hidden');
  }
}

function addSchedArea() {
  state.schedAreas.push({
    id: state.schedNextId++,
    provinceCode: '',
  });
  renderSchedAreas();
}

function removeSchedArea(id) {
  state.schedAreas = state.schedAreas.filter((a) => a.id !== id);
  if (state.schedAreas.length === 0) {
    state.schedAreas.push({
      id: state.schedNextId++,
      provinceCode: '',
    });
  }
  renderSchedAreas();
}

function formatSchedArea(area) {
  const prov = getProvinceObj(area.provinceCode);
  if (!prov) return '';
  if (prov.name.toLowerCase() === 'albay') {
    return 'Legazpi to Tabaco';
  }
  return els.chkSchedShortProv.checked ? prov.shortName : prov.name;
}

function renderSchedAreas() {
  els.schedAreasContainer.innerHTML = '';
  state.schedAreas.forEach((area) => {
    const formatted = formatSchedArea(area);

    const row = document.createElement('div');
    row.className = 'flex flex-col sm:flex-row sm:items-center gap-3 bg-base-200/45 border border-base-300/80 rounded-field p-3';
    row.innerHTML = `
      <div class="flex-1 min-w-0" data-combo="sched-prov"></div>
      <div class="flex items-center justify-between sm:justify-end gap-2 shrink-0">
        <span class="badge badge-soft badge-success text-xs font-medium ${formatted ? '' : 'hidden'}">${escapeHtml(formatted)}</span>
        <button type="button" data-action="remove-area" class="btn btn-sm btn-ghost btn-square text-base-content/50 hover:text-error" title="Remove area" aria-label="Remove area">✕</button>
      </div>
    `;

    mountSearchableSelect(row.querySelector('[data-combo="sched-prov"]'), {
      options: state.locations.provinces.map((p) => ({ value: p.code, label: p.name })),
      value: area.provinceCode,
      placeholder: 'Search Bicol province...',
      onChange: (val) => {
        area.provinceCode = val;
        renderSchedAreas();
      },
    });

    row.querySelector('[data-action="remove-area"]').addEventListener('click', () => removeSchedArea(area.id));
    els.schedAreasContainer.appendChild(row);
  });
}

function renderSchedPlants() {
  els.schedPlantsGrid.innerHTML = '';
  DEFAULT_NURSERY_PLANTS.forEach((plant) => {
    const label = document.createElement('label');
    label.className = 'label cursor-pointer justify-start gap-2.5 px-3 py-2 rounded-field border border-base-300/80 bg-base-200/35 hover:bg-base-200/70 text-sm text-base-content/85';
    const checked = state.schedSelectedPlants.has(plant);
    label.innerHTML = `
      <input type="checkbox" class="checkbox checkbox-sm checkbox-success" ${checked ? 'checked' : ''} />
      <span>${escapeHtml(plant)}</span>
    `;
    label.querySelector('input').addEventListener('change', (e) => {
      if (e.target.checked) {
        state.schedSelectedPlants.add(plant);
      } else {
        state.schedSelectedPlants.delete(plant);
      }
    });
    els.schedPlantsGrid.appendChild(label);
  });
}

function updateSchedCharCount() {
  const len = (els.schedCaptionOutput.value || '').length;
  els.schedCharCount.textContent = `${len} chars`;
}

async function handleGenerateScheduleCaption() {
  const isoDate = els.schedDate.value || getTodayIso(1);
  const areas = state.schedAreas.map(formatSchedArea).filter(Boolean);
  if (areas.length === 0) {
    showToast('Please select at least one target province in Bicol.', 'error');
    return;
  }

  const aiPrefs = getAiPrefs();
  const plants = DEFAULT_NURSERY_PLANTS.filter((p) => state.schedSelectedPlants.has(p));

  els.btnGenerateSchedule.disabled = true;
  els.btnRegenSchedule.disabled = true;
  const origBtnText = els.btnGenerateSchedule.textContent;
  els.btnGenerateSchedule.innerHTML = '<span class="loading loading-spinner loading-sm"></span> Generating...';

  try {
    const res = await fetch('/api/schedule-caption', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        isoDate,
        areas,
        isFreeDelivery: els.chkSchedFreeDelivery.checked,
        isCOD: els.chkSchedCOD.checked,
        hasBulkDiscount: els.chkSchedBulkDiscount.checked,
        plants,
        extraNote: els.schedExtraNote.value,
        style: els.schedStyle.value,
        useAI: aiPrefs.useAI,
        apiKey: aiPrefs.apiKey,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to generate schedule caption');

    els.schedCaptionOutput.value = data.caption || '';
    updateSchedCharCount();
    els.schedSourceBadge.textContent = data.source === 'gemini-ai' ? 'Gemini AI' : 'Built-in';
    els.schedSourceBadge.className =
      data.source === 'gemini-ai'
        ? 'badge badge-sm badge-soft badge-success'
        : 'badge badge-sm badge-ghost text-base-content/70';

    if (data.warning) {
      els.schedWarning.textContent = data.warning;
      els.schedWarning.classList.remove('hidden');
    } else {
      els.schedWarning.classList.add('hidden');
    }

    showToast('Schedule caption generated!');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    els.btnGenerateSchedule.disabled = false;
    els.btnRegenSchedule.disabled = false;
    els.btnGenerateSchedule.textContent = origBtnText;
  }
}

function showToast(message, type = 'success') {
  const alertClass =
    type === 'error'
      ? 'alert-error'
      : type === 'warning'
      ? 'alert-warning'
      : 'alert-neutral';
  const div = document.createElement('div');
  div.className = `alert ${alertClass} text-sm py-2.5 px-4 shadow-sm`;
  div.textContent = message;
  els.toastContainer.appendChild(div);
  setTimeout(() => {
    div.remove();
  }, 3000);
}

function getProvinceObj(provinceCode) {
  return state.locations.provinces.find((p) => p.code === provinceCode) || null;
}

function getCityObj(provinceCode, cityCode) {
  const prov = getProvinceObj(provinceCode);
  if (!prov) return null;
  return prov.cities.find((c) => c.code === cityCode) || null;
}

function buildItemLabel(item) {
  if (item.mode === 'pickup') {
    return (item.pickupLabel || 'Sold via Pick-up').trim() || 'Sold via Pick-up';
  }
  const prov = getProvinceObj(item.provinceCode);
  const city = getCityObj(item.provinceCode, item.cityCode);
  const parts = [];
  if (item.street && item.street.trim()) parts.push(item.street.trim());
  if (item.barangay && item.barangay.trim()) parts.push(item.barangay.trim());
  if (city) parts.push(city.name);
  if (prov) {
    parts.push(els.chkShortProvince.checked ? prov.shortName : prov.name);
  }
  return parts.join(', ');
}

function createNewItem(mode = 'delivery') {
  const presetProvince =
    mode === 'delivery' || mode === 'meetup' ? state.lastSelectedProvince : '';

  return {
    id: state.nextId++,
    mode,
    provinceCode: presetProvince,
    cityCode: '',
    barangay: '',
    street: '',
    pickupLabel: 'Sold via Pick-up',
    isRepeatOrder: false,
    file: null,
    previewUrl: null,
  };
}

function addItem(mode = 'delivery', scrollIntoView = false) {
  const created = createNewItem(mode);
  state.items.push(created);
  renderItems();
  if (scrollIntoView) {
    const newCard = els.itemsContainer.querySelector(`[data-id="${created.id}"]`);
    if (newCard) {
      newCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }
}

function removeItem(id) {
  const idx = state.items.findIndex((it) => it.id === id);
  if (idx === -1) return;
  const [removed] = state.items.splice(idx, 1);
  if (removed.previewUrl) URL.revokeObjectURL(removed.previewUrl);
  if (state.items.length === 0) {
    state.items.push(createNewItem('delivery'));
  }
  renderItems();
}

function updateItemCountBadge() {
  els.itemCountBadge.textContent = String(state.items.length);
}

function updateCharCount() {
  const len = (els.captionOutput.value || '').length;
  els.captionCharCount.textContent = `${len} chars`;
}

function updateAiStatusDot() {
  const prefs = getAiPrefs();
  const active = prefs.useAI && (Boolean(prefs.apiKey) || state.serverStatus.serverAiConfigured);
  els.aiStatusDot.className = active ? 'status status-sm status-success' : 'status status-sm';
  if (els.schedAiPromptBanner) {
    els.schedAiPromptBanner.classList.toggle('hidden', active);
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function attachFileToItem(item, file) {
  if (!file || !file.type.startsWith('image/')) return;
  if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
  item.file = file;
  item.previewUrl = URL.createObjectURL(file);
  renderItems();
}

/**
 * Reusable searchable combobox dropdown for Province, City/Municipality, and Barangay.
 * options: Array<{ value: string, label: string }>
 */
function mountSearchableSelect(container, { options, value, placeholder, disabled = false, allowClear = false, onChange }) {
  const selectedOpt = options.find((o) => o.value === value) || null;
  let activeIndex = -1;
  let isOpen = false;
  let filtered = options;

  const hasClear = Boolean(allowClear && selectedOpt && !disabled);
  container.className = 'relative';
  container.innerHTML = `
    <div class="relative flex items-center">
      <input
        type="text"
        class="input w-full ${hasClear ? 'pr-14' : 'pr-8'} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}"
        placeholder="${escapeHtml(placeholder)}"
        value="${escapeHtml(selectedOpt ? selectedOpt.label : '')}"
        autocomplete="off"
        ${disabled ? 'disabled' : ''}
      />
      <div class="absolute right-1.5 flex items-center gap-0.5">
        ${
          hasClear
            ? `<button type="button" data-role="clear" class="btn btn-xs btn-ghost btn-circle text-base-content/50 hover:text-error" title="Clear" aria-label="Clear">✕</button>`
            : ''
        }
        <span class="pointer-events-none text-base-content/45 px-1" aria-hidden="true">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
            <path d="m6 9 6 6 6-6"/>
          </svg>
        </span>
      </div>
    </div>
    <ul
      data-role="menu"
      class="hidden absolute left-0 min-w-full w-max max-w-[20rem] mt-1 max-h-60 overflow-y-auto bg-base-100 border border-base-300 rounded-box shadow-lg z-50 p-1 text-sm"
    ></ul>
  `;

  const inputEl = container.querySelector('input');
  const menuEl = container.querySelector('[data-role="menu"]');
  const clearBtn = container.querySelector('[data-role="clear"]');

  if (clearBtn) {
    clearBtn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      onChange('');
    });
  }

  if (disabled) return;

  function renderList(query = '') {
    const q = query.trim().toLowerCase();
    filtered = q
      ? options.filter((o) => o.label.toLowerCase().includes(q))
      : options;

    activeIndex = filtered.length > 0 ? 0 : -1;
    menuEl.innerHTML = '';

    if (filtered.length === 0) {
      const emptyLi = document.createElement('li');
      emptyLi.className = 'px-3 py-2 text-base-content/50 italic';
      emptyLi.textContent = 'No matches found';
      menuEl.appendChild(emptyLi);
      return;
    }

    filtered.forEach((opt, idx) => {
      const li = document.createElement('li');
      const isSelected = opt.value === value;
      li.className = `px-3 py-2 rounded-field cursor-pointer transition-colors ${
        isSelected
          ? 'bg-primary/15 text-base-content font-medium'
          : 'hover:bg-base-200 text-base-content/90'
      }`;
      li.textContent = opt.label;
      li.dataset.idx = String(idx);
      li.addEventListener('mousedown', (e) => {
        e.preventDefault();
        selectOption(opt);
      });
      menuEl.appendChild(li);
    });
  }

  function highlightActive() {
    const items = menuEl.querySelectorAll('li[data-idx]');
    items.forEach((li, idx) => {
      if (idx === activeIndex) {
        li.classList.add('bg-base-200');
        li.scrollIntoView({ block: 'nearest' });
      } else {
        li.classList.remove('bg-base-200');
      }
    });
  }

  function openMenu() {
    isOpen = true;
    renderList('');
    menuEl.classList.remove('hidden');
  }

  function closeMenu() {
    isOpen = false;
    menuEl.classList.add('hidden');
    // Restore label of currently selected option if user typed something partial without selecting
    const cur = options.find((o) => o.value === value);
    inputEl.value = cur ? cur.label : '';
  }

  function selectOption(opt) {
    isOpen = false;
    menuEl.classList.add('hidden');
    inputEl.value = opt.label;
    onChange(opt.value);
  }

  inputEl.addEventListener('focus', () => {
    inputEl.select();
    openMenu();
  });

  inputEl.addEventListener('click', () => {
    if (!isOpen) openMenu();
  });

  inputEl.addEventListener('input', () => {
    if (!isOpen) {
      isOpen = true;
      menuEl.classList.remove('hidden');
    }
    renderList(inputEl.value);
    highlightActive();
  });

  inputEl.addEventListener('keydown', (e) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      openMenu();
      e.preventDefault();
      return;
    }
    if (!isOpen) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filtered.length > 0) {
        activeIndex = (activeIndex + 1) % filtered.length;
        highlightActive();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filtered.length > 0) {
        activeIndex = (activeIndex - 1 + filtered.length) % filtered.length;
        highlightActive();
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0 && filtered[activeIndex]) {
        selectOption(filtered[activeIndex]);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeMenu();
      inputEl.blur();
    }
  });

  inputEl.addEventListener('blur', () => {
    setTimeout(() => {
      if (isOpen) closeMenu();
    }, 120);
  });
}

function renderItems() {
  updateItemCountBadge();
  els.itemsContainer.innerHTML = '';
  const includeNoPhoto = els.chkIncludeNoPhoto.checked;

  state.items.forEach((item, index) => {
    const prov = getProvinceObj(item.provinceCode);
    const cities = prov ? prov.cities : [];
    const city = getCityObj(item.provinceCode, item.cityCode);
    const barangays = city ? city.barangays : [];
    const formattedLabel = buildItemLabel(item);
    const isAddressMode = item.mode === 'delivery' || item.mode === 'meetup';
    const numStr = String(index + 1).padStart(2, '0');
    const fileInputId = `file-item-${item.id}`;

    const card = document.createElement('div');
    card.className = 'bg-base-100 border border-base-300 rounded-box shadow-xs p-6 flex flex-col gap-5';
    card.dataset.id = String(item.id);

    card.innerHTML = `
      <!-- Item Header -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-3">
          <span class="w-7 h-7 rounded-full bg-primary/15 text-primary text-sm font-mono font-semibold flex items-center justify-center">${numStr}</span>
          <div class="join">
            <button type="button" data-action="mode" data-mode="delivery" class="btn btn-sm join-item font-medium ${item.mode === 'delivery' ? 'btn-neutral' : 'bg-base-200/60 border-base-300 text-base-content/80'}">Delivery</button>
            <button type="button" data-action="mode" data-mode="meetup" class="btn btn-sm join-item font-medium ${item.mode === 'meetup' ? 'btn-neutral' : 'bg-base-200/60 border-base-300 text-base-content/80'}">Meet-up</button>
            <button type="button" data-action="mode" data-mode="pickup" class="btn btn-sm join-item font-medium ${item.mode === 'pickup' ? 'btn-neutral' : 'bg-base-200/60 border-base-300 text-base-content/80'}">Pick-up</button>
          </div>
          <label class="label cursor-pointer gap-2 p-0 text-sm text-base-content/80">
            <input type="checkbox" class="checkbox checkbox-sm checkbox-success" data-field="isRepeatOrder" ${item.isRepeatOrder ? 'checked' : ''} />
            <span>Repeat order</span>
          </label>
        </div>
        <button type="button" data-action="remove" class="btn btn-sm btn-ghost btn-square text-base-content/45 hover:text-error" title="Remove transaction" aria-label="Remove transaction">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
          </svg>
        </button>
      </div>

      <!-- Item Body: Fields + Photo Dropzone -->
      <div class="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
        <div class="sm:col-span-8 flex flex-col gap-4">
          ${
            isAddressMode
              ? `
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <fieldset class="fieldset p-0">
                <legend class="fieldset-legend text-sm font-medium text-base-content/75 pt-0">Province</legend>
                <div data-combo="province"></div>
              </fieldset>

              <fieldset class="fieldset p-0">
                <legend class="fieldset-legend text-sm font-medium text-base-content/75 pt-0">City / Municipality</legend>
                <div data-combo="city"></div>
              </fieldset>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <fieldset class="fieldset p-0">
                <legend class="fieldset-legend text-sm font-medium text-base-content/75 pt-0">Barangay <span class="font-normal text-base-content/45">(optional)</span></legend>
                <div data-combo="barangay"></div>
              </fieldset>

              <fieldset class="fieldset p-0">
                <legend class="fieldset-legend text-sm font-medium text-base-content/75 pt-0">Street / Landmark <span class="font-normal text-base-content/45">(optional)</span></legend>
                <input
                  type="text"
                  class="input w-full"
                  data-field="street"
                  value="${escapeHtml(item.street)}"
                  placeholder="e.g. J Hernandez Ave"
                />
              </fieldset>
            </div>
          `
              : `
            <fieldset class="fieldset p-0">
              <legend class="fieldset-legend text-sm font-medium text-base-content/75 pt-0">Photo &amp; Caption Label</legend>
              <input
                type="text"
                class="input w-full"
                data-field="pickupLabel"
                value="${escapeHtml(item.pickupLabel)}"
                placeholder="Sold via Pick-up"
              />
            </fieldset>
          `
          }

          <div class="flex items-center gap-2 text-sm text-base-content/70 bg-base-200/60 rounded-field px-3.5 py-2.5 truncate">
            <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 shrink-0 text-accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
              <circle cx="12" cy="10" r="3"/>
            </svg>
            <span data-role="label-preview" class="truncate ${formattedLabel ? 'text-base-content/90 font-medium' : 'italic text-base-content/45'}">${escapeHtml(formattedLabel || 'Select an address')}</span>
          </div>
        </div>

        <!-- Photo Dropzone Column -->
        <div class="sm:col-span-4 flex flex-col gap-2.5">
          <input type="file" id="${fileInputId}" accept="image/*" class="hidden" data-field="file" />
          <label
            for="${fileInputId}"
            data-role="dropzone"
            class="group relative block w-full aspect-[4/3] rounded-field border border-dashed border-base-300 bg-base-200/60 hover:border-primary/50 hover:bg-primary/5 transition-colors cursor-pointer overflow-hidden"
          >
            ${
              item.previewUrl
                ? `
              <img src="${item.previewUrl}" alt="Selected photo" class="w-full h-full object-cover" />
              <div class="absolute inset-0 bg-neutral/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-sm font-medium text-neutral-content">
                Replace photo
              </div>
            `
                : `
              <div class="w-full h-full flex flex-col items-center justify-center gap-2 text-base-content/55 p-3 text-center">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                  <polyline points="17 8 12 3 7 8"/>
                  <line x1="12" x2="12" y1="3" y2="15"/>
                </svg>
                <span class="text-sm">Upload or drop photo</span>
                <span class="text-xs text-base-content/45">(optional)</span>
              </div>
            `
            }
          </label>

          ${
            item.file
              ? `
            <button type="button" data-action="clear-photo" class="btn btn-sm btn-ghost w-full text-base-content/65 hover:text-error">Remove photo</button>
          `
              : `
            <div class="text-xs px-2.5 py-1.5 rounded-field text-center ${
              includeNoPhoto
                ? 'bg-primary/10 text-base-content/75'
                : 'bg-base-200 text-base-content/50'
            }">
              ${includeNoPhoto ? 'No photo — included in caption' : 'No photo — excluded from caption'}
            </div>
          `
          }
        </div>
      </div>
    `;

    // Mount searchable dropdowns for Delivery & Meet-up
    if (isAddressMode) {
      mountSearchableSelect(card.querySelector('[data-combo="province"]'), {
        options: state.locations.provinces.map((p) => ({ value: p.code, label: p.name })),
        value: item.provinceCode,
        placeholder: 'Search province...',
        onChange: (val) => {
          item.provinceCode = val;
          item.cityCode = '';
          item.barangay = '';
          if (val) state.lastSelectedProvince = val;
          renderItems();
        },
      });

      mountSearchableSelect(card.querySelector('[data-combo="city"]'), {
        options: cities.map((c) => ({ value: c.code, label: c.name })),
        value: item.cityCode,
        placeholder: prov ? 'Search city or town...' : 'Choose province first',
        disabled: !prov,
        onChange: (val) => {
          item.cityCode = val;
          item.barangay = '';
          renderItems();
        },
      });

      mountSearchableSelect(card.querySelector('[data-combo="barangay"]'), {
        options: barangays.map((b) => ({ value: b, label: b })),
        value: item.barangay,
        placeholder: city ? 'Search barangay...' : 'Choose city first',
        disabled: !city,
        allowClear: true,
        onChange: (val) => {
          item.barangay = val;
          renderItems();
        },
      });
    }

    // Wire events
    card.querySelectorAll('[data-action="mode"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const newMode = btn.dataset.mode;
        item.mode = newMode;
        if ((newMode === 'delivery' || newMode === 'meetup') && !item.provinceCode && state.lastSelectedProvince) {
          item.provinceCode = state.lastSelectedProvince;
        }
        renderItems();
      });
    });

    card.querySelector('[data-action="remove"]').addEventListener('click', () => removeItem(item.id));

    const clearPhotoBtn = card.querySelector('[data-action="clear-photo"]');
    if (clearPhotoBtn) {
      clearPhotoBtn.addEventListener('click', () => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
        item.file = null;
        item.previewUrl = null;
        renderItems();
      });
    }

    const streetInput = card.querySelector('[data-field="street"]');
    if (streetInput) {
      streetInput.addEventListener('input', (e) => {
        item.street = e.target.value;
        updateLivePreview(card, item);
      });
    }

    const pickupInput = card.querySelector('[data-field="pickupLabel"]');
    if (pickupInput) {
      pickupInput.addEventListener('input', (e) => {
        item.pickupLabel = e.target.value;
        updateLivePreview(card, item);
      });
    }

    const repeatCheckbox = card.querySelector('[data-field="isRepeatOrder"]');
    if (repeatCheckbox) {
      repeatCheckbox.addEventListener('change', (e) => {
        item.isRepeatOrder = e.target.checked;
      });
    }

    const fileInput = card.querySelector('[data-field="file"]');
    if (fileInput) {
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) attachFileToItem(item, file);
      });
    }

    // Drag & drop support on photo dropzone
    const dropzone = card.querySelector('[data-role="dropzone"]');
    if (dropzone) {
      dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('border-primary', 'bg-base-200');
      });
      dropzone.addEventListener('dragleave', () => {
        dropzone.classList.remove('border-primary', 'bg-base-200');
      });
      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('border-primary', 'bg-base-200');
        const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (file) attachFileToItem(item, file);
      });
    }

    els.itemsContainer.appendChild(card);
  });
}

function updateLivePreview(card, item) {
  const previewEl = card.querySelector('[data-role="label-preview"]');
  if (!previewEl) return;
  const text = buildItemLabel(item);
  previewEl.textContent = text || 'Select an address';
  previewEl.className = text
    ? 'truncate text-base-content/90 font-medium'
    : 'truncate italic text-base-content/45';
}

function syncLateUploadByDate() {
  const val = els.postDate.value || getTodayIso();
  const today = getTodayIso();
  els.chkLateUpload.checked = val < today;
}

function getAiPrefs() {
  return {
    useAI: localStorage.getItem('lenis_use_ai') !== 'false',
    apiKey: localStorage.getItem('lenis_gemini_key') || '',
  };
}

function validateItems() {
  const includeNoPhoto = els.chkIncludeNoPhoto.checked;
  const built = [];
  for (let i = 0; i < state.items.length; i++) {
    const it = state.items[i];
    const labelText = buildItemLabel(it);
    if (!labelText) {
      showToast(`Transaction ${String(i + 1).padStart(2, '0')}: select at least a province and city.`, 'error');
      return null;
    }
    if (!includeNoPhoto && !it.file) {
      continue;
    }
    built.push({
      mode: it.mode,
      labelText,
      isRepeatOrder: Boolean(it.isRepeatOrder),
      file: it.file,
    });
  }
  if (built.length === 0) {
    showToast('No items to include. Attach a photo or enable "Include no-photo in caption".', 'warning');
    return null;
  }
  return built;
}

function revokeProcessedUrls() {
  for (const img of state.processedImages) {
    if (img.url && img.url.startsWith('blob:')) {
      URL.revokeObjectURL(img.url);
    }
  }
  state.processedImages = [];
}

function renderProcessedGallery(images) {
  if (!images || images.length === 0) {
    els.processedCountBadge.classList.add('hidden');
    els.batchDownloadActions.classList.add('hidden');
    els.processedGallery.innerHTML = `
      <div class="col-span-full py-8 px-4 text-center text-sm text-base-content/55">
        Caption generated! Attach photos to transactions to stamp and batch-download them.
      </div>
    `;
    return;
  }

  els.processedCountBadge.textContent = `${images.length} ${images.length === 1 ? 'photo' : 'photos'}`;
  els.processedCountBadge.classList.remove('hidden');
  els.batchDownloadActions.classList.remove('hidden');

  els.processedGallery.innerHTML = '';
  images.forEach((img) => {
    const tile = document.createElement('div');
    tile.className = 'group border border-base-300 rounded-field overflow-hidden bg-base-200/40';
    tile.innerHTML = `
      <div class="aspect-square bg-base-200 cursor-pointer overflow-hidden" data-role="open-lightbox">
        <img src="${img.url}" alt="${escapeHtml(img.labelText)}" class="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200" />
      </div>
      <div class="px-2.5 py-2 flex items-center justify-between gap-1 bg-base-100 border-t border-base-300">
        <span class="text-xs truncate text-base-content/85" title="${escapeHtml(img.labelText)}">${escapeHtml(img.labelText)}</span>
        <a href="${img.url}" download="${escapeHtml(img.fileName)}" class="btn btn-xs btn-ghost btn-square shrink-0" title="Download" aria-label="Download image">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" x2="12" y1="15" y2="3"/>
          </svg>
        </a>
      </div>
    `;

    tile.querySelector('[data-role="open-lightbox"]').addEventListener('click', () => {
      els.lightboxTitle.textContent = `${img.labelText} — ${img.fileName}`;
      els.lightboxImg.src = img.url;
      els.lightboxDownload.href = img.url;
      els.lightboxDownload.download = img.fileName;
      els.lightboxModal.showModal();
    });

    els.processedGallery.appendChild(tile);
  });
}

function triggerFileDownload(url, fileName) {
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

async function handleDownloadZip() {
  if (!state.processedImages.length) {
    showToast('No processed photos to download yet.', 'warning');
    return;
  }

  const isoDate = state.lastProcessedDate || els.postDate.value || getTodayIso();
  const origHtml = els.btnDownloadZip.innerHTML;
  els.btnDownloadZip.disabled = true;
  els.btnDownloadZip.innerHTML = '<span class="loading loading-spinner loading-xs"></span> Zipping...';

  try {
    const entries = state.processedImages.map((img) => ({
      name: `${isoDate}/${img.fileName}`,
      data: img.blob,
    }));

    const captionText = (els.captionOutput.value || '').trim();
    if (captionText) {
      entries.push({
        name: `${isoDate}/caption.txt`,
        data: captionText,
      });
    }

    const zipBlob = await window.ZipBuilder.createZipBlob(entries);
    const zipUrl = URL.createObjectURL(zipBlob);
    triggerFileDownload(zipUrl, `lenis-nursery-${isoDate}.zip`);
    setTimeout(() => URL.revokeObjectURL(zipUrl), 15000);
    showToast(`Downloaded lenis-nursery-${isoDate}.zip (${state.processedImages.length} photo${state.processedImages.length === 1 ? '' : 's'})`);
  } catch (err) {
    showToast('Failed to build ZIP: ' + err.message, 'error');
  } finally {
    els.btnDownloadZip.disabled = false;
    els.btnDownloadZip.innerHTML = origHtml;
  }
}

function handleDownloadEach() {
  if (!state.processedImages.length) {
    showToast('No processed photos to download yet.', 'warning');
    return;
  }
  state.processedImages.forEach((img, i) => {
    setTimeout(() => {
      triggerFileDownload(img.url, img.fileName);
    }, i * 200);
  });
  showToast(`Downloading ${state.processedImages.length} photo${state.processedImages.length === 1 ? '' : 's'}...`);
}

function displayCaptionResult(caption, source, warning) {
  els.captionOutput.value = caption || '';
  updateCharCount();
  els.captionSourceBadge.textContent = source === 'gemini-ai' ? 'Gemini AI' : 'Built-in';
  els.captionSourceBadge.className =
    source === 'gemini-ai'
      ? 'badge badge-sm badge-soft badge-success'
      : 'badge badge-sm badge-ghost text-base-content/70';

  if (warning) {
    els.captionWarning.textContent = warning;
    els.captionWarning.classList.remove('hidden');
  } else {
    els.captionWarning.classList.add('hidden');
  }
}

async function handleProcess() {
  const built = validateItems();
  if (!built) return;

  const isoDate = els.postDate.value || getTodayIso();
  const aiPrefs = getAiPrefs();
  const applyWatermark = els.chkWatermark.checked;
  const globalPosition = state.labelPosition;

  els.btnProcess.disabled = true;
  els.btnProcess.innerHTML = '<span class="loading loading-spinner loading-sm"></span> Processing...';

  try {
    // 1. Stamp all uploaded images in-browser (zero server storage, no upload size limits)
    const stampTasks = [];
    for (let i = 0; i < built.length; i++) {
      const item = built[i];
      if (!item.file) continue;
      stampTasks.push(
        window.ImageStamper.stampTransactionImage({
          file: item.file,
          index: i,
          mode: item.mode,
          labelText: item.labelText,
          isoDate,
          position: globalPosition,
          applyWatermark,
        })
      );
    }

    // 2. Generate caption via stateless API in parallel
    const captionPromise = fetch('/api/caption', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        isoDate,
        items: built.map((b) => ({
          mode: b.mode,
          labelText: b.labelText,
          isRepeatOrder: b.isRepeatOrder,
        })),
        isLateUpload: els.chkLateUpload.checked,
        isFreeDelivery: els.chkFreeDelivery.checked,
        plantsNote: els.plantsNote.value,
        useAI: aiPrefs.useAI,
        apiKey: aiPrefs.apiKey,
      }),
    }).then(async (res) => {
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Caption generation failed');
      return data;
    });

    const [stampedImages, captionData] = await Promise.all([
      Promise.all(stampTasks),
      captionPromise,
    ]);

    revokeProcessedUrls();
    state.processedImages = stampedImages;
    state.lastProcessedDate = isoDate;

    displayCaptionResult(captionData.caption, captionData.source, captionData.warning);
    renderProcessedGallery(stampedImages);

    const count = stampedImages.length;
    showToast(
      count > 0
        ? `Ready! ${count} photo${count === 1 ? '' : 's'} stamped for batch download & caption generated.`
        : 'Caption generated! Ready to copy.'
    );
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    els.btnProcess.disabled = false;
    els.btnProcess.textContent = 'Process Photos & Generate Caption';
  }
}

async function handleShuffleCaption() {
  const built = validateItems();
  if (!built) return;

  const isoDate = els.postDate.value || getTodayIso();
  const aiPrefs = getAiPrefs();

  els.btnShuffleCaption.disabled = true;
  const origHtml = els.btnShuffleCaption.innerHTML;
  els.btnShuffleCaption.innerHTML = '<span class="loading loading-spinner loading-xs"></span>';

  try {
    const res = await fetch('/api/caption', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        isoDate,
        items: built.map((b) => ({
          mode: b.mode,
          labelText: b.labelText,
          isRepeatOrder: b.isRepeatOrder,
        })),
        isLateUpload: els.chkLateUpload.checked,
        isFreeDelivery: els.chkFreeDelivery.checked,
        plantsNote: els.plantsNote.value,
        useAI: aiPrefs.useAI,
        apiKey: aiPrefs.apiKey,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to generate caption');
    displayCaptionResult(data.caption, data.source, data.warning);
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    els.btnShuffleCaption.disabled = false;
    els.btnShuffleCaption.innerHTML = origHtml;
  }
}

async function init() {
  els.postDate.value = getTodayIso(0);
  els.schedDate.value = getTodayIso(1);
  syncLateUploadByDate();
  renderSchedPlants();

  const prefs = getAiPrefs();
  els.chkUseAi.checked = prefs.useAI;
  els.inputApiKey.value = prefs.apiKey;

  try {
    const [locRes, statusRes] = await Promise.all([
      fetch('/data/bicol-locations.json'),
      fetch('/api/status'),
    ]);
    state.locations = await locRes.json();
    state.serverStatus = await statusRes.json();

    if (!state.serverStatus.watermarkAvailable) {
      els.watermarkToggleWrap.classList.add('hidden');
    }
    if (state.serverStatus.serverAiConfigured) {
      els.serverKeyHint.textContent = 'Server GEMINI_API_KEY is already configured (you can leave this blank).';
    }
    updateAiStatusDot();
  } catch (err) {
    showToast('Failed to load Bicol location data: ' + err.message, 'error');
  }

  addItem('delivery', false);
  addSchedArea();
  setAppMode('record');

  els.btnModeSchedule.addEventListener('click', () => setAppMode('schedule'));
  els.btnModeRecord.addEventListener('click', () => setAppMode('record'));
  els.btnAddSchedArea.addEventListener('click', addSchedArea);
  els.chkSchedShortProv.addEventListener('change', renderSchedAreas);
  els.btnGenerateSchedule.addEventListener('click', handleGenerateScheduleCaption);
  els.btnRegenSchedule.addEventListener('click', handleGenerateScheduleCaption);
  els.schedCaptionOutput.addEventListener('input', updateSchedCharCount);
  els.btnCopySchedule.addEventListener('click', async () => {
    const text = els.schedCaptionOutput.value;
    if (!text.trim()) {
      showToast('Nothing to copy yet.', 'warning');
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast('Schedule caption copied to clipboard.');
    } catch {
      els.schedCaptionOutput.select();
      document.execCommand('copy');
      showToast('Schedule caption copied.');
    }
  });

  els.postDate.addEventListener('change', syncLateUploadByDate);
  if (els.labelPositionGroup) {
    els.labelPositionGroup.querySelectorAll('[data-pos]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.labelPosition = btn.dataset.pos;
        els.labelPositionGroup.querySelectorAll('[data-pos]').forEach((b) => {
          const active = b.dataset.pos === state.labelPosition;
          b.className = active
            ? 'btn flex-1 join-item btn-neutral font-medium'
            : 'btn flex-1 join-item bg-base-200/60 border-base-300 text-base-content/80 font-medium';
        });
      });
    });
  }
  els.chkShortProvince.addEventListener('change', renderItems);
  els.chkIncludeNoPhoto.addEventListener('change', renderItems);
  els.captionOutput.addEventListener('input', updateCharCount);
  els.btnAddDelivery.addEventListener('click', () => addItem('delivery', true));
  els.btnAddMeetup.addEventListener('click', () => addItem('meetup', true));
  els.btnAddPickup.addEventListener('click', () => addItem('pickup', true));
  els.btnProcess.addEventListener('click', handleProcess);
  els.btnShuffleCaption.addEventListener('click', handleShuffleCaption);
  els.btnDownloadZip.addEventListener('click', handleDownloadZip);
  els.btnDownloadEach.addEventListener('click', handleDownloadEach);

  els.btnCopyCaption.addEventListener('click', async () => {
    const text = els.captionOutput.value;
    if (!text.trim()) {
      showToast('Nothing to copy yet.', 'warning');
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast('Caption copied to clipboard.');
    } catch {
      els.captionOutput.select();
      document.execCommand('copy');
      showToast('Caption copied.');
    }
  });

  els.btnAiSettings.addEventListener('click', () => {
    els.aiSettingsModal.showModal();
  });

  if (els.btnOpenAiFromSched) {
    els.btnOpenAiFromSched.addEventListener('click', () => {
      els.aiSettingsModal.showModal();
    });
  }

  els.btnSaveAiSettings.addEventListener('click', () => {
    const key = els.inputApiKey.value.trim();
    localStorage.setItem('lenis_use_ai', String(els.chkUseAi.checked));
    localStorage.setItem('lenis_gemini_key', key);
    updateAiStatusDot();
    els.aiSettingsModal.close();
    showToast(key ? 'Gemini AI key saved in browser!' : 'AI settings saved.');
  });

  els.btnClearApiKey.addEventListener('click', () => {
    els.inputApiKey.value = '';
    localStorage.removeItem('lenis_gemini_key');
    updateAiStatusDot();
    showToast('Cleared saved browser API key.');
  });
}

init();
