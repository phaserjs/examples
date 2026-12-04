import { W, H, FONT, COLORS, hex, clamp } from './config.js';

//  The line of code at the bottom of the screen, which types itself. Each thing in the show
//  appears as the line which makes it is finished, so the show looks as if it is writing itself.

const KEYWORDS = [ 'this', 'const', 'new', 'for', 'let', 'of', 'await', 'import', 'from', 'return' ];

const PALETTE = {
    plain: '#e8e6f4',
    keyword: hex(COLORS.pink),
    method: hex(COLORS.cyan),
    string: hex(COLORS.gold),
    number: '#ff9d5c',
    punct: '#8f8aa8',
    comment: '#6f6a8a'
};

//  Splits a line of JavaScript into runs of one color each.
const tokenize = text =>
{
    const tokens = [];
    const pattern = /(\/\/.*$)|('[^']*'|"[^"]*"|`[^`]*`)|(\b\d[\d.]*\b|0x[0-9a-f]+)|([A-Za-z_$][\w$]*)|(\s+)|(.)/gi;
    let match;
    let afterDot = false;

    while ((match = pattern.exec(text)))
    {
        let kind = 'punct';

        if (match[1]) { kind = 'comment'; }
        else if (match[2]) { kind = 'string'; }
        else if (match[3]) { kind = 'number'; }
        else if (match[4]) { kind = (KEYWORDS.includes(match[4])) ? 'keyword' : (afterDot) ? 'method' : 'plain'; }
        else if (match[5]) { kind = 'plain'; }

        afterDot = (match[0] === '.');

        const last = tokens[tokens.length - 1];

        if (last && last.kind === kind)
        {
            last.text += match[0];
        }
        else
        {
            tokens.push({ kind, text: match[0] });
        }
    }

    return tokens;
};

export class CodeLine
{
    constructor (scene)
    {
        this.scene = scene;
        this.size = 34;
        this.x = 96;
        this.y = H - 96;

        this.layer = scene.add.layer().setDepth(900);

        //  The width of one character: the font is monospaced, so every token is placed by counting.
        const probe = scene.add.text(0, 0, 'MMMMMMMMMMMMMMMMMMMM', this.style('plain'));

        this.advance = probe.width / 20;

        probe.destroy();

        //  The panel behind the code: a rounded rectangle drawn as one SDF quad, with a gradient on its edge.
        this.panel = scene.add.graphics();
        this.layer.add(this.panel);

        this.prompt = scene.add.text(this.x - 44, this.y, '›', { fontFamily: FONT.monoBold, fontSize: this.size + 6, color: hex(COLORS.pink) }).setOrigin(0, 0.56);
        this.layer.add(this.prompt);

        this.cursor = scene.add.rectangle(this.x, this.y, this.advance * 0.92, this.size * 1.12, COLORS.cyan).setOrigin(0, 0.5);
        this.layer.add(this.cursor);

        this.lines = [];
        this.current = null;
        this.panelWidth = 0;
        this.shown = 0;
        this.alpha = 0;
        this.targetAlpha = 0;

        this.layer.setAlpha(0);
    }

    style (kind)
    {
        return { fontFamily: (kind === 'keyword' || kind === 'method') ? FONT.monoBold : FONT.mono, fontSize: this.size, color: PALETTE[kind] };
    }

    show ()
    {
        this.targetAlpha = 1;

        return this;
    }

    hide ()
    {
        this.targetAlpha = 0;

        return this;
    }

    //  Starts a new line, which is typed between two times of the show's clock, in seconds.
    type (text, from, to, onDone)
    {
        //  The line before moves up and dims. Only one old line is kept.
        this.lines.forEach((line, i) =>
        {
            if (i < this.lines.length - 1)
            {
                line.texts.forEach(t => t.destroy());
            }
            else
            {
                line.texts.forEach(t => { t.y = this.y - 50; t.setAlpha(0.32); });
            }
        });

        this.lines = this.lines.slice(-1);

        const tokens = tokenize(text);
        let column = 0;

        const texts = tokens.map(token =>
        {
            const t = this.scene.add.text(this.x + column * this.advance, this.y, '', this.style(token.kind)).setOrigin(0, 0.5);

            token.column = column;
            column += token.text.length;

            this.layer.add(t);

            return t;
        });

        this.current = { text, tokens, texts, from, to, onDone, length: text.length, done: false };
        this.lines.push(this.current);
        this.shown = -1;
        this.targetAlpha = 1;

        return this;
    }

    clear ()
    {
        this.lines.forEach(line => line.texts.forEach(t => t.destroy()));
        this.lines = [];
        this.current = null;

        return this;
    }

    update (time, delta, typeSound)
    {
        this.alpha += clamp(this.targetAlpha - this.alpha, -delta / 250, delta / 250);
        this.layer.setAlpha(this.alpha);

        const line = this.current;
        let column = 0;

        if (line)
        {
            const count = Math.round(clamp((time - line.from) / Math.max(0.001, line.to - line.from)) * line.length);

            if (count !== this.shown)
            {
                line.tokens.forEach((token, i) =>
                {
                    line.texts[i].setText(token.text.substring(0, clamp(count - token.column, 0, token.text.length)));
                });

                if (count > this.shown && this.shown >= 0 && typeSound)
                {
                    typeSound();
                }

                this.shown = count;
            }

            column = this.shown;

            if (count >= line.length && !line.done)
            {
                line.done = true;

                if (line.onDone)
                {
                    line.onDone();
                }
            }
        }

        this.cursor.x = this.x + column * this.advance + 3;

        //  The cursor is solid while typing, and blinks when it waits.
        const typing = line && !line.done && time >= line.from;

        this.cursor.setAlpha((typing || Math.floor(time * 2.6) % 2 === 0) ? 0.95 : 0.12);

        //  The panel grows with the line.
        const width = Math.max(420, (Math.max(column, (this.lines.length > 1) ? this.lines[0].length : 0) + 3) * this.advance + 80);

        this.panelWidth += (width - this.panelWidth) * Math.min(1, delta / 90);

        const top = (this.lines.length > 1) ? this.y - 84 : this.y - 40;
        const height = this.y + 40 - top;
        const left = this.x - 70;

        this.panel.clear();
        this.panel.fillStyle(0x07041a, 0.78);
        this.panel.fillRoundedRect(left, top, this.panelWidth, height, 18);
        this.panel.lineLinearGradient(2.5, left, 0, left + this.panelWidth, 0, [ COLORS.pink, COLORS.purple, COLORS.cyan ]);
        this.panel.strokeRoundedRect(left, top, this.panelWidth, height, 18);
    }
}
