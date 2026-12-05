// Click a table header to sort by that column.
// pulled from https://stackoverflow.com/questions/14267781/sorting-html-table-with-javascript
//
// It moves the rows' DOM nodes itself, so React must not reuse a sorted table: tables
// are keyed by useApiData's `version` and replaced whenever their data reloads.

import { useEffect } from 'react';

// One sort direction shared by every table: each click flips it, whichever table it's in.
let asc = false;

const getCellValue = (tr: Element, idx: number) => {
  const cell = tr.children.item(idx) as HTMLElement | null;
  return cell?.innerText || cell?.textContent || '';
};

const isNumeric = (value: string) => value !== '' && !isNaN(Number(value));

const comparer =
  (idx: number, ascending: boolean) => (a: Element, b: Element) => {
    const v1 = getCellValue(ascending ? a : b, idx);
    const v2 = getCellValue(ascending ? b : a, idx);
    return isNumeric(v1) && isNumeric(v2)
      ? Number(v1) - Number(v2)
      : v1.localeCompare(v2);
  };

function sortTable() {
  document.querySelectorAll('th').forEach((th) => {
    // Pages render more than once; attach each header's listener only once.
    if (th.dataset.sortable) return;
    th.dataset.sortable = 'true';
    th.addEventListener('click', () => {
      const table = th.closest('table');
      if (!table || !th.parentNode) return;
      asc = !asc;
      Array.from(table.querySelectorAll('tr:nth-child(n+2)'))
        .sort(comparer(Array.from(th.parentNode.children).indexOf(th), asc))
        .forEach((tr) => table.appendChild(tr));
    });
  });
}

/** Make every table header on the page sortable, after each render (cheap; idempotent). */
export function useSortTable() {
  useEffect(() => {
    sortTable();
  });
}
