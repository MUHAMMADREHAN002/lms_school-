import { useEffect } from 'react';
import './TableColumnFilters.css';

const FILTER_ROW_SELECTOR = 'tr[data-column-filter-row="true"]';

const normalizeText = (value) =>
  String(value || '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

const getHeaderLabel = (cell, index) => {
  const label = normalizeText(cell.textContent).toUpperCase();
  return label || `COLUMN ${index + 1}`;
};

const applyFilters = (table) => {
  const filterRow = table.querySelector(FILTER_ROW_SELECTOR);
  const tbody = table.tBodies?.[0];
  if (!filterRow || !tbody) return;

  const filters = Array.from(filterRow.querySelectorAll('input')).map((input) =>
    normalizeText(input.value)
  );

  Array.from(tbody.rows).forEach((row) => {
    const cells = Array.from(row.cells);
    const matches = filters.every((filter, index) => {
      if (!filter) return true;
      return normalizeText(cells[index]?.textContent).includes(filter);
    });

    row.style.display = matches ? '' : 'none';
  });
};

const syncFilterRow = (table) => {
  const thead = table.tHead;
  const tbody = table.tBodies?.[0];
  if (!thead || !tbody) return;

  const headerRow = Array.from(thead.rows).find(
    (row) => row.dataset.columnFilterRow !== 'true'
  );
  if (!headerRow) return;

  const headerCells = Array.from(headerRow.cells);
  if (!headerCells.length) return;

  const labels = headerCells.map(getHeaderLabel);
  const signature = labels.join('|');
  const existingFilterRow = thead.querySelector(FILTER_ROW_SELECTOR);

  if (existingFilterRow?.dataset.signature === signature) {
    applyFilters(table);
    return;
  }

  existingFilterRow?.remove();

  const filterRow = document.createElement('tr');
  filterRow.dataset.columnFilterRow = 'true';
  filterRow.dataset.signature = signature;
  filterRow.className = 'global-column-filter-row';

  labels.forEach((label) => {
    const th = document.createElement('th');
    th.className = 'global-column-filter-cell';

    const input = document.createElement('input');
    input.type = 'search';
    input.placeholder = `Filter ${label}`;
    input.setAttribute('aria-label', `Filter ${label}`);
    input.className = 'global-column-filter-input';
    input.addEventListener('input', () => applyFilters(table));

    th.appendChild(input);
    filterRow.appendChild(th);
  });

  headerRow.insertAdjacentElement('afterend', filterRow);
  table.classList.add('global-column-filter-table');
  applyFilters(table);
};

const enhanceTables = () => {
  document.querySelectorAll('table').forEach(syncFilterRow);
};

export default function TableColumnFilters() {
  useEffect(() => {
    let queued = false;

    const scheduleEnhance = () => {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(() => {
        queued = false;
        enhanceTables();
      });
    };

    enhanceTables();

    const observer = new MutationObserver(scheduleEnhance);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, []);

  return null;
}
