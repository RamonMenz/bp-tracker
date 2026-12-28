/**
 * Estrutura para leitor de tela (PDF marcado, ISO 32000-1 §14.7 e §14.8), que o jsPDF não oferece: diz o que
 * é título, parágrafo, tabela e gráfico, e em que ordem se lê. Não muda nada no desenho da página.
 *
 * O trecho desenhado entre `begin` e `end` fica ligado a um elemento; o que não tem elemento (rodapé,
 * cabeçalho repetido, legenda visual) é marcado como enfeite, e o leitor o pula.
 */

type StructureType = 'Document' | 'H1' | 'H2' | 'P' | 'Figure' | 'Table' | 'TR' | 'TH' | 'TD';

export interface StructureElement {
  type: StructureType;
  parent: StructureElement | null;
  /** Descrição lida no lugar do conteúdo. */
  alt?: string;
  children: (StructureElement | { page: number; markId: number })[];
  objectId: number;
}

export interface PdfStructure {
  root: StructureElement;
  add: (type: StructureType, parent?: StructureElement, alt?: string) => StructureElement;
  /** `null` marca enfeite. Um trecho não pode atravessar páginas: feche antes de mudar e abra de novo. */
  begin: (element: StructureElement | null) => void;
  end: () => void;
}

/** Só o que se usa do documento, para este módulo não depender do jsPDF. */
interface PdfDocument {
  internal: unknown;
  getNumberOfPages: () => number;
}

/** O que o jsPDF expõe aos próprios plugins e os tipos dele não declaram. */
interface PluginInternals {
  write: (value: string) => void;
  newObjectDeferred: () => number;
  newObjectDeferredBegin: (objectId: number, shouldWrite: boolean) => number;
  getCurrentPageInfo: () => { pageNumber: number };
  getPageInfo: (page: number) => { objId: number };
  events: { subscribe: (event: string, handler: (data: { pageNumber: number }) => void) => void };
}

/** Texto fora do conteúdo da página: UTF-16 em hexadecimal, que guarda qualquer acento. */
function encodeText(text: string): string {
  const units = Array.from({ length: text.length }, (_, index) => text.charCodeAt(index).toString(16).padStart(4, '0'));
  return `<FEFF${units.join('').toUpperCase()}>`;
}

/** O espaço no fim de cada linha quebrada: sem ele, o leitor gruda a última palavra na primeira da linha seguinte. */
export function separateLines(lines: readonly string[]): string[] {
  return lines.map((line, index) => (index < lines.length - 1 ? `${line} ` : line));
}

export function createPdfStructure(doc: PdfDocument): PdfStructure {
  const internals = doc.internal as PluginInternals;
  const elements: StructureElement[] = [];
  /** Por página, o elemento de cada trecho marcado: o índice é o número do trecho. */
  const marks = new Map<number, StructureElement[]>();

  function add(type: StructureType, parent: StructureElement | null, alt?: string): StructureElement {
    const element: StructureElement = { type, parent, alt, children: [], objectId: 0 };
    elements.push(element);
    parent?.children.push(element);
    return element;
  }

  const root = add('Document', null);
  let treeId = 0;

  function writeObject(objectId: number, content: string): void {
    internals.newObjectDeferredBegin(objectId, true);
    internals.write(content);
    internals.write('endobj');
  }

  function describe(element: StructureElement): string {
    const parentId = element.parent?.objectId ?? treeId;
    // São milhares de células: com a página dita uma vez só, cada trecho nela é apenas o seu número.
    const firstMark = element.children.find((child) => 'markId' in child);
    const children = element.children.map((child) => {
      if (!('markId' in child)) return `${child.objectId} 0 R`;
      return child.page === firstMark?.page
        ? String(child.markId)
        : `<</Type /MCR /Pg ${internals.getPageInfo(child.page).objId} 0 R /MCID ${child.markId}>>`;
    }).join(' ');
    return `<</S /${element.type} /P ${parentId} 0 R /K ${element.children.length === 1 ? children : `[${children}]`}`
      + (firstMark === undefined ? '' : ` /Pg ${internals.getPageInfo(firstMark.page).objId} 0 R`)
      + (element.alt === undefined ? '' : ` /Alt ${encodeText(element.alt)}`)
      + (element.type === 'TH' ? ' /A <</O /Table /Scope /Column>>' : '')
      + '>>';
  }

  internals.events.subscribe('putPage', ({ pageNumber }) => {
    internals.write(`/StructParents ${pageNumber - 1}`);
    internals.write('/Tabs /S');
  });

  internals.events.subscribe('postPutResources', () => {
    treeId = internals.newObjectDeferred();
    const parentTreeId = internals.newObjectDeferred();
    elements.forEach((element) => { element.objectId = internals.newObjectDeferred(); });

    const byPage = [...marks].sort(([first], [second]) => first - second)
      .map(([page, owners]) => `${page - 1} [${owners.map(({ objectId }) => `${objectId} 0 R`).join(' ')}]`);
    writeObject(treeId, `<</Type /StructTreeRoot /K ${root.objectId} 0 R /ParentTree ${parentTreeId} 0 R /ParentTreeNextKey ${doc.getNumberOfPages()}>>`);
    writeObject(parentTreeId, `<</Nums [${byPage.join(' ')}]>>`);
    elements.forEach((element) => writeObject(element.objectId, describe(element)));
  });

  internals.events.subscribe('putCatalog', () => {
    internals.write('/MarkInfo <</Marked true>>');
    internals.write(`/StructTreeRoot ${treeId} 0 R`);
  });

  return {
    root,
    add: (type, parent = root, alt) => add(type, parent, alt),
    begin(element) {
      if (element === null) {
        internals.write('/Artifact BMC');
        return;
      }

      const page = internals.getCurrentPageInfo().pageNumber;
      const owners = marks.get(page) ?? [];
      const markId = owners.push(element) - 1;
      marks.set(page, owners);
      element.children.push({ page, markId });
      internals.write(`/${element.type} <</MCID ${markId}>> BDC`);
    },
    end: () => internals.write('EMC'),
  };
}
