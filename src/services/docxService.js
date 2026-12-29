import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  Header,
  Footer,
  PageNumber,
  NumberFormat,
  PageOrientation,
  SectionType,
  Table,
  TableRow,
  TableCell,
  WidthType,
  ImageRun,
  PageBreak,
  convertMillimetersToTwip,
} from 'docx';
import mammoth from 'mammoth';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { createDefaultSection } from './documentService';

function mapAlignment(align) {
  if (align === 'center') return AlignmentType.CENTER;
  if (align === 'right') return AlignmentType.RIGHT;
  if (align === 'justify') return AlignmentType.JUSTIFIED;
  return AlignmentType.LEFT;
}

function mapNumberFormat(format) {
  if (format === 'roman-lower') return NumberFormat.LOWER_ROMAN;
  if (format === 'roman-upper') return NumberFormat.UPPER_ROMAN;
  return NumberFormat.DECIMAL;
}

function dataUrlToUint8Array(dataUrl) {
  try {
    const base64 = dataUrl.split(',')[1];
    if (!base64) return null;
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

function parseHtmlToDocxChildren(html) {
  const doc = new DOMParser().parseFromString(html || '<p></p>', 'text/html');
  const children = [];

  const extractRuns = (node, inherited = {}) => {
    const runs = [];
    node.childNodes.forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        if (child.textContent) {
          runs.push(
            new TextRun({
              text: child.textContent,
              bold: inherited.bold,
              italics: inherited.italics,
              underline: inherited.underline ? {} : undefined,
              strike: inherited.strike,
            })
          );
        }
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        const tag = child.tagName.toLowerCase();
        const nextStyle = {
          bold: inherited.bold || tag === 'strong' || tag === 'b',
          italics: inherited.italics || tag === 'em' || tag === 'i',
          underline: inherited.underline || tag === 'u',
          strike: inherited.strike || tag === 's' || tag === 'del',
        };
        if (tag === 'br') {
          runs.push(new TextRun({ break: 1 }));
        } else if (tag === 'img') {
          const src = child.getAttribute('src') || '';
          const bytes = src.startsWith('data:') ? dataUrlToUint8Array(src) : null;
          if (bytes) {
            runs.push(
              new ImageRun({
                data: bytes,
                transformation: { width: 320, height: 220 },
              })
            );
          }
        } else {
          runs.push(...extractRuns(child, nextStyle));
        }
      }
    });
    return runs;
  };

  doc.body.childNodes.forEach((el) => {
    if (el.nodeType !== Node.ELEMENT_NODE) return;
    const tag = el.tagName.toLowerCase();

    if (el.getAttribute('data-page-break') === 'true') {
      children.push(new Paragraph({ children: [new PageBreak()] }));
      return;
    }

    if (tag === 'table') {
      const rows = Array.from(el.querySelectorAll('tr')).map((tr) => {
        const cells = Array.from(tr.querySelectorAll('th, td')).map(
          (td) =>
            new TableCell({
              children: [new Paragraph({ children: extractRuns(td) })],
            })
        );
        return new TableRow({ children: cells });
      });
      if (rows.length > 0) {
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows,
          })
        );
      }
      return;
    }

    if (tag === 'ul' || tag === 'ol') {
      Array.from(el.querySelectorAll('li')).forEach((li) => {
        children.push(
          new Paragraph({
            bullet: tag === 'ul' ? { level: 0 } : undefined,
            children: extractRuns(li),
          })
        );
      });
      return;
    }

    const align = mapAlignment(el.style?.textAlign);
    const headingMap = {
      h1: HeadingLevel.HEADING_1,
      h2: HeadingLevel.HEADING_2,
      h3: HeadingLevel.HEADING_3,
    };

    children.push(
      new Paragraph({
        heading: headingMap[tag],
        alignment: align,
        children: extractRuns(el),
      })
    );
  });

  if (children.length === 0) {
    children.push(new Paragraph({ text: '' }));
  }
  return children;
}

export async function exportDocumentToDocx(docData) {
  const sections = (docData?.sections || []).map((sec, idx) => {
    const isLandscape = sec.orientation === 'landscape';
    const margins = sec.margins || { top: 25.4, right: 25.4, bottom: 25.4, left: 25.4 };

    const buildHeader = (text) =>
      new Header({
        children: [
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [new TextRun({ text: text || '', size: 18, color: '666666' })],
          }),
        ],
      });

    const buildFooter = (text, includePageNum) => {
      const runs = [];
      if (text) runs.push(new TextRun({ text: `${text}   `, size: 18, color: '666666' }));
      if (includePageNum && sec.pageNumberFormat !== 'none') {
        runs.push(new TextRun({ children: [PageNumber.CURRENT], size: 18, color: '666666' }));
      }
      return new Footer({
        children: [
          new Paragraph({
            alignment: sec.pageNumberPosition === 'footer-right' ? AlignmentType.RIGHT : AlignmentType.CENTER,
            children: runs,
          }),
        ],
      });
    };

    return {
      properties: {
        type: idx === 0 ? undefined : SectionType.NEXT_PAGE,
        page: {
          size: {
            orientation: isLandscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
          },
          margin: {
            top: convertMillimetersToTwip(margins.top),
            right: convertMillimetersToTwip(margins.right),
            bottom: convertMillimetersToTwip(margins.bottom),
            left: convertMillimetersToTwip(margins.left),
          },
          pageNumbers:
            sec.pageNumberFormat !== 'none'
              ? {
                  start: sec.restartPageNumber ? sec.startPageNumber || 1 : undefined,
                  formatType: mapNumberFormat(sec.pageNumberFormat),
                }
              : undefined,
        },
        column: sec.columns > 1 ? { count: sec.columns, space: 720 } : undefined,
        titlePage: Boolean(sec.differentFirstPage),
      },
      headers: {
        default: buildHeader(sec.header?.default),
        first: sec.differentFirstPage ? buildHeader(sec.header?.firstPage) : undefined,
        even: sec.differentOddEven ? buildHeader(sec.header?.evenPage) : undefined,
      },
      footers: {
        default: buildFooter(sec.footer?.default, true),
        first: sec.differentFirstPage ? buildFooter(sec.footer?.firstPage, sec.pageNumberFormat !== 'none') : undefined,
        even: sec.differentOddEven ? buildFooter(sec.footer?.evenPage, true) : undefined,
      },
      children: parseHtmlToDocxChildren(sec.content),
    };
  });

  const docx = new Document({
    evenAndOddHeaderAndFooter: (docData?.sections || []).some((s) => s.differentOddEven),
    sections,
  });

  const blob = await Packer.toBlob(docx);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(docData?.title || 'document').replace(/[^\w\s-]/g, '') || 'document'}.docx`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importDocxFile(file) {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.convertToHtml({ arrayBuffer });
  const title = file.name.replace(/\.docx?$/i, '') || 'Imported Document';
  return {
    title,
    sections: [
      createDefaultSection({
        name: 'Section 1',
        content: result.value || '<p></p>',
      }),
    ],
  };
}

export async function exportPagesToPdf(pageElements, title = 'document') {
  if (!pageElements || pageElements.length === 0) return;
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  for (let i = 0; i < pageElements.length; i++) {
    const el = pageElements[i];
    const isLandscape = el.dataset.orientation === 'landscape';
    if (i > 0) {
      pdf.addPage('a4', isLandscape ? 'landscape' : 'portrait');
    } else if (isLandscape) {
      pdf.deletePage(1);
      pdf.addPage('a4', 'landscape');
    }

    const canvas = await html2canvas(el, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
    const imgData = canvas.toDataURL('image/jpeg', 0.95);
    const pageWidth = isLandscape ? 297 : 210;
    const pageHeight = isLandscape ? 210 : 297;
    pdf.addImage(imgData, 'JPEG', 0, 0, pageWidth, pageHeight);
  }

  pdf.save(`${(title || 'document').replace(/[^\w\s-]/g, '') || 'document'}.pdf`);
}
