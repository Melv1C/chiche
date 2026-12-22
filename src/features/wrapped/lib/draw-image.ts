import type { wrappedTexts } from './labels';

const WIDTH = 1080;
const HEIGHT = 1350;
const MARGIN = 80;
const TEXT_WIDTH = WIDTH - 2 * MARGIN;
const GOAL_HEIGHT = 136;

const FONT = '"Rubik Variable"';

type Texts = Omit<ReturnType<typeof wrappedTexts>, 'alt'>;

const color = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(`--${name}`);

const fit = (context: CanvasRenderingContext2D, text: string, width: number) => {
  const letters = Array.from(new Intl.Segmenter('fr').segment(text), ({ segment }) => segment);

  while (letters.length > 0 && context.measureText(`${letters.join('')}…`).width > width) {
    letters.pop();
  }

  return context.measureText(text).width > width ? `${letters.join('').trimEnd()}…` : text;
};

const linesOf = (context: CanvasRenderingContext2D, text: string) => {
  const lines = [''];

  for (const word of text.split(' ')) {
    const line = `${lines.at(-1)} ${word}`.trim();

    if (context.measureText(line).width > TEXT_WIDTH) {
      lines.push(word);
    } else {
      lines[lines.length - 1] = line;
    }
  }

  return lines;
};

const loadMascot = async () => {
  const mascot = new Image();

  mascot.src = '/chiche.svg';

  await mascot.decode();

  return mascot;
};

const drawHeader = (
  context: CanvasRenderingContext2D,
  { name, month, line, count, days }: Texts,
  { mascot, edge }: { mascot: HTMLImageElement; edge: number },
) => {
  context.fillStyle = color('foreground');

  context.font = `600 46px ${FONT}`;

  const suffix = ` · ${month}`;
  const nameWidth = TEXT_WIDTH - context.measureText(suffix).width;

  context.fillText(`${fit(context, name, nameWidth)}${suffix}`, MARGIN, 116);

  context.font = `800 84px ${FONT}`;

  for (const [index, text] of linesOf(context, line).entries()) {
    context.fillText(text, MARGIN, 220 + index * 88);
  }

  context.drawImage(mascot, 610, edge - 356, 390, 410);

  context.font = `800 300px ${FONT}`;

  context.fillText(count, MARGIN - 8, edge - 130);

  context.font = `700 56px ${FONT}`;

  context.fillText(days, MARGIN, edge - 56);
};

const drawGoals = (context: CanvasRenderingContext2D, { streak, goals }: Texts, edge: number) => {
  context.fillStyle = color('background');

  context.fillRect(0, edge, WIDTH, HEIGHT - edge);

  context.fillStyle = color('foreground');

  context.font = `700 50px ${FONT}`;

  context.fillText(streak ?? '', MARGIN, edge + 90);

  const top = edge + (streak ? 90 : 0);

  for (const [index, { title, score }] of goals.entries()) {
    const y = top + 80 + index * GOAL_HEIGHT;

    context.fillStyle = color('foreground');

    context.font = `600 46px ${FONT}`;

    context.fillText(fit(context, title, TEXT_WIDTH), MARGIN, y);

    context.fillStyle = color('muted-foreground');

    context.font = `400 42px ${FONT}`;

    context.fillText(fit(context, score, TEXT_WIDTH), MARGIN, y + 52);
  }
};

const drawMark = (context: CanvasRenderingContext2D, mark: string) => {
  const left = WIDTH - MARGIN - context.measureText(mark).width;

  context.fillText(mark, left, HEIGHT - 60);

  context.translate(left - 60, HEIGHT - 98);

  context.scale(2, 2);

  context.lineWidth = 2.5;

  context.strokeStyle = color('foreground');

  context.stroke(new Path2D('M3 11h18v11H3zM7 11V7a5 5 0 0 1 10 0v4'));
};

/** Draw a wrapped, in portrait. Returns a PNG as a data URL. */
export const drawImage = async (texts: Texts) => {
  const letters = JSON.stringify(texts);

  const [mascot] = await Promise.all([
    loadMascot(),
    document.fonts.load(`800 84px ${FONT}`, letters),
    document.fonts.load(`600 46px ${FONT}`, letters),
  ]);

  const canvas = Object.assign(document.createElement('canvas'), { width: WIDTH, height: HEIGHT });
  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('This browser cannot draw');
  }

  const edge = HEIGHT - 120 - texts.goals.length * GOAL_HEIGHT - (texts.streak ? 90 : 0) - 20;

  context.fillStyle = color('sky');

  context.fillRect(0, 0, WIDTH, HEIGHT);

  drawHeader(context, texts, { mascot, edge });

  drawGoals(context, texts, edge);

  context.font = `700 40px ${FONT}`;

  context.fillStyle = color('foreground');

  context.fillText(location.host, MARGIN, HEIGHT - 60);

  if (texts.mark) {
    drawMark(context, texts.mark);
  }

  return canvas.toDataURL('image/png');
};
