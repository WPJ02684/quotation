import fs from "fs";
import path from "path";
import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  VerticalAlign,
  WidthType,
  type IBorderOptions,
} from "docx";
import {
  BLUE,
  DOC_TITLE,
  LEGAL_PARAGRAPHS,
  MULTIPLIER_ITEM,
  NOTE_1,
  NOTE_2,
  NOTE_4,
  NOTE_5,
  OTHER_ITEMS,
  RATE_LINES,
  SLOGAN,
  STATUTORY_ITEMS,
  note3Parts,
  note6Parts,
  note7Text,
  serviceMark,
  type NotePart,
  type QuotationInput,
} from "@/lib/template";

const FONT = { ascii: "Microsoft JhengHei", hAnsi: "Microsoft JhengHei", eastAsia: "微軟正黑體" };
const NONE: IBorderOptions = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const LINE: IBorderOptions = { style: BorderStyle.SINGLE, size: 8, color: "222222" };
const BOX = { top: LINE, bottom: LINE, left: LINE, right: LINE };
const NO_BOX = { top: NONE, bottom: NONE, left: NONE, right: NONE, insideHorizontal: NONE, insideVertical: NONE };

function run(text: string, options: { size?: number; bold?: boolean; color?: string; underline?: boolean } = {}) {
  return new TextRun({
    text,
    font: FONT,
    size: options.size ?? 21,
    bold: options.bold,
    color: options.color,
    underline: options.underline ? { type: UnderlineType.SINGLE, color: "111111" } : undefined,
  });
}

function paragraph(children: TextRun[], options: { align?: (typeof AlignmentType)[keyof typeof AlignmentType]; after?: number } = {}) {
  return new Paragraph({
    children,
    alignment: options.align,
    spacing: { before: 0, after: options.after ?? 0, line: 276 },
  });
}

function cell(
  children: Paragraph[],
  options: { span?: number; rowSpan?: number; width?: number; align?: (typeof VerticalAlign)["CENTER"] | (typeof VerticalAlign)["TOP"] } = {},
) {
  return new TableCell({
    children,
    columnSpan: options.span,
    rowSpan: options.rowSpan,
    width: options.width ? { size: options.width, type: WidthType.DXA } : undefined,
    verticalAlign: options.align ?? VerticalAlign.CENTER,
    borders: BOX,
    margins: { top: 40, bottom: 40, left: 80, right: 80 },
  });
}

function labelCell(text: string, options: { rowSpan?: number; width?: number } = {}) {
  return cell([paragraph([run(text, { bold: true })], { align: AlignmentType.CENTER })], options);
}

function itemCell(text: string) {
  return cell([paragraph([run(text)], { align: AlignmentType.CENTER })]);
}

export async function renderQuotationDocx(quotation: QuotationInput) {
  const logo = fs.readFileSync(path.join(process.cwd(), "public", "logo.png"));
  const header = new Table({
    width: { size: 10466, type: WidthType.DXA },
    borders: NO_BOX,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 1500, type: WidthType.DXA },
            borders: NO_BOX,
            verticalAlign: VerticalAlign.CENTER,
            children: [
              new Paragraph({
                children: [
                  new ImageRun({
                    type: "png",
                    data: logo,
                    transformation: { width: 68, height: 68 },
                    altText: { title: "建言人力派遣", description: "建言人力派遣", name: "logo" },
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 8966, type: WidthType.DXA },
            borders: NO_BOX,
            verticalAlign: VerticalAlign.CENTER,
            children: [
              paragraph([run(SLOGAN, { bold: true, color: BLUE, size: 21 })], { align: AlignmentType.CENTER, after: 60 }),
              paragraph(
                [
                  run(quotation.clientName, { bold: true, size: 32, underline: true }),
                  run(` ${DOC_TITLE}`, { bold: true, size: 32, underline: true }),
                ],
                { align: AlignmentType.CENTER },
              ),
            ],
          }),
        ],
      }),
    ],
  });

  const rows: TableRow[] = [
    new TableRow({
      children: [
        labelCell("服務類型", { width: 1880 }),
        cell([paragraph([run(serviceMark(quotation.serviceTypes))])], { span: 2 }),
      ],
    }),
  ];

  STATUTORY_ITEMS.forEach((item, index) => {
    const children = [];
    if (index === 0) children.push(labelCell("法定項目", { rowSpan: STATUTORY_ITEMS.length }));
    children.push(itemCell(item));
    if (index === 0) {
      children.push(
        cell(
          LEGAL_PARAGRAPHS.map((text, paragraphIndex) =>
            paragraph([run(text, { size: 20 })], { after: paragraphIndex === 0 ? 120 : 0 }),
          ),
          { rowSpan: STATUTORY_ITEMS.length + OTHER_ITEMS.length + 1 },
        ),
      );
    }
    rows.push(new TableRow({ children }));
  });

  OTHER_ITEMS.forEach((item, index) => {
    rows.push(
      new TableRow({
        children: [...(index === 0 ? [labelCell("其它費用", { rowSpan: OTHER_ITEMS.length })] : []), itemCell(item)],
      }),
    );
  });

  rows.push(
    new TableRow({
      children: [labelCell("總倍率"), itemCell(MULTIPLIER_ITEM)],
    }),
  );

  const items = quotation.items.length
    ? quotation.items
    : [{ jobTitle: "", rateRegular: 0, rateOt134: 0, rateOt167: 0, rateOt2: 0, rateOt267: 0 }];
  items.forEach((item, index) => {
    rows.push(
      new TableRow({
        children: [
          ...(index === 0 ? [labelCell("金　額", { rowSpan: items.length })] : []),
          cell([paragraph([run(item.jobTitle || "職稱", { size: 24 })], { align: AlignmentType.CENTER })]),
          cell(
            RATE_LINES.map((line) =>
              paragraph([run("請款"), run(item[line.key] ? String(item[line.key]) : "　"), run(line.suffix)]),
            ),
          ),
        ],
      }),
    );
  });

  const table = new Table({
    width: { size: 10466, type: WidthType.DXA },
    columnWidths: [1880, 3140, 5446],
    rows,
  });

  const noteHead = new Table({
    width: { size: 10466, type: WidthType.DXA },
    borders: NO_BOX,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            borders: NO_BOX,
            width: { size: 5600, type: WidthType.DXA },
            children: [paragraph([run("內容說明：", { bold: true })])],
          }),
          new TableCell({
            borders: NO_BOX,
            width: { size: 4866, type: WidthType.DXA },
            children: [
              paragraph(
                [run("報價時間：", { bold: true }), run(quotation.quoteDate, { bold: true, underline: true })],
                { align: AlignmentType.RIGHT },
              ),
            ],
          }),
        ],
      }),
    ],
  });

  function noteRuns(prefix: string, parts: NotePart[]) {
    return [run(prefix), ...parts.map((part) => run(part.text))];
  }
  const notes = [
    paragraph([run(`1. ${NOTE_1}`)]),
    paragraph([run(`2. ${NOTE_2}`)]),
    paragraph(noteRuns("3. ", note3Parts(quotation))),
    paragraph([run(`4. ${NOTE_4}`)]),
    paragraph([run(`5. ${NOTE_5}`)]),
    paragraph(noteRuns("6. ", note6Parts(quotation))),
    paragraph([run(`7. ${note7Text(quotation)}`)]),
  ];
  notes.push(
    paragraph([run(`業務${quotation.salesName} 公司電話：${quotation.salesPhone} 手機：${quotation.salesMobile}`, { bold: true, size: 28 })], {
      after: 0,
    }),
  );

  const document = new Document({
    styles: {
      default: {
        document: {
          run: { font: "微軟正黑體", size: 21 },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 620, bottom: 560, left: 720, right: 720 },
          },
        },
        children: [header, new Paragraph({ spacing: { before: 80, after: 80 } }), table, noteHead, ...notes],
      },
    ],
  });

  return Packer.toBuffer(document);
}
