import { PDFParse } from 'pdf-parse';
import { PageData } from './chapters';

export interface ParsedPDF {
  pages: PageData[];
  totalPages: number;
  title?: string;
}

export async function parsePDF(buffer: Buffer): Promise<ParsedPDF> {
  const parser = new PDFParse({ data: buffer });

  try {
    // getText returns { text, pages: [{ num, text }], total }
    const result = await parser.getText();

    const pages: PageData[] = result.pages.map((p) => ({
      text: p.text.trim(),
      pageNumber: p.num,
    }));

    // Fall back: if per-page data is empty, split full text by form-feed
    if (pages.length === 0 && result.text) {
      result.text.split(/\f/).forEach((text, i) => {
        pages.push({ text: text.trim(), pageNumber: i + 1 });
      });
    }

    const firstPage = pages.find((p) => p.text.length > 0);
    const title = firstPage
      ? firstPage.text.split('\n')[0].trim().substring(0, 100)
      : 'Untitled Book';

    return {
      pages,
      totalPages: result.total || pages.length,
      title,
    };
  } finally {
    await parser.destroy();
  }
}
