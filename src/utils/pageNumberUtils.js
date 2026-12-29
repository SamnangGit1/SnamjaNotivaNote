export function toRoman(num, upper = false) {
  if (!num || num < 1) return '';
  const map = [
    [1000, 'm'],
    [900, 'cm'],
    [500, 'd'],
    [400, 'cd'],
    [100, 'c'],
    [90, 'xc'],
    [50, 'l'],
    [40, 'xl'],
    [10, 'x'],
    [9, 'ix'],
    [5, 'v'],
    [4, 'iv'],
    [1, 'i'],
  ];
  let n = Math.floor(num);
  let res = '';
  for (const [val, sym] of map) {
    while (n >= val) {
      res += sym;
      n -= val;
    }
  }
  return upper ? res.toUpperCase() : res;
}

export function formatPageNumber(num, format = 'arabic') {
  if (format === 'none' || !num || num < 1) return '';
  if (format === 'roman-lower') return toRoman(num, false);
  if (format === 'roman-upper') return toRoman(num, true);
  return String(num);
}

/**
 * Splits a section's HTML content by explicit page breaks:
 * <div data-page-break="true"...></div> or <hr data-page-break="true">
 */
export function splitSectionIntoPages(html = '') {
  if (!html) return ['<p></p>'];
  const parts = html.split(/<div[^>]*data-page-break="true"[^>]*>[\s\S]*?<\/div>|<hr[^>]*data-page-break="true"[^>]*\/?>/gi);
  return parts.length > 0 ? parts : ['<p></p>'];
}

/**
 * Resolves effective header/footer text for a section, honoring `linkToPrevious`.
 */
export function resolveSectionHeaderFooter(sections, sectionIndex, type /* 'header' | 'footer' */, variant /* 'default' | 'firstPage' | 'evenPage' */) {
  for (let i = sectionIndex; i >= 0; i--) {
    const sec = sections[i];
    if (!sec) continue;
    const val = sec[type]?.[variant];
    if (val !== undefined && val !== '') return val;
    if (!sec.linkToPrevious) break;
  }
  return '';
}

/**
 * Computes flat list of rendered A4 pages across all sections with resolved
 * page numbers, headers, footers, orientation, margins, and columns.
 */
export function buildRenderedPages(sections = []) {
  const pages = [];
  let runningPageNumber = 1;

  sections.forEach((section, sectionIndex) => {
    if (section.restartPageNumber) {
      runningPageNumber = section.startPageNumber || 1;
    }
    const rawPages = splitSectionIntoPages(section.content);

    rawPages.forEach((pageHtml, pageIndexInSection) => {
      const isFirstPageOfSection = pageIndexInSection === 0;
      const isEvenPage = runningPageNumber % 2 === 0;

      let headerText = resolveSectionHeaderFooter(sections, sectionIndex, 'header', 'default');
      let footerText = resolveSectionHeaderFooter(sections, sectionIndex, 'footer', 'default');

      if (section.differentFirstPage && isFirstPageOfSection) {
        headerText = resolveSectionHeaderFooter(sections, sectionIndex, 'header', 'firstPage');
        footerText = resolveSectionHeaderFooter(sections, sectionIndex, 'footer', 'firstPage');
      } else if (section.differentOddEven && isEvenPage) {
        const evenH = resolveSectionHeaderFooter(sections, sectionIndex, 'header', 'evenPage');
        const evenF = resolveSectionHeaderFooter(sections, sectionIndex, 'footer', 'evenPage');
        if (evenH) headerText = evenH;
        if (evenF) footerText = evenF;
      }

      const formattedNumber =
        section.differentFirstPage && isFirstPageOfSection && section.pageNumberFormat === 'none'
          ? ''
          : formatPageNumber(runningPageNumber, section.pageNumberFormat);

      pages.push({
        key: `${section.id}-p${pageIndexInSection}`,
        sectionIndex,
        section,
        pageIndexInSection,
        globalPageIndex: pages.length,
        pageNumber: runningPageNumber,
        formattedNumber,
        headerText,
        footerText,
        html: pageHtml,
      });

      runningPageNumber += 1;
    });
  });

  return pages;
}
