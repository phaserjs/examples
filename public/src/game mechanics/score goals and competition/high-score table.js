class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('starfield', 'assets/skies/deep-space.jpg');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.bitmapFont('atari', 'assets/fonts/bitmap/atari-classic.png', 'assets/fonts/bitmap/atari-classic.xml');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.bg = this.add.tileSprite(400, 300, 800, 600, 'starfield');

        //  Title
        this.add.text(400, 26, 'High-Score Table', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Arcade Cabinet Bezel
        this.add.rectangle(400, 294, 620, 456, 0x090d1a, 0.92).setStrokeStyle(3, 0x38bdf8);
        this.add.rectangle(400, 294, 604, 440, 0x090d1a, 0).setStrokeStyle(1, 0x1e3a5f);

        //  Header & NEW HIGH SCORE banner
        this.add.bitmapText(400, 96, 'atari', 'HIGH SCORES', 28).setOrigin(0.5).setTint(0xfde047);
        this.banner = this.add.text(400, 134, '★  NEW HIGH SCORE! ENTER YOUR INITIALS  ★', {
            font: 'bold 15px Arial',
            fill: '#38bdf8'
        }).setOrigin(0.5);

        this.add.text(145, 162, 'RANK', { font: 'bold 13px Arial', fill: '#64748b' });
        this.add.text(285, 162, 'NAME', { font: 'bold 13px Arial', fill: '#64748b' });
        this.add.text(535, 162, 'SCORE', { font: 'bold 13px Arial', fill: '#64748b' });
        this.add.rectangle(400, 178, 540, 2, 0x1e293b);

        this.alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        this.entries = [
            { name: 'AAA', score: 9900 },
            { name: 'RBO', score: 8450, isPlayer: true },
            { name: 'JDK', score: 7200 },
            { name: 'PIX', score: 6150 },
            { name: 'NEO', score: 5400 },
            { name: 'ZZZ', score: 4200 }
        ];

        this.playerIndex = 1;
        this.letters = [ 17, 1, 14 ]; //  R, B, O
        this.cursorSlot = 1;
        this.locked = false;
        this.autoDemo = true;
        this.demoTimer = 0;

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'white' ],
            speed: { min: 60, max: 180 },
            lifespan: 600,
            scale: { start: 0.35, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.rowObjects = [];
        this.buildTable();
        this.buildControls();

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'Type A-Z or UP / DOWN to Pick Letters  |  LEFT / RIGHT Switch Slot  |  ENTER to Save', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.input.keyboard.on('keydown', (ev) => this.handleKey(ev));
    }

    buildTable ()
    {
        for (const obj of this.rowObjects)
        {
            obj.destroy();
        }
        this.rowObjects = [];

        const ordinals = [ '1ST', '2ND', '3RD', '4TH', '5TH', '6TH' ];
        const colors = [ 0xfde047, 0x38bdf8, 0x4ade80, 0xe2e8f0, 0xcbd5e1, 0x94a3b8 ];

        this.entries.forEach((entry, i) =>
        {
            const y = 206 + i * 40;
            const isMe = i === this.playerIndex;
            const tint = isMe ? 0xfde047 : colors[i];

            if (isMe)
            {
                this.highlightBar = this.add.rectangle(400, y, 548, 34, 0x1e3a5f, 0.72).setStrokeStyle(2, 0xfde047);
                this.rowObjects.push(this.highlightBar);
            }

            const rankTxt = this.add.bitmapText(145, y, 'atari', ordinals[i], 18).setOrigin(0, 0.5).setTint(tint);
            const scoreTxt = this.add.bitmapText(525, y, 'atari', String(entry.score).padStart(5, '0'), 18).setOrigin(0, 0.5).setTint(tint);
            this.rowObjects.push(rankTxt, scoreTxt);

            if (isMe)
            {
                this.slotTexts = [];
                this.slotUnderlines = [];
                for (let s = 0; s < 3; s++)
                {
                    const sx = 296 + s * 36;
                    const ch = this.add.bitmapText(sx, y, 'atari', this.alphabet[this.letters[s]], 22).setOrigin(0.5).setTint(0xfde047);
                    const ul = this.add.rectangle(sx, y + 15, 24, 3, 0x38bdf8);
                    this.slotTexts.push(ch);
                    this.slotUnderlines.push(ul);
                    this.rowObjects.push(ch, ul);
                }
            }
            else
            {
                const nameTxt = this.add.bitmapText(285, y, 'atari', entry.name, 18).setOrigin(0, 0.5).setTint(tint);
                this.rowObjects.push(nameTxt);
            }
        });
    }

    buildControls ()
    {
        const makeBtn = (x, y, w, label, color, cb) =>
        {
            const bg = this.add.rectangle(x, y, w, 34, color, 0.92)
                .setStrokeStyle(2, 0xe2e8f0)
                .setInteractive({ useHandCursor: true });
            this.add.text(x, y, label, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
            bg.on('pointerdown', () =>
            {
                this.autoDemo = false;
                cb();
            });
        };

        makeBtn(185, 476, 86, '▲ PREV', 0x1e293b, () => this.shiftLetter(-1));
        makeBtn(281, 476, 86, '▼ NEXT', 0x1e293b, () => this.shiftLetter(1));
        makeBtn(381, 476, 94, 'SLOT ▸', 0x1e293b, () =>
        {
            this.cursorSlot = (this.cursorSlot + 1) % 3;
        });
        makeBtn(490, 476, 102, 'SAVE ENTRY', 0x059669, () => this.lockEntry());
        makeBtn(614, 476, 118, 'NEW SCORE', 0x2563eb, () => this.newRunScore());
    }

    shiftLetter (dir)
    {
        if (this.locked)
        {
            return;
        }
        this.letters[this.cursorSlot] = (this.letters[this.cursorSlot] + dir + 26) % 26;
        this.slotTexts[this.cursorSlot].setText(this.alphabet[this.letters[this.cursorSlot]]);
    }

    lockEntry ()
    {
        this.locked = true;
        const name = this.letters.map((i) => this.alphabet[i]).join('');
        this.entries[this.playerIndex].name = name;
        this.banner.setText(`★  SAVED!  ${name}  RANK #${this.playerIndex + 1}  ★`).setColor('#4ade80');
        this.sparks.explode(26, 332, 206 + this.playerIndex * 40);
    }

    newRunScore ()
    {
        const score = Phaser.Math.Between(5600, 10800);
        this.entries.push({ name: 'AAA', score });
        this.entries.sort((a, b) => b.score - a.score);
        this.entries = this.entries.slice(0, 6);
        this.playerIndex = this.entries.findIndex((e) => e.score === score);
        this.letters = [ 0, 0, 0 ];
        this.cursorSlot = 0;
        this.locked = false;
        this.banner.setText(`★  NEW SCORE ${score}! ENTER YOUR INITIALS  ★`).setColor('#38bdf8');
        this.buildTable();
    }

    handleKey (ev)
    {
        this.autoDemo = false;
        const k = ev.key.toUpperCase();
        if (k.length === 1 && k >= 'A' && k <= 'Z' && !this.locked)
        {
            this.letters[this.cursorSlot] = this.alphabet.indexOf(k);
            this.slotTexts[this.cursorSlot].setText(k);
            this.cursorSlot = Math.min(2, this.cursorSlot + 1);
        }
        else if (ev.key === 'ArrowUp')
        {
            this.shiftLetter(1);
        }
        else if (ev.key === 'ArrowDown')
        {
            this.shiftLetter(-1);
        }
        else if (ev.key === 'ArrowLeft')
        {
            this.cursorSlot = (this.cursorSlot + 2) % 3;
        }
        else if (ev.key === 'ArrowRight')
        {
            this.cursorSlot = (this.cursorSlot + 1) % 3;
        }
        else if (ev.key === 'Enter')
        {
            this.lockEntry();
        }
    }

    update (time, delta)
    {
        this.bg.tilePositionY -= 14 * (delta / 1000);

        //  Pulse active initial slot
        const blink = Math.floor(time / 220) % 2 === 0;
        for (let s = 0; s < 3; s++)
        {
            const active = !this.locked && s === this.cursorSlot;
            this.slotUnderlines[s].setVisible(active);
            this.slotTexts[s].setTint(active && blink ? 0x38bdf8 : 0xfde047);
            this.slotTexts[s].setScale(active ? 1.15 : 1);
        }

        //  Gentle auto-demo cycles slot 2 through letters until player interacts
        if (this.autoDemo && !this.locked)
        {
            this.demoTimer += delta;
            if (this.demoTimer > 520)
            {
                this.demoTimer = 0;
                this.shiftLetter(1);
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#090d1a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
