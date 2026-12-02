class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/casinotable.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.createDiceTextures();

        this.add.text(400, 26, 'Roll and Write', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Left: Shared Dice Tray
        const g = this.add.graphics();
        g.fillStyle(0x0b1d15, 0.88);
        g.fillRoundedRect(38, 66, 240, 456, 14);
        g.lineStyle(2, 0xd4af37, 0.9);
        g.strokeRoundedRect(38, 66, 240, 456, 14);

        this.add.text(158, 90, 'SHARED ROLL', { font: 'bold 16px Arial', fill: '#fde68a' }).setOrigin(0.5);
        this.add.text(158, 112, '(All players use these dice)', { font: '12px Arial', fill: '#94a3b8' }).setOrigin(0.5);

        this.dieA = this.add.image(108, 184, 'die3');
        this.dieB = this.add.image(208, 184, 'die4');
        this.sumText = this.add.text(158, 250, 'SUM = 7  (or 3, 4)', {
            font: 'bold 16px Arial',
            fill: '#facc15'
        }).setOrigin(0.5);

        const rollBtn = this.add.rectangle(158, 304, 186, 40, 0x16a34a)
            .setStrokeStyle(2, 0xffffff, 0.75)
            .setInteractive({ useHandCursor: true });
        this.add.text(158, 304, 'ROLL DICE (SPACE)', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);

        rollBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.rollShared();
        });
        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            this.rollShared();
        });

        this.youScoreTxt = this.add.text(158, 386, '', { font: 'bold 17px Arial', fill: '#4ade80' }).setOrigin(0.5);
        this.rivalScoreTxt = this.add.text(158, 418, '', { font: 'bold 15px Arial', fill: '#38bdf8' }).setOrigin(0.5);
        this.statusText = this.add.text(158, 474, 'Click a glowing box\nto cross it off!', {
            font: '13px Arial',
            fill: '#cbd5e1',
            align: 'center'
        }).setOrigin(0.5);

        //  Right: Cream Score Sheet Clipboard (4 colored rows x 6 columns)
        g.fillStyle(0xfefce8, 1);
        g.fillRoundedRect(306, 66, 456, 456, 12);
        g.lineStyle(4, 0x78350f, 1);
        g.strokeRoundedRect(306, 66, 456, 456, 12);
        g.fillStyle(0x475569, 1);
        g.fillRoundedRect(474, 54, 120, 24, 6);

        this.add.text(534, 96, 'YOUR SCORE SHEET', { font: 'bold 17px Arial', fill: '#1e293b' }).setOrigin(0.5);
        this.add.text(534, 118, 'Cross off any matching die or their sum (left-to-right bonus)', {
            font: '12px Arial',
            fill: '#475569'
        }).setOrigin(0.5);

        const rowDefs = [
            { name: 'RED', color: 0xdc2626, nums: [ 2, 3, 4, 5, 6, 7 ] },
            { name: 'BLUE', color: 0x2563eb, nums: [ 3, 4, 5, 6, 7, 8 ] },
            { name: 'GREEN', color: 0x16a34a, nums: [ 4, 5, 6, 7, 8, 9 ] },
            { name: 'GOLD', color: 0xd97706, nums: [ 5, 6, 7, 8, 9, 10 ] }
        ];

        this.cells = [];
        this.markGfx = this.add.graphics().setDepth(10);
        this.valA = 3;
        this.valB = 4;
        this.markedThisRoll = false;
        this.rivalMarks = 4;
        this.autoDemo = true;

        rowDefs.forEach((row, r) =>
        {
            const y = 178 + r * 86;
            this.add.rectangle(352, y, 64, 58, row.color).setStrokeStyle(2, 0x1e293b);
            this.add.text(352, y, row.name, { font: 'bold 12px Arial', fill: '#ffffff' }).setOrigin(0.5);

            row.nums.forEach((num, c) =>
            {
                const x = 424 + c * 60;
                const box = this.add.rectangle(x, y, 50, 58, 0xffffff)
                    .setStrokeStyle(2, row.color)
                    .setInteractive({ useHandCursor: true });
                const txt = this.add.text(x, y, String(num), { font: 'bold 20px Arial', fill: '#1e293b' }).setOrigin(0.5);
                const cell = { r, c, num, x, y, box, txt, color: row.color, marked: false };

                box.on('pointerdown', () =>
                {
                    this.autoDemo = false;
                    this.tryMark(cell);
                });
                this.cells.push(cell);
            });
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green' ],
            lifespan: 380,
            speed: { min: 45, max: 130 },
            scale: { start: 0.3, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(15);

        //  Pre-mark a few boxes so crossed-off X marks are immediately visible
        [ 0, 1, 7, 13, 19 ].forEach((idx) => { this.cells[idx].marked = true; });
        this.redrawSheet();

        this.add.text(400, 570, 'Everyone shares the same dice roll — click a green highlighted box to cross it off, then roll again', {
            font: '14px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.time.delayedCall(500, () =>
        {
            if (this.autoDemo)
            {
                const match = this.cells.find((c) => this.isValid(c));
                if (match)
                {
                    this.tryMark(match);
                }
            }
        });

        this.time.addEvent({
            delay: 1900,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                if (this.markedThisRoll)
                {
                    this.rollShared();
                }
                else
                {
                    const match = this.cells.find((c) => this.isValid(c));
                    if (match) this.tryMark(match);
                    else this.rollShared();
                }
            }
        });
    }

    createDiceTextures ()
    {
        const pips = {
            1: [ [ 38, 38 ] ],
            2: [ [ 22, 22 ], [ 54, 54 ] ],
            3: [ [ 22, 22 ], [ 38, 38 ], [ 54, 54 ] ],
            4: [ [ 22, 22 ], [ 54, 22 ], [ 22, 54 ], [ 54, 54 ] ],
            5: [ [ 22, 22 ], [ 54, 22 ], [ 38, 38 ], [ 22, 54 ], [ 54, 54 ] ],
            6: [ [ 22, 18 ], [ 54, 18 ], [ 22, 38 ], [ 54, 38 ], [ 22, 58 ], [ 54, 58 ] ]
        };
        for (let n = 1; n <= 6; n++)
        {
            const g = this.make.graphics({ x: 0, y: 0, add: false });
            g.fillStyle(0xfef9ef, 1);
            g.fillRoundedRect(3, 3, 70, 70, 12);
            g.lineStyle(3, 0xcbd5e1, 1);
            g.strokeRoundedRect(3, 3, 70, 70, 12);
            g.fillStyle(n === 1 ? 0xdc2626 : 0x0f172a, 1);
            for (const [ px, py ] of pips[n])
            {
                g.fillCircle(px, py, 6.5);
            }
            g.generateTexture(`die${n}`, 76, 76);
            g.destroy();
        }
    }

    isValid (cell)
    {
        if (cell.marked || this.markedThisRoll)
        {
            return false;
        }
        return cell.num === this.valA || cell.num === this.valB || cell.num === this.valA + this.valB;
    }

    rollShared ()
    {
        if (this.cells.every((c) => c.marked))
        {
            this.cells.forEach((c) => { c.marked = false; });
            this.rivalMarks = 0;
        }
        this.valA = Phaser.Math.RND.between(1, 6);
        this.valB = Phaser.Math.RND.between(1, 6);
        this.markedThisRoll = false;
        this.dieA.setTexture(`die${this.valA}`);
        this.dieB.setTexture(`die${this.valB}`);
        this.tweens.add({ targets: [ this.dieA, this.dieB ], scale: { from: 1.18, to: 1 }, duration: 180 });
        this.sumText.setText(`SUM = ${this.valA + this.valB}  (or ${this.valA}, ${this.valB})`);
        this.statusText.setText('Pick 1 matching box\non your sheet!').setFill('#fde047');
        this.redrawSheet();
    }

    tryMark (cell)
    {
        if (!this.isValid(cell))
        {
            return;
        }
        cell.marked = true;
        this.markedThisRoll = true;
        this.rivalMarks++;
        this.sparks.explode(12, cell.x, cell.y);
        this.statusText.setText(`Marked ${cell.num}!\nRival also used this roll.`).setFill('#4ade80');
        this.redrawSheet();
    }

    redrawSheet ()
    {
        this.markGfx.clear();
        let youScore = 0;

        for (let r = 0; r < 4; r++)
        {
            const rowCount = this.cells.filter((c) => c.r === r && c.marked).length;
            youScore += (rowCount * (rowCount + 1)) / 2;
        }

        this.cells.forEach((cell) =>
        {
            const valid = this.isValid(cell);
            cell.box.setFillStyle(valid ? 0xdcfce7 : (cell.marked ? 0xf1f5f9 : 0xffffff));
            cell.box.setStrokeStyle(valid ? 3 : 2, valid ? 0x16a34a : cell.color);

            if (cell.marked)
            {
                this.markGfx.lineStyle(4, cell.color, 0.92);
                this.markGfx.lineBetween(cell.x - 14, cell.y - 16, cell.x + 14, cell.y + 16);
                this.markGfx.lineBetween(cell.x + 14, cell.y - 16, cell.x - 14, cell.y + 16);
            }
        });

        this.youScoreTxt.setText(`YOUR SCORE: ${youScore} PTS`);
        this.rivalScoreTxt.setText(`RIVAL SHEET: ${Math.round(this.rivalMarks * 2.2)} PTS`);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e2e',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
