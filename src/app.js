(function () {
  const filaments = Array.isArray(window.FILAMENT_DATA) ? window.FILAMENT_DATA : [];
  const purposeOptions = [
    { id: "all", label: "全部", keywords: [] },
    { id: "beginner", label: "新手", keywords: ["新手", "低气味", "模型"] },
    { id: "functional", label: "功能件", keywords: ["功能件", "结构", "承力", "工装", "夹具"] },
    { id: "outdoor", label: "户外", keywords: ["户外", "耐候", "UV", "汽车外饰"] },
    { id: "heat", label: "耐热", keywords: ["耐热", "高温", "工程件"] },
    { id: "flexible", label: "柔性", keywords: ["柔性", "密封", "防震", "保护套"] },
    { id: "strong", label: "高强度", keywords: ["高强度", "高刚性", "耐磨", "无人机"] },
    { id: "low-odor", label: "低气味", keywords: ["低气味", "室内"] }
  ];

  const state = {
    query: "",
    purpose: "all",
    openPrinterOnly: false,
    nozzleMax: 260,
    bedMax: 110,
    selectedIds: new Set(["pla", "petg", "asa"])
  };

  const elements = {
    totalCount: document.querySelector("#total-count"),
    selectedCount: document.querySelector("#selected-count"),
    searchInput: document.querySelector("#search-input"),
    purposeButtons: document.querySelector("#purpose-buttons"),
    openPrinterOnly: document.querySelector("#open-printer-only"),
    nozzleRange: document.querySelector("#nozzle-range"),
    nozzleValue: document.querySelector("#nozzle-value"),
    bedRange: document.querySelector("#bed-range"),
    bedValue: document.querySelector("#bed-value"),
    recommendationList: document.querySelector("#recommendation-list"),
    resultCount: document.querySelector("#result-count"),
    cardGrid: document.querySelector("#card-grid"),
    compareTip: document.querySelector("#compare-tip"),
    compareTableWrap: document.querySelector("#compare-table-wrap"),
    clearSelection: document.querySelector("#clear-selection")
  };

  function parseRangeMax(value) {
    const matches = String(value || "").match(/\d+/g);
    if (!matches || matches.length === 0) return 0;
    return Math.max(...matches.map(Number));
  }

  function normalize(value) {
    return String(value || "").trim().toLowerCase();
  }

  function includesAny(values, keywords) {
    const text = values.join(" ").toLowerCase();
    return keywords.some((keyword) => text.includes(keyword.toLowerCase()));
  }

  function getPurpose() {
    return purposeOptions.find((item) => item.id === state.purpose) || purposeOptions[0];
  }

  function searchableText(item) {
    return [
      item.id,
      item.name,
      ...(item.aliases || []),
      ...(item.bestFor || []),
      ...(item.avoidFor || []),
      item.notes
    ].join(" ");
  }

  function identityTokens(item) {
    return [item.id, item.name, ...(item.aliases || [])]
      .join(" ")
      .toLowerCase()
      .split(/[^a-z0-9+]+/)
      .filter(Boolean);
  }

  function matchesQuery(item) {
    const query = normalize(state.query);
    if (!query) return true;
    if (/^[a-z0-9+-]{1,3}$/.test(query)) {
      return identityTokens(item).some((token) => token === query || token.startsWith(`${query}-`));
    }
    return normalize(searchableText(item)).includes(query);
  }

  function matchesPurpose(item) {
    const purpose = getPurpose();
    if (purpose.id === "all") return true;
    return includesAny([...(item.bestFor || []), item.notes || "", item.name || ""], purpose.keywords);
  }

  function compatibilityIssues(item) {
    const issues = [];
    if (state.openPrinterOnly && item.requiresEnclosure) {
      issues.push("当前选择无封箱，容易翘曲或层间开裂");
    }
    if (parseRangeMax(item.nozzleTempC) > state.nozzleMax) {
      issues.push(`喷嘴最高温建议达到 ${parseRangeMax(item.nozzleTempC)} C`);
    }
    if (parseRangeMax(item.bedTempC) > state.bedMax) {
      issues.push(`热床最高温建议达到 ${parseRangeMax(item.bedTempC)} C`);
    }
    if (state.openPrinterOnly && (item.avoidFor || []).includes("无封箱打印")) {
      issues.push("材料说明中明确不适合无封箱打印");
    }
    return issues;
  }

  function purposePenalty(item) {
    const purpose = getPurpose();
    if (purpose.id === "all") return false;
    return includesAny(item.avoidFor || [], purpose.keywords);
  }

  function scoreItem(item) {
    let score = 0;
    if (matchesPurpose(item)) score += 50;
    score += Math.max(0, 6 - item.difficulty) * 2;
    score += item.strength + item.toughness + item.heatResistance + item.uvResistance + item.flexibility;
    score -= item.odorLevel;
    score -= item.moistureSensitivity;
    score -= compatibilityIssues(item).length * 30;
    if (purposePenalty(item)) score -= 20;
    if (state.purpose === "outdoor") score += item.uvResistance * 5 + item.heatResistance * 2;
    if (state.purpose === "heat") score += item.heatResistance * 6;
    if (state.purpose === "flexible") score += item.flexibility * 8;
    if (state.purpose === "strong") score += item.strength * 5 + item.toughness * 3;
    if (state.purpose === "low-odor") score -= item.odorLevel * 8;
    return score;
  }

  function filteredFilaments() {
    return filaments
      .filter((item) => matchesQuery(item))
      .filter((item) => state.purpose === "all" || matchesPurpose(item) || compatibilityIssues(item).length === 0)
      .sort((left, right) => scoreItem(right) - scoreItem(left));
  }

  function ratingDots(value) {
    return Array.from({ length: 5 }, (_, index) => (
      `<span class="${index < value ? "dot active" : "dot"}"></span>`
    )).join("");
  }

  function recommendationReason(item) {
    const issues = compatibilityIssues(item);
    if (issues.length > 0) {
      return `谨慎：${issues[0]}`;
    }
    const purpose = getPurpose();
    if (purpose.id !== "all" && matchesPurpose(item)) {
      return `匹配“${purpose.label}”用途，${item.notes}`;
    }
    return item.notes;
  }

  function statusLabel(item) {
    const issues = compatibilityIssues(item);
    if (issues.length > 0 || purposePenalty(item)) {
      return `<span class="status caution">需谨慎</span>`;
    }
    return `<span class="status good">推荐</span>`;
  }

  function renderPurposeButtons() {
    elements.purposeButtons.innerHTML = purposeOptions.map((item) => (
      `<button type="button" class="${state.purpose === item.id ? "active" : ""}" data-purpose="${item.id}">${item.label}</button>`
    )).join("");
  }

  function renderRecommendations(rows) {
    const recommended = rows.filter((item) => compatibilityIssues(item).length === 0).slice(0, 3);
    if (recommended.length === 0) {
      elements.recommendationList.innerHTML = `<p class="muted">当前条件过窄，暂时没有完全匹配的材料。放宽温度或封箱条件再试。</p>`;
      return;
    }
    elements.recommendationList.innerHTML = recommended.map((item) => (
      `<article class="recommendation-card">
        <strong>${item.name}</strong>
        <p>${recommendationReason(item)}</p>
      </article>`
    )).join("");
  }

  function renderCards(rows) {
    elements.resultCount.textContent = `${rows.length} 个结果`;
    if (rows.length === 0) {
      elements.cardGrid.innerHTML = `<div class="empty-state">没有匹配的耗材。可以清空搜索词或放宽设备条件。</div>`;
      return;
    }

    elements.cardGrid.innerHTML = rows.map((item) => {
      const selected = state.selectedIds.has(item.id);
      const disableSelect = !selected && state.selectedIds.size >= 4;
      const issues = compatibilityIssues(item);
      return `<article class="filament-card ${issues.length > 0 ? "has-warning" : ""}">
        <div class="card-top">
          <div>
            <div class="material-chip">${item.name}</div>
            <h3>${item.name}</h3>
            <p>${(item.aliases || []).join(" / ")}</p>
          </div>
          ${statusLabel(item)}
        </div>
        <p class="notes">${item.notes}</p>
        <dl class="quick-specs">
          <div><dt>喷嘴</dt><dd>${item.nozzleTempC} C</dd></div>
          <div><dt>热床</dt><dd>${item.bedTempC} C</dd></div>
          <div><dt>封箱</dt><dd>${item.requiresEnclosure ? "建议" : "可无"}</dd></div>
          <div><dt>价格</dt><dd>${item.priceBandCnyPerKg} 元/kg</dd></div>
        </dl>
        <div class="rating-list">
          <span>强度 ${ratingDots(item.strength)}</span>
          <span>韧性 ${ratingDots(item.toughness)}</span>
          <span>耐热 ${ratingDots(item.heatResistance)}</span>
        </div>
        <div class="tag-row">
          ${(item.bestFor || []).map((tag) => `<span>${tag}</span>`).join("")}
        </div>
        ${issues.length > 0 ? `<p class="warning-text">不推荐原因：${issues.join("；")}</p>` : ""}
        ${item.abrasive ? `<p class="warning-text">需要硬化喷嘴，避免普通黄铜喷嘴快速磨损。</p>` : ""}
        <label class="compare-toggle">
          <input type="checkbox" data-select="${item.id}" ${selected ? "checked" : ""} ${disableSelect ? "disabled" : ""}>
          <span>${selected ? "已加入对比" : "加入对比"}</span>
        </label>
      </article>`;
    }).join("");
  }

  function compareRows(selected) {
    return [
      ["喷嘴温度", (item) => `${item.nozzleTempC} C`],
      ["热床温度", (item) => `${item.bedTempC} C`],
      ["封箱要求", (item) => item.requiresEnclosure ? "建议封箱" : "可开放式"],
      ["打印难度", (item) => `${item.difficulty}/5`],
      ["强度", (item) => `${item.strength}/5`],
      ["韧性", (item) => `${item.toughness}/5`],
      ["耐热", (item) => `${item.heatResistance}/5`],
      ["户外/UV", (item) => `${item.uvResistance}/5`],
      ["气味", (item) => `${item.odorLevel}/5`],
      ["吸湿敏感", (item) => `${item.moistureSensitivity}/5`],
      ["价格区间", (item) => `${item.priceBandCnyPerKg} 元/kg`],
      ["适合", (item) => item.bestFor.join("、")],
      ["避开", (item) => item.avoidFor.join("、")]
    ].map(([label, getter]) => (
      `<tr>
        <th>${label}</th>
        ${selected.map((item) => `<td>${getter(item)}</td>`).join("")}
      </tr>`
    )).join("");
  }

  function renderCompare() {
    const selected = filaments.filter((item) => state.selectedIds.has(item.id));
    elements.selectedCount.textContent = selected.length;
    if (selected.length < 2) {
      elements.compareTip.hidden = false;
      elements.compareTableWrap.innerHTML = "";
      return;
    }
    elements.compareTip.hidden = true;
    elements.compareTableWrap.innerHTML = `<table class="compare-table">
      <thead>
        <tr>
          <th>指标</th>
          ${selected.map((item) => `<th>${item.name}</th>`).join("")}
        </tr>
      </thead>
      <tbody>${compareRows(selected)}</tbody>
    </table>`;
  }

  function render() {
    elements.totalCount.textContent = filaments.length;
    elements.nozzleValue.textContent = state.nozzleMax;
    elements.bedValue.textContent = state.bedMax;
    renderPurposeButtons();
    const rows = filteredFilaments();
    renderRecommendations(rows);
    renderCards(rows);
    renderCompare();
  }

  elements.searchInput.addEventListener("input", (event) => {
    state.query = event.target.value;
    render();
  });

  elements.purposeButtons.addEventListener("click", (event) => {
    const button = event.target.closest("[data-purpose]");
    if (!button) return;
    state.purpose = button.dataset.purpose;
    render();
  });

  elements.openPrinterOnly.addEventListener("change", (event) => {
    state.openPrinterOnly = event.target.checked;
    render();
  });

  elements.nozzleRange.addEventListener("input", (event) => {
    state.nozzleMax = Number(event.target.value);
    render();
  });

  elements.bedRange.addEventListener("input", (event) => {
    state.bedMax = Number(event.target.value);
    render();
  });

  elements.cardGrid.addEventListener("change", (event) => {
    const input = event.target.closest("[data-select]");
    if (!input) return;
    const id = input.dataset.select;
    if (input.checked) {
      if (state.selectedIds.size >= 4) {
        input.checked = false;
        return;
      }
      state.selectedIds.add(id);
    } else {
      state.selectedIds.delete(id);
    }
    render();
  });

  elements.clearSelection.addEventListener("click", () => {
    state.selectedIds.clear();
    render();
  });

  render();
})();
