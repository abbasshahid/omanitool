/**
 * Per-tool page copy: search title, meta description, how-to steps and FAQ.
 *
 * Kept apart from the registry because the registry drives navigation and
 * search on every page, while this is only read by each tool's own page.
 *
 * Rules for writing an entry (content.test.ts enforces the mechanical ones):
 * - Every claim must be true of the code as it ships. If a tool is limited —
 *   one page, one language, JPG only — say so here rather than hiding it.
 * - Steps describe the real UI, in order.
 * - FAQ answers are what a user would actually ask before, during or after
 *   using this specific tool; no generic filler repeated across pages.
 * - `title` leads with the phrase people search for; ~60 characters or fewer.
 * - `description` is 70–160 characters.
 */

export interface ToolFaq {
  question: string;
  answer: string;
}

export interface ToolContent {
  title: string;
  description: string;
  steps: string[];
  faq: ToolFaq[];
}

const NOT_UPLOADED =
  'No. The file is opened and processed by your own browser and is never sent to a server. The byte counter at the top of the page shows how much data this page has sent: it stays at zero.';

export const TOOL_CONTENT: Record<string, ToolContent> = {
  // ------------------------------------------------------------- PDF · Organize
  'pdf-merger': {
    title: 'Merge PDF — combine PDF files in your browser | OmniTool',
    description:
      'Combine several PDFs into one file and drag them into the order you want. Runs in your browser, so nothing is uploaded. Free, no sign-up.',
    steps: [
      'Add two or more PDF files with the upload box.',
      'Drag the files into the order they should appear in the merged document.',
      'Select Merge PDFs, then download the combined file.',
    ],
    faq: [
      {
        question: 'How many PDFs can I merge at once?',
        answer:
          'There is no fixed limit. Each file is held in your browser’s memory while merging, so dozens of ordinary documents are fine; several hundred megabytes in total may be slow on a phone.',
      },
      {
        question: 'Does merging change the quality of the pages?',
        answer:
          'No. Pages are copied into the new file as they are, without re-rendering or re-compressing, so text stays selectable and images keep their resolution.',
      },
      {
        question: 'Can I merge password-protected PDFs?',
        answer:
          'Remove the password first with Unlock PDF. Encrypted files cannot be read until they are decrypted.',
      },
      { question: 'Are my PDFs uploaded?', answer: NOT_UPLOADED },
    ],
  },
  'split-pdf': {
    title: 'Split PDF — separate pages into multiple files | OmniTool',
    description:
      'Split a PDF every N pages or by custom ranges like 1-3, 4-6, and download each part or a ZIP. Runs in your browser; nothing is uploaded.',
    steps: [
      'Add the PDF you want to split.',
      'Choose “Every N pages” and set the number, or choose “Custom ranges” and type ranges such as 1-3, 4-6, 7.',
      'Select Split PDF, then download each part or all of them as a ZIP.',
    ],
    faq: [
      {
        question: 'How do I split a PDF into single pages?',
        answer: 'Choose “Every N pages” and set it to 1. You get one PDF per page, bundled as a ZIP.',
      },
      {
        question: 'What is the difference between Split PDF and Extract Pages?',
        answer:
          'Split PDF produces several files that together cover the pages you list. Extract Pages produces one new file containing only the pages you pick.',
      },
      {
        question: 'Can ranges overlap or skip pages?',
        answer:
          'Yes. Each comma-separated range becomes its own file, so “1-2, 2-3” repeats page 2 and “1, 5” leaves pages 2–4 out.',
      },
      { question: 'Is the PDF uploaded?', answer: NOT_UPLOADED },
    ],
  },
  'remove-pages': {
    title: 'Delete pages from PDF — remove pages online free | OmniTool',
    description:
      'Remove unwanted pages from a PDF by typing their numbers, such as 2, 5-7. Everything else stays untouched. Runs in your browser.',
    steps: [
      'Add a PDF.',
      'Type the pages to delete, using commas and ranges, for example 2, 5-7.',
      'Select Remove Pages Now, then download the shorter file.',
    ],
    faq: [
      {
        question: 'Can I undo a removal?',
        answer:
          'Your original file is never modified — the tool creates a new copy without the pages. Keep the original if you might need those pages again.',
      },
      {
        question: 'Why can’t I remove every page?',
        answer: 'A PDF must have at least one page, so the tool stops you from deleting all of them.',
      },
      {
        question: 'Does removing pages delete their content from the file?',
        answer:
          'Yes. The removed pages are not copied into the new document, so their text and images are not in it.',
      },
    ],
  },
  'extract-pages': {
    title: 'Extract pages from PDF — save selected pages | OmniTool',
    description:
      'Pull chosen pages out of a PDF into a new file, using ranges such as 1-3, 7, 10-12. Free, private, and nothing is uploaded.',
    steps: [
      'Add a PDF.',
      'Type the pages to keep, for example 1-3, 7, 10-12.',
      'Select Extract Pages Now, then download the new PDF.',
    ],
    faq: [
      {
        question: 'In what order are the extracted pages saved?',
        answer: 'In their original document order, whatever order you type them in.',
      },
      {
        question: 'How is this different from Split PDF?',
        answer:
          'Extract Pages gives you one file with the pages you pick. Split PDF breaks a document into several files.',
      },
      { question: 'Is my file uploaded?', answer: NOT_UPLOADED },
    ],
  },
  'organize-pdf': {
    title: 'Organize PDF — reorder and delete PDF pages | OmniTool',
    description:
      'See every page of a PDF as a thumbnail, drag pages into a new order, delete the ones you do not need, and save. Runs in your browser.',
    steps: [
      'Add a PDF; each page appears as a thumbnail.',
      'Drag thumbnails to reorder them, and select the bin icon on a page to delete it.',
      'Select Save PDF Now, then download the reorganised PDF.',
    ],
    faq: [
      {
        question: 'Can I reorder pages on a phone?',
        answer: 'Yes. Touch and hold a thumbnail, then drag it to its new position.',
      },
      {
        question: 'Do thumbnails take long for big files?',
        answer:
          'Each page is rendered in your browser, so a document with hundreds of pages takes a little while to appear. Nothing is uploaded while it does.',
      },
      {
        question: 'How do I rotate a page?',
        answer: 'Use Rotate PDF, which turns individual pages in 90° steps. Organize PDF reorders and deletes pages.',
      },
    ],
  },
  'rotate-pdf': {
    title: 'Rotate PDF — turn pages and save permanently | OmniTool',
    description:
      'Rotate the pages you choose by 90° steps from a preview and save the corrected PDF. Free, no sign-up, and the file stays on your device.',
    steps: [
      'Add a PDF; page previews appear.',
      'Hover over or tap a page and select its rotate icon; each click turns it 90° clockwise.',
      'Select Save PDF Now, then download the rotated PDF.',
    ],
    faq: [
      {
        question: 'Is the rotation permanent?',
        answer:
          'Yes. The new orientation is saved in the file, so it opens the right way up in every PDF reader.',
      },
      {
        question: 'Does rotating reduce quality?',
        answer: 'No. Only the page’s rotation setting changes; text and images are untouched.',
      },
      { question: 'Is my PDF uploaded?', answer: NOT_UPLOADED },
    ],
  },

  // ------------------------------------------------------------- PDF · Optimize
  'compress-pdf': {
    title: 'Compress PDF — reduce PDF file size in your browser | OmniTool',
    description:
      'Shrink a PDF losslessly, or use strong mode to compress scans and image-heavy files much further. See the real before-and-after size.',
    steps: [
      'Add one or more PDFs.',
      'Choose Lossless to keep the file exactly as it looks, or Strong for the smallest file, and pick a size level.',
      'Select Compress PDF, check the before-and-after size shown for each file, then download.',
    ],
    faq: [
      {
        question: 'How much smaller will my PDF get?',
        answer:
          'It depends on how the file was made. PDFs from older or less efficient software often shrink noticeably. Files that are already well optimised, or that are mostly scanned images, may not shrink at all — the tool then tells you so and gives you the original back rather than a larger file.',
      },
      {
        question: 'Does compression reduce quality?',
        answer:
          'Lossless mode does not: objects are packed into compressed streams and unused data is dropped, but images are not re-encoded and text is not altered. Strong mode does: every page is re-drawn as a JPEG image at 150, 110 or 72 DPI, so fine detail softens.',
      },
      {
        question: 'What does strong mode change besides the size?',
        answer:
          'Because pages become images, text can no longer be selected, searched or copied, and links, form fields, bookmarks and document properties are dropped. Use it for scans and files you only need to read or print, and keep the original if you need to edit it. If the result would not be smaller, you get the original back.',
      },
      {
        question: 'Which mode should I use for a scanned PDF?',
        answer:
          'Strong. A scan is essentially a set of photos, which lossless repacking barely touches. Re-encoding the pages at a lower resolution is what makes scans much smaller.',
      },
      { question: 'Is the file uploaded?', answer: NOT_UPLOADED },
    ],
  },
  'repair-pdf': {
    title: 'Repair PDF — recover pages from a damaged file | OmniTool',
    description:
      'Rebuild a corrupt or damaged PDF and recover every page that can still be read, with a report of any that could not. Free and private.',
    steps: [
      'Add the PDF that will not open properly.',
      'Select Repair PDF.',
      'Read the report of how many pages were recovered, then download the rebuilt file.',
    ],
    faq: [
      {
        question: 'What kinds of damage can it fix?',
        answer:
          'Files with a broken cross-reference table, a truncated ending or some unreadable objects. The file is re-read leniently and every page that still parses is copied into a fresh, well-formed PDF.',
      },
      {
        question: 'What can’t it fix?',
        answer:
          'If the page structure itself is gone — for example a file that is mostly zeros, or only the first few kilobytes of a download — there is nothing left to recover, and the tool says so.',
      },
      {
        question: 'Will form fields and bookmarks survive?',
        answer:
          'Page content is recovered; document-level extras such as bookmarks and the outline may not be, because they are often what was damaged.',
      },
    ],
  },
  'ocr-pdf': {
    title: 'OCR PDF — extract text from scanned PDFs & images | OmniTool',
    description:
      'Recognise text in a scanned PDF or photo with Tesseract OCR and download it as plain text. English, up to 30 pages, in your browser.',
    steps: [
      'Add a scanned PDF or an image (JPG or PNG).',
      'Select Extract Text Now and wait while each page is read.',
      'Copy the recognised text or download it as a .txt file.',
    ],
    faq: [
      {
        question: 'Which languages are supported?',
        answer: 'English. Other languages are recognised poorly or not at all with the English model.',
      },
      {
        question: 'Is there a page limit?',
        answer:
          'Up to 30 pages per run, because recognition takes a few seconds per page and holds every page image in memory. Split longer documents first.',
      },
      {
        question: 'Do I get a searchable PDF back?',
        answer:
          'No — you get the recognised text as a .txt file. To edit the text in Word, paste it into a document; PDF to Word only works on PDFs that already have a text layer.',
      },
      {
        question: 'Is my document uploaded?',
        answer:
          'No. Recognition runs in your browser. The first time, your browser downloads the OCR engine and English language data from the jsDelivr CDN; your document itself is never sent.',
      },
    ],
  },
  'compare-pdf': {
    title: 'Compare PDF — find differences between two PDFs | OmniTool',
    description:
      'Upload an original and a revised PDF to see every word that was added or removed, highlighted in place. Runs in your browser.',
    steps: [
      'Choose the original PDF and the revised PDF.',
      'Select Compare PDFs.',
      'Read the summary of words added and removed, with each change highlighted in the text.',
    ],
    faq: [
      {
        question: 'What exactly is compared?',
        answer:
          'The text of the two documents, word by word. Changes to layout, fonts, colours or images are not detected.',
      },
      {
        question: 'Can it compare scanned PDFs?',
        answer:
          'Not directly: a scan has no text layer. Run both files through OCR PDF first, then compare the results with a text diff.',
      },
      { question: 'Are the PDFs uploaded?', answer: NOT_UPLOADED },
    ],
  },

  // --------------------------------------------------------- PDF · Convert to PDF
  'jpg-to-pdf': {
    title: 'JPG to PDF — convert images to PDF free | OmniTool',
    description:
      'Combine JPG, PNG or WebP images into one PDF, one image per page. Runs in your browser, so your photos are never uploaded.',
    steps: [
      'Add one or more JPG, PNG or WebP images.',
      'Check the order: images become pages in the order they are listed.',
      'Select Convert to PDF, then download the file.',
    ],
    faq: [
      {
        question: 'Can I put several images into one PDF?',
        answer: 'Yes. Every image you add becomes one page of the same PDF.',
      },
      {
        question: 'Will my photos lose quality?',
        answer:
          'No. JPG and PNG images are embedded as they are, without re-compression; WebP images are converted to lossless PNG, because PDF cannot hold WebP. Each image is scaled to fit an A4 page.',
      },
      { question: 'Are my images uploaded?', answer: NOT_UPLOADED },
    ],
  },
  'word-to-pdf': {
    title: 'Word to PDF — convert .docx in your browser, free | OmniTool',
    description:
      'Convert Word documents to PDF without uploading them. Headings, lists and tables are kept, and the text stays selectable. Free, no sign-up.',
    steps: [
      'Drop one or more .docx files onto the box above.',
      'Choose the page size, orientation and margin you want.',
      'Select Convert to PDF, then save the result.',
    ],
    faq: [
      {
        question: 'Are my documents uploaded anywhere?',
        answer:
          'No. The conversion runs entirely in your browser, so the file never leaves your machine. The byte counter at the top of the page measures exactly this.',
      },
      {
        question: 'Can it convert old .doc files?',
        answer:
          'Only .docx. The older .doc format is binary with no practical browser-side reader. Open it in Word or LibreOffice and save it as .docx first.',
      },
      {
        question: 'Will the PDF look exactly like the Word document?',
        answer:
          'Not exactly. Text, headings, lists, bold and italic, and tables are reproduced, and the text stays selectable and searchable. Images, precise positioning and unusual fonts are not carried over.',
      },
      {
        question: 'Is there a file size limit?',
        answer:
          'No account limits. The practical ceiling is your browser memory — files up to about 200 MB are accepted, and you can convert several at once.',
      },
    ],
  },
  'excel-to-pdf': {
    title: 'Excel to PDF — convert .xlsx and .csv in your browser | OmniTool',
    description:
      'Turn spreadsheets into clean PDF tables without uploading them. One section per worksheet, headers repeated on every page. Free and private.',
    steps: [
      'Drop .xlsx or .csv files onto the box above.',
      'Pick a page size and say whether the first row is a header.',
      'Select Convert to PDF, then save the result.',
    ],
    faq: [
      {
        question: 'Does it keep my formulas and formatting?',
        answer:
          'Formulas are rendered as their calculated values, which is what a printed table should show. Cell colours and fonts are replaced by one consistent table style.',
      },
      {
        question: 'What happens to multiple worksheets?',
        answer:
          'Each worksheet becomes its own section, titled with the sheet name. By default every sheet starts on a new page, which you can turn off.',
      },
      {
        question: 'My table is too wide for the page.',
        answer:
          'Switch the orientation to landscape. Long cell values wrap rather than being cut off, so wide tables stay readable either way.',
      },
      {
        question: 'Is the spreadsheet uploaded to a server?',
        answer:
          'No. The file is read and rendered by your own browser. Nothing is transmitted, which the byte counter on this page shows live.',
      },
    ],
  },
  'html-to-pdf': {
    title: 'HTML to PDF — convert .html files to PDF | OmniTool',
    description:
      'Convert .html files into PDFs with selectable text. Headings, lists and tables are kept. Runs in your browser, so local files stay local.',
    steps: [
      'Drop one or more .html files onto the box above.',
      'Choose the page size, orientation and margin.',
      'Select Convert to PDF, then download.',
    ],
    faq: [
      {
        question: 'Can I convert a web page by its URL?',
        answer:
          'No. Save the page as an .html file first (Ctrl+S or ⌘S in most browsers), then convert the file. For an exact visual copy of a live page, your browser’s Print → Save as PDF is the better choice.',
      },
      {
        question: 'Are CSS styles and images kept?',
        answer:
          'No. The document structure — headings, paragraphs, lists, bold and italic, links and tables — is laid out as clean, selectable text. Stylesheets, images and scripts are ignored.',
      },
      { question: 'Is my HTML file uploaded?', answer: NOT_UPLOADED },
    ],
  },
  'scan-to-pdf': {
    title: 'Scan to PDF — use your camera as a document scanner | OmniTool',
    description:
      'Photograph pages with your phone or webcam and turn them into one PDF, without installing a scanner app. Photos stay on your device.',
    steps: [
      'Allow the page to use your camera when the browser asks.',
      'Capture each page in turn; remove any shot you do not want.',
      'Select Create PDF from Scans, then download the scanned document.',
    ],
    faq: [
      {
        question: 'Why does it need camera permission?',
        answer:
          'To show the live camera view so you can capture pages. The images are kept in the page’s memory and are never uploaded.',
      },
      {
        question: 'Can I search the text in the scanned PDF?',
        answer: 'Not yet — each page is a photo. Run the PDF through OCR PDF to extract its text.',
      },
      {
        question: 'Which camera is used on a phone?',
        answer: 'Whichever your browser offers by default; most phones let you switch in the permission prompt.',
      },
    ],
  },

  // ------------------------------------------------------- PDF · Convert from PDF
  'pdf-to-jpg': {
    title: 'PDF to JPG or PNG — convert PDF pages to images | OmniTool',
    description:
      'Turn each page of a PDF into a JPG or PNG at up to 300 DPI and download them one by one or as a ZIP. The PDF never leaves your device.',
    steps: [
      'Add a PDF.',
      'Choose JPG or PNG and a resolution: 96, 150 or 300 DPI.',
      'Select Convert, then download single pages or all of them together as a ZIP.',
    ],
    faq: [
      {
        question: 'What resolution are the images?',
        answer:
          'You choose: 96, 150 or 300 DPI. An A4 page at 150 DPI is about 1240 × 1754 pixels; at 300 DPI it is about 2480 × 3508. JPGs are saved at 92% quality.',
      },
      {
        question: 'Should I pick JPG or PNG?',
        answer:
          'PNG is lossless, so text, line drawings and diagrams stay perfectly sharp, but files are larger. JPG is much smaller and is the better choice for scans and photos.',
      },
      {
        question: 'Is there a page limit?',
        answer:
          'No fixed limit. Every page is converted; very long documents take longer and use more memory, especially on phones.',
      },
      { question: 'Is my PDF uploaded?', answer: NOT_UPLOADED },
    ],
  },
  'pdf-to-word': {
    title: 'PDF to Word — get an editable .docx, free | OmniTool',
    description:
      'Extract the text from a PDF into a real, editable Word document. Runs in your browser, so the PDF is never uploaded. Free, no sign-up.',
    steps: [
      'Drop a PDF onto the box above.',
      'Choose a font, and whether to detect headings and keep page breaks.',
      'Select Convert to Word, then save the .docx.',
    ],
    faq: [
      {
        question: 'How faithful is the conversion?',
        answer:
          'You get the text in reading order, with headings detected by font size and paragraphs preserved — an editable document rather than a pixel-perfect copy. Multi-column layouts, images and exact positioning are not reproduced.',
      },
      {
        question: 'It says no text was found.',
        answer:
          'The PDF is almost certainly a scan: a picture of a page with no text layer. Run it through the OCR PDF tool to get its text.',
      },
      {
        question: 'Is the file uploaded?',
        answer:
          'No. Both the text extraction and the Word file are produced in your browser, and nothing is sent to a server.',
      },
      {
        question: 'How are headings detected?',
        answer:
          'The most common text size in the document is treated as body text, and lines noticeably larger than that become Heading 1 or Heading 2. Switch it off if it guesses wrong for your document.',
      },
    ],
  },
  'pdf-to-excel': {
    title: 'PDF to Excel — pull tables into a spreadsheet, free | OmniTool',
    description:
      'Detect rows and columns in a PDF and export them to .xlsx or CSV. Runs in your browser, so the PDF is never uploaded. Free, no sign-up.',
    steps: [
      'Drop a PDF onto the box above.',
      'Choose Excel or CSV, and whether each page becomes its own worksheet.',
      'Adjust column sensitivity if the columns come out wrong, then export.',
    ],
    faq: [
      {
        question: 'Why are my columns split incorrectly?',
        answer:
          'A PDF does not store tables as tables — it stores text at coordinates, and the columns are inferred from where that text sits. Raise the column sensitivity to merge columns that were wrongly split, or lower it to separate columns that were wrongly merged.',
      },
      {
        question: 'Which PDFs convert best?',
        answer:
          'Tables with consistent column alignment and one line per row. Merged cells, text that wraps inside a cell, and nested tables are where the inference struggles.',
      },
      {
        question: 'It found no text at all.',
        answer: 'The PDF is a scan with no text layer. Run OCR PDF on it first to get its text.',
      },
      {
        question: 'Is my PDF uploaded?',
        answer:
          'No. The text extraction and the spreadsheet are both produced in your browser, and nothing is transmitted.',
      },
    ],
  },

  // -------------------------------------------------------------------- PDF · Edit
  'crop-pdf': {
    title: 'Crop PDF — trim margins off every page | OmniTool',
    description:
      'Trim white space or unwanted borders from every page of a PDF by setting margins in millimetres. Free, private, nothing uploaded.',
    steps: [
      'Add one or more PDFs.',
      'Enter how many millimetres to trim from the top, right, bottom and left.',
      'Select Crop PDF, then download the cropped file.',
    ],
    faq: [
      {
        question: 'Is the cropped content deleted?',
        answer:
          'No. Cropping sets a smaller visible area for each page; the content outside it is hidden by PDF readers but still in the file. Do not use cropping to remove sensitive information.',
      },
      {
        question: 'Can I crop pages differently?',
        answer: 'Not yet — the same margins are applied to every page of the document.',
      },
      {
        question: 'How big is a millimetre in the PDF?',
        answer:
          'PDFs measure in points, and 1 mm is 72 ÷ 25.4 ≈ 2.83 points. An A4 page is 210 × 297 mm, so a 10 mm margin on each side leaves 190 × 277 mm.',
      },
    ],
  },
  'add-page-numbers': {
    title: 'Add page numbers to PDF — free and private | OmniTool',
    description:
      'Stamp page numbers on a PDF. Choose the position, the starting number and which pages to number. Runs in your browser; nothing uploaded.',
    steps: [
      'Add a PDF.',
      'Pick the vertical and horizontal position, the first number, and whether to number all pages or a range.',
      'Select Add Page Numbers, then download the numbered PDF.',
    ],
    faq: [
      {
        question: 'Can I start numbering from a number other than 1?',
        answer: 'Yes. Set the starting number, for example to continue numbering from a previous document.',
      },
      {
        question: 'Can I skip the cover page?',
        answer: 'Yes. Choose custom pages and enter a range such as 2-20.',
      },
      { question: 'Is my PDF uploaded?', answer: NOT_UPLOADED },
    ],
  },
  'add-watermark': {
    title: 'Add watermark to PDF — stamp text on every page | OmniTool',
    description:
      'Overlay a text watermark such as DRAFT or CONFIDENTIAL diagonally across every page of a PDF. Free, private, and nothing is uploaded.',
    steps: [
      'Add a PDF.',
      'Type the watermark text, for example DRAFT or CONFIDENTIAL.',
      'Select Add Watermark, then download the watermarked PDF.',
    ],
    faq: [
      {
        question: 'Can someone remove the watermark?',
        answer:
          'A text watermark is drawn onto each page, but anyone with a PDF editor can delete it. It discourages casual copying; it is not a security measure.',
      },
      {
        question: 'Can I use an image as the watermark?',
        answer: 'Not at the moment — the watermark is text.',
      },
      { question: 'Is my PDF uploaded?', answer: NOT_UPLOADED },
    ],
  },
  'edit-pdf': {
    title: 'Annotate PDF — add text, drawings and highlights | OmniTool',
    description:
      'Add text boxes, freehand drawings, highlights and images to a PDF with the built-in PDF.js editor, then download it. No upload, no sign-up.',
    steps: [
      'Open a PDF; it loads into the built-in viewer.',
      'Use the editor buttons in the viewer toolbar to add text, draw, highlight or insert an image.',
      'Use the viewer’s download button to save a copy with your annotations.',
    ],
    faq: [
      {
        question: 'Can I edit the existing text of the PDF?',
        answer:
          'No. You can add annotations on top of the page, but the original text cannot be changed here.',
      },
      {
        question: 'Will my annotations show in other PDF readers?',
        answer:
          'Yes. They are saved as standard PDF annotations, which Acrobat, Preview and browsers display.',
      },
      { question: 'Is my PDF uploaded?', answer: NOT_UPLOADED },
    ],
  },

  // ---------------------------------------------------------------- PDF · Security
  'protect-pdf': {
    title: 'Protect PDF with password — AES-256 encryption | OmniTool',
    description:
      'Password-protect a PDF with AES-256 encryption and choose whether printing, copying and editing are allowed. Encrypted in your browser.',
    steps: [
      'Add a PDF.',
      'Enter a password twice, and choose whether printing, copying and editing are allowed.',
      'Select Encrypt PDF, then download the protected file.',
    ],
    faq: [
      {
        question: 'How strong is the protection?',
        answer:
          'The file is encrypted with AES-256, the strongest method the PDF standard defines. Its real strength depends on your password: a long passphrase is far harder to guess than a short word.',
      },
      {
        question: 'What if I forget the password?',
        answer:
          'It cannot be recovered — not by us, since we never see it or the file. Keep an unprotected copy or store the password somewhere safe.',
      },
      {
        question: 'Are the printing and copying restrictions enforceable?',
        answer:
          'They are honoured by mainstream readers such as Acrobat and browsers, but some tools ignore them. The open password is what actually keeps the content private.',
      },
      {
        question: 'Is my PDF or password sent anywhere?',
        answer:
          'No. Encryption happens in your browser; neither the document nor the password is transmitted.',
      },
    ],
  },
  'unlock-pdf': {
    title: 'Unlock PDF — remove a password you know | OmniTool',
    description:
      'Remove the password from a PDF you are allowed to open, and save an unprotected copy. Runs in your browser. Does not crack passwords.',
    steps: [
      'Add the password-protected PDF.',
      'Enter its password.',
      'Select Unlock PDF, then download the copy without a password.',
    ],
    faq: [
      {
        question: 'Can it unlock a PDF if I don’t know the password?',
        answer:
          'No. You need the password to open the file. This tool removes protection from documents you are already entitled to open; it does not guess or crack passwords.',
      },
      {
        question: 'Does unlocking change the content?',
        answer: 'No. The pages are saved unchanged, just without encryption.',
      },
      { question: 'Is the password sent anywhere?', answer: 'No. Decryption happens in your browser.' },
    ],
  },
  'sign-pdf': {
    title: 'Sign PDF — draw your signature on a document | OmniTool',
    description:
      'Draw a signature with your mouse or finger and stamp it onto the last page of a PDF. Free, no account, and the document stays on your device.',
    steps: [
      'Add the PDF to sign.',
      'Draw your signature in the box; select Clear to try again.',
      'Select Sign Document; the signature is placed at the bottom left of the last page. Download the signed copy.',
    ],
    faq: [
      {
        question: 'Is this a legally binding electronic signature?',
        answer:
          'It adds an image of your handwritten signature. Whether that is acceptable depends on the document and your jurisdiction. It is not a certificate-based digital signature, so it does not prove who signed or detect later changes.',
      },
      {
        question: 'Can I choose where the signature goes?',
        answer: 'Not yet. It is placed at the bottom left of the last page.',
      },
      { question: 'Is my document uploaded?', answer: NOT_UPLOADED },
    ],
  },

  // ------------------------------------------------------------------------ Image
  'image-resizer': {
    title: 'Image resizer — resize JPG or PNG to exact pixels | OmniTool',
    description:
      'Resize a JPG or PNG to exact pixel dimensions, with the aspect ratio locked or free. Runs in your browser, so the image is never uploaded.',
    steps: [
      'Add a JPG or PNG image.',
      'Type the new width or height; keep “Lock aspect ratio” on to avoid stretching.',
      'Select Resize Image, then download the resized image.',
    ],
    faq: [
      {
        question: 'Will enlarging an image make it sharper?',
        answer:
          'No. Enlarging adds pixels by interpolation, so the image gets bigger but not more detailed.',
      },
      {
        question: 'What format is the output?',
        answer: 'JPG images stay JPG; everything else is saved as PNG.',
      },
      { question: 'Is my image uploaded?', answer: NOT_UPLOADED },
    ],
  },
  'image-compressor': {
    title: 'Image compressor — reduce JPG and PNG file size | OmniTool',
    description:
      'Compress a JPG or PNG with an adjustable quality setting and see exactly how many kilobytes you save. Runs in your browser.',
    steps: [
      'Add a JPG or PNG image.',
      'Move the quality slider: lower quality gives a smaller file.',
      'Select Compress Image Now, compare the sizes, then download.',
    ],
    faq: [
      {
        question: 'What quality setting should I use?',
        answer:
          'Around 70–80% is usually indistinguishable from the original for photos while saving a large share of the size. Go lower for thumbnails; stay higher for images with fine text.',
      },
      {
        question: 'Is compression lossy?',
        answer: 'Yes. Reducing quality discards detail, which is how the file gets smaller. Keep your original.',
      },
      { question: 'Is my image uploaded?', answer: NOT_UPLOADED },
    ],
  },
  'background-remover': {
    title: 'Remove background from image — free, in your browser | OmniTool',
    description:
      'Cut the background out of a photo with an AI model that runs in your browser, and download a transparent PNG. No upload, no sign-up.',
    steps: [
      'Add a JPG or PNG photo.',
      'Wait while the model separates the subject from the background; the first run downloads the model.',
      'Download the result as a transparent PNG.',
    ],
    faq: [
      {
        question: 'Is my photo uploaded to remove the background?',
        answer:
          'No. The model runs in your browser. On first use your browser downloads the model files from IMG.LY’s CDN (staticimgly.com); your photo itself is never sent.',
      },
      {
        question: 'Why is the first run slow?',
        answer:
          'The model has to be downloaded once. Later runs reuse the copy your browser has cached and are much faster.',
      },
      {
        question: 'What photos work best?',
        answer:
          'A clear subject — a person, product or animal — that stands out from its background. Fine hair, glass and low-contrast edges are the hardest cases.',
      },
    ],
  },

  // ------------------------------------------------------------------- Generate
  'media-downloader': {
    title: 'Extract images and videos from a web page | OmniTool',
    description:
      'Paste the address of a public web page to list the images and video files it links to, then save the ones you need. No login pages.',
    steps: [
      'Paste the full address of a public web page.',
      'Select Extract Media; our server fetches that page for you.',
      'Preview the images and video files found, and download the ones you want.',
    ],
    faq: [
      {
        question: 'Does it work with Instagram, Facebook, TikTok or YouTube?',
        answer:
          'No. Those platforms require a login or stream video in ways this tool does not bypass. It works with ordinary public pages that link directly to image and video files.',
      },
      {
        question: 'What is sent to your server?',
        answer:
          'Only the address you type. Our server fetches that public page because browsers block one site from reading another directly. Nothing from your device is sent.',
      },
      {
        question: 'Am I allowed to download what it finds?',
        answer:
          'Finding a file does not grant you rights to it. Only download and reuse media you own or have permission to use.',
      },
    ],
  },
  // ------------------------------------------------------------ New in Dec 2026
  'redact-pdf': {
    title: 'Redact PDF — permanently black out text in a PDF | OmniTool',
    description:
      'Draw boxes over sensitive text and images. Redacted pages are rebuilt as images, so the hidden content is gone from the file, not just covered.',
    steps: [
      'Add a PDF; each page appears as a preview.',
      'Drag a box over everything you want removed, or use Redact whole page. Select a box’s × to undo it.',
      'Select Redact, then download the new PDF and check it before sharing.',
    ],
    faq: [
      {
        question: 'Is the redacted text really gone?',
        answer:
          'Yes. Every page with a box is re-drawn as an image with the black boxes painted into the pixels, and the PDF is rebuilt from scratch. The original text, fonts and objects on those pages are not in the new file, so they cannot be copied, searched or recovered by removing the box.',
      },
      {
        question: 'What happens to the pages I did not redact?',
        answer:
          'They are copied unchanged, so their text stays selectable. Only the pages you put a box on become images, which means their remaining text can no longer be selected or searched either.',
      },
      {
        question: 'Does it remove hidden data such as metadata?',
        answer:
          'Document properties (title, author and so on), bookmarks and attachments from the original are not carried over, because the output is a new document. Comments and form fields on unredacted pages are kept. The tool cannot find text for you: check every page, including headers and footers.',
      },
      { question: 'Is my PDF uploaded?', answer: NOT_UPLOADED },
    ],
  },
  'image-converter': {
    title: 'Image Converter — PNG, JPG, WebP and AVIF in bulk | OmniTool',
    description:
      'Convert images between PNG, JPG, WebP and AVIF in bulk, with adjustable quality and a ZIP download. Runs in your browser; nothing is uploaded.',
    steps: [
      'Add one or more images: JPG, PNG, WebP, GIF, BMP, AVIF or HEIC.',
      'Choose the output format and, for JPG, WebP or AVIF, the quality.',
      'Select Convert, then save each image or download them all as a ZIP.',
    ],
    faq: [
      {
        question: 'Why is AVIF marked as unsupported?',
        answer:
          'Converting relies on your browser’s own image encoder, and most browsers (including Chrome and Firefox at the time of writing) can display AVIF but cannot create it. The tool checks what your browser can actually write and only offers formats that work; Safari 17 and later can create AVIF.',
      },
      {
        question: 'Will a transparent PNG stay transparent?',
        answer:
          'Yes for PNG, WebP and AVIF. JPG has no transparency, so transparent areas are filled with white instead of turning black.',
      },
      {
        question: 'Is image metadata kept?',
        answer:
          'No. Converting re-draws the pixels, so EXIF data such as camera details and GPS location is not copied into the new file. Photos are kept upright.',
      },
      { question: 'Are my images uploaded?', answer: NOT_UPLOADED },
    ],
  },
  'heic-to-jpg': {
    title: 'HEIC to JPG — convert iPhone photos in bulk | OmniTool',
    description:
      'Convert HEIC and HEIF photos from an iPhone or iPad to JPG or PNG, many at once, so they open everywhere. Converted in your browser, never uploaded.',
    steps: [
      'Add HEIC or HEIF photos, for example from your iPhone’s camera roll or an AirDrop folder.',
      'Keep JPG, or choose PNG or WebP, and set the quality.',
      'Select Convert, then save each photo or download them all as a ZIP.',
    ],
    faq: [
      {
        question: 'Why can’t I open HEIC files?',
        answer:
          'HEIC is the format iPhones and iPads use by default since iOS 11. It makes smaller files than JPG, but Windows, Android and many websites cannot open it without extra software. JPG opens everywhere.',
      },
      {
        question: 'Do I lose quality?',
        answer:
          'At the default 90% quality the difference is not visible for normal photos. The JPG will usually be larger than the HEIC, because HEIC compresses more efficiently.',
      },
      {
        question: 'Is the photo’s location kept?',
        answer:
          'No. The converted file contains only the pixels, so EXIF data including GPS location is not copied. Only the still image is converted; the motion part of a Live Photo is not.',
      },
      {
        question: 'Is anything uploaded?',
        answer:
          'No. Safari decodes HEIC itself; in other browsers a HEIC decoder is downloaded from this site the first time you need it, and the photos are then converted on your device.',
      },
    ],
  },
  'exif-viewer': {
    title: 'EXIF Viewer & Remover — see and strip photo metadata | OmniTool',
    description:
      'See the hidden metadata in your photos, including GPS location, camera and date, then download a clean copy without it. Runs in your browser.',
    steps: [
      'Add one or more JPG, PNG or HEIC photos; their metadata is shown straight away.',
      'Check the fields found, especially the location warning if a photo contains GPS coordinates.',
      'Select Remove metadata, then download the clean copies.',
    ],
    faq: [
      {
        question: 'What metadata does it remove?',
        answer:
          'EXIF (camera, settings, date and GPS location), XMP, IPTC and comments in JPGs, and text, EXIF and timestamp chunks in PNGs. The colour profile is kept, so the photo looks the same.',
      },
      {
        question: 'Does removing metadata reduce quality?',
        answer:
          'Usually not. For most JPGs and all PNGs the metadata is cut out and the image data is left exactly as it was. Two cases are re-encoded at high quality instead: JPGs that rely on a rotation tag to display upright (so they don’t end up sideways) and HEIC photos, which are saved as JPG.',
      },
      {
        question: 'Do social networks remove this anyway?',
        answer:
          'Many large platforms strip location data from public photos, but email, messaging apps that send files as documents, cloud links and many websites do not. Removing it yourself means you don’t have to rely on them.',
      },
      { question: 'Are my photos uploaded?', answer: NOT_UPLOADED },
    ],
  },
  'jwt-decoder': {
    title: 'JWT Decoder — read a JSON Web Token’s claims | OmniTool',
    description:
      'Decode a JWT’s header and payload and see its expiry and issue times as readable dates. Decoded in your browser; the token is never sent.',
    steps: [
      'Paste a token into the box; a leading “Bearer ” is fine.',
      'Read the decoded header and payload, and check the expiry badge and the issued and expiry dates.',
      'Copy the header or payload JSON if you need it.',
    ],
    faq: [
      {
        question: 'Does this verify the token’s signature?',
        answer:
          'No. Decoding only reads what the token says; anyone can create a token that says anything. Verification needs the issuer’s secret or public key and should happen on your server. Do not trust a token’s claims because they decode cleanly.',
      },
      {
        question: 'Is it safe to paste a real token here?',
        answer:
          'The token is decoded in this browser tab and is never sent, stored or logged. Even so, a live token works as a password until it expires, so treat it like one wherever you paste it.',
      },
      {
        question: 'Why does it say the token is encrypted?',
        answer:
          'A token with five parts is a JWE: its payload is encrypted and cannot be read without the key. Signed tokens (JWS), the usual kind, have three parts.',
      },
    ],
  },
  'qr-code': {
    title: 'QR Code Generator with logo — free static QR codes | OmniTool',
    description:
      'Make QR codes with your logo or company name, custom colours, dot styles and a label. Each design is scan-tested. Static, never expire. PNG or SVG.',
    steps: [
      'Choose what the code should contain: a link, text, Wi-Fi login, email or phone number, and fill in the details.',
      'Style it: pick dot and corner shapes and colours, add your logo or a short name in the middle, and a label such as your company name underneath.',
      'Check that the scan test passes, then download a PNG or an SVG for print.',
    ],
    faq: [
      {
        question: 'Will my QR code stop working?',
        answer:
          'No. These are static codes: what you type is encoded directly in the pattern, with no redirect service in between, so there is nothing that can expire or be switched off. The flip side is that you cannot change where it points after printing.',
      },
      {
        question: 'Can I track how many people scan it?',
        answer:
          'No. Scan tracking needs a redirect link run by a service, which is exactly what static codes avoid. If you need statistics, encode a link to your own website that has analytics.',
      },
      {
        question: 'Will adding a logo stop the code from scanning?',
        answer:
          'Not if it is kept small enough. A QR code stores its content with built-in redundancy, so part of it can be covered. When you add a logo or text the tool switches to the highest error correction level, which tolerates about 30% damage, and the logo size is capped. Every design is also decoded automatically in your browser, and you are told if the scan test fails.',
      },
      {
        question: 'Why won’t my coloured QR code scan?',
        answer:
          'Scanners need strong contrast and a dark code on a light background. The tool warns you when the contrast is low or the colours are inverted, and the scan test catches most other problems. Still test the printed code with a couple of phones before ordering a print run.',
      },
      {
        question: 'Is my Wi-Fi password sent anywhere?',
        answer:
          'No. The code is generated in your browser. Note that anyone who scans a Wi-Fi code can read the password inside it.',
      },
    ],
  },
};

export function getToolContent(id: string): ToolContent | undefined {
  return TOOL_CONTENT[id];
}
