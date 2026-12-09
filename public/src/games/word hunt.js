//  Word Hunt
//  Inspired by "Word Hunt" by Robert W. Baker (translated for Atari by Charles Brannon),
//  COMPUTE!'s First Book of Atari Games (COMPUTE! Publications, 1983), Part 4, pp. 109-119.
//  Reimagined in Phaser 4 with a 10x10 8-directional drag-highlighter grid, skill timers, and compass display.

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.gridSize = 10;
        this.cellSize = 44;
        this.boardX = 48;
        this.boardY = 82;

        //  Classic 1-8 compass directions from p. 110 diagram
        this.dirs = [
            { code: 1, dc: 1, dr: -1 },
            { code: 2, dc: 1, dr: 0 },
            { code: 3, dc: 1, dr: 1 },
            { code: 4, dc: 0, dr: 1 },
            { code: 5, dc: -1, dr: 1 },
            { code: 6, dc: -1, dr: 0 },
            { code: 7, dc: -1, dr: -1 },
            { code: 8, dc: 0, dr: -1 }
        ];

        this.wordPacks = [
            [ 'COMPUTE', 'PHASER', 'ATARI', 'SPRITE', 'ARCADE', 'JOYSTIK', 'MATRIX', 'PIXEL', 'VECTOR', 'LASER' ],
            [ 'GALAXY', 'PLANET', 'COMET', 'NEBULA', 'ORBIT', 'QUASAR', 'METEOR', 'ROCKET', 'SATURN', 'PULSAR' ],
            [ 'DRAGON', 'CASTLE', 'KNIGHT', 'WIZARD', 'SHIELD', 'SWORD', 'POTION', 'GOBLIN', 'QUEST', 'CROWN' ]
        ];
        this.packIndex = 0;
        this.skillLevel = 3;
        this.skillTimes = [ 90, 70, 50, 35, 22 ];
    }

    preload ()
    {
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.demoMode = true;
        this.demoTimer = 1300;
        this.dragging = false;
        this.dragStart = null;
        this.dragEnd = null;
        this.foundHighlights = [];

        this.bgGraphics = this.add.graphics().setDepth(0);
        this.highlightGraphics = this.add.graphics().setDepth(5);
        this.dragGraphics = this.add.graphics().setDepth(12);
        this.timerBarGraphics = this.add.graphics().setDepth(20);

        this.particles = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green', 'blue', 'white' ],
            lifespan: { min: 350, max: 750 },
            speed: { min: 60, max: 200 },
            scale: { start: 0.38, end: 0 },
            alpha: { start: 1, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(25);

        this.drawBackdrop();
        this.buildGridLetters();
        this.buildSidePanel();
        this.setupInput();
        this.startNewPuzzle();
    }

    drawBackdrop ()
    {
        const g = this.bgGraphics;

        g.fillLinearGradient(0, 0, 0, 600, [ 0x111a30, 0x080c17 ]);
        g.fillRect(0, 0, 800, 600);

        //  Board casing
        const bw = this.gridSize * this.cellSize;
        g.fillStyle(0x111c33, 1);
        g.fillRoundedRect(this.boardX - 10, this.boardY - 10, bw + 20, bw + 20, 14);
        g.lineStyle(2.5, 0x38bdf8, 0.7);
        g.strokeRoundedRect(this.boardX - 10, this.boardY - 10, bw + 20, bw + 20, 14);

        //  Tile cell wells
        for (let r = 0; r < this.gridSize; r++)
        {
            for (let c = 0; c < this.gridSize; c++)
            {
                const cx = this.boardX + c * this.cellSize;
                const cy = this.boardY + r * this.cellSize;
                g.fillStyle(0x182644, 0.9);
                g.fillRoundedRect(cx + 2, cy + 2, this.cellSize - 4, this.cellSize - 4, 6);
            }
        }

        //  Right side panel
        g.fillLinearGradient(518, 72, 518, 532, [ 0x162544, 0x0c1428 ]);
        g.fillRoundedRect(518, 72, 256, 460, 14);
        g.lineStyle(2, 0x38bdf8, 0.55);
        g.strokeRoundedRect(518, 72, 256, 460, 14);
    }

    buildGridLetters ()
    {
        this.letterTexts = [];
        for (let r = 0; r < this.gridSize; r++)
        {
            const row = [];
            for (let c = 0; c < this.gridSize; c++)
            {
                const cx = this.boardX + (c + 0.5) * this.cellSize;
                const cy = this.boardY + (r + 0.5) * this.cellSize;
                const t = this.add.text(cx, cy, 'A', {
                    fontFamily: 'monospace',
                    fontSize: '23px',
                    fontStyle: 'bold',
                    color: '#e2e8f0'
                }).setOrigin(0.5).setDepth(10);
                row.push(t);
            }
            this.letterTexts.push(row);
        }
    }

    buildSidePanel ()
    {
        this.add.text(400, 26, 'WORD HUNT', {
            fontFamily: 'monospace',
            fontSize: '26px',
            fontStyle: 'bold',
            color: '#7dd3fc'
        }).setOrigin(0.5).setDepth(20);

        this.modeBadge = this.add.text(774, 24, 'AUTO DEMO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#fde047'
        }).setOrigin(1, 0).setDepth(20);

        this.add.text(646, 90, 'FIND THIS WORD', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#94a3b8'
        }).setOrigin(0.5, 0).setDepth(20);

        this.targetWordText = this.add.text(646, 114, 'COMPUTE', {
            fontFamily: 'monospace',
            fontSize: '30px',
            fontStyle: 'bold',
            color: '#fde047'
        }).setOrigin(0.5, 0).setDepth(20);

        this.wordCounterText = this.add.text(646, 152, 'WORD 1 OF 10', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#bae6fd'
        }).setOrigin(0.5, 0).setDepth(20);

        this.timerLabel = this.add.text(646, 180, 'TIME: 50s   POTENTIAL: 100', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#6ee7b7'
        }).setOrigin(0.5, 0).setDepth(20);

        this.scoreText = this.add.text(646, 224, 'SCORE: 0', {
            fontFamily: 'monospace',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0).setDepth(20);

        this.statusText = this.add.text(646, 258, 'Drag across letters\nin any of 8 directions!', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1',
            align: 'center'
        }).setOrigin(0.5, 0).setDepth(20);

        //  Skill level selector 1-5
        this.skillBtn = this.add.text(646, 308, 'SKILL LEVEL: 3 [1-5]', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#f8fafc',
            backgroundColor: '#1e3a8acc',
            padding: { x: 10, y: 5 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(22);

        this.skillBtn.on('pointerdown', () =>
        {
            this.demoMode = false;
            this.skillLevel = (this.skillLevel % 5) + 1;
            this.startNewPuzzle();
        });

        //  Nostalgic 8-direction compass rose (homage to p. 110!)
        this.add.text(646, 344, '8-WAY COMPASS', {
            fontFamily: 'monospace',
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#94a3b8'
        }).setOrigin(0.5, 0).setDepth(20);

        const cg = this.add.graphics().setDepth(20);
        const cx = 646;
        const cy = 408;
        cg.lineStyle(1.5, 0x38bdf8, 0.55);
        cg.strokeCircle(cx, cy, 34);
        for (let i = 0; i < 8; i++)
        {
            const d = this.dirs[i];
            cg.lineBetween(cx, cy, cx + d.dc * 26, cy + d.dr * 26);
        }
        cg.fillStyle(0xfde047, 1);
        cg.fillCircle(cx, cy, 4);

        const labels = [ 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW', 'N' ];
        for (let i = 0; i < 8; i++)
        {
            const d = this.dirs[i];
            this.add.text(cx + d.dc * 42, cy + d.dr * 40, labels[i], {
                fontFamily: 'monospace',
                fontSize: '10px',
                color: '#7dd3fc'
            }).setOrigin(0.5).setDepth(20);
        }

        //  Next Theme Pack button
        this.packBtn = this.add.text(646, 488, 'NEW WORD PACK [N]', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#fef08a',
            backgroundColor: '#312e81cc',
            padding: { x: 10, y: 6 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(22);

        this.packBtn.on('pointerdown', () =>
        {
            this.demoMode = false;
            this.packIndex = (this.packIndex + 1) % this.wordPacks.length;
            this.startNewPuzzle();
        });

        this.add.text(400, 568, 'Click & drag from first letter to last letter in any of 8 directions  •  1-5 skill  •  N theme pack  •  R new puzzle', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(20);
    }

    setupInput ()
    {
        this.input.on('pointerdown', (pointer) =>
        {
            const cell = this.pointerToCell(pointer.x, pointer.y);
            if (!cell)
            {
                return;
            }
            if (this.demoMode)
            {
                this.demoMode = false;
                this.startNewPuzzle();
                return;
            }
            if (this.puzzleDone || this.revealPause > 0)
            {
                return;
            }
            this.dragging = true;
            this.dragStart = cell;
            this.dragEnd = cell;
            this.drawDragSelection();
        });

        this.input.on('pointermove', (pointer) =>
        {
            if (!this.dragging || !this.dragStart)
            {
                return;
            }
            const cell = this.pointerToCell(pointer.x, pointer.y);
            if (cell)
            {
                this.dragEnd = this.snapToEightWay(this.dragStart, cell);
                this.drawDragSelection();
            }
        });

        this.input.on('pointerup', () =>
        {
            if (!this.dragging)
            {
                return;
            }
            this.dragging = false;
            this.dragGraphics.clear();
            if (this.dragStart && this.dragEnd)
            {
                this.evaluateSelection(this.dragStart, this.dragEnd);
            }
            this.dragStart = null;
            this.dragEnd = null;
        });

        const skillKeys = [ 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE' ];
        for (let i = 0; i < 5; i++)
        {
            this.input.keyboard.addKey(skillKeys[i]).on('down', () =>
            {
                this.demoMode = false;
                this.skillLevel = i + 1;
                this.startNewPuzzle();
            });
        }

        this.input.keyboard.addKey('N').on('down', () =>
        {
            this.demoMode = false;
            this.packIndex = (this.packIndex + 1) % this.wordPacks.length;
            this.startNewPuzzle();
        });

        this.input.keyboard.addKey('R').on('down', () =>
        {
            this.demoMode = false;
            this.startNewPuzzle();
        });
    }

    pointerToCell (px, py)
    {
        const c = Math.floor((px - this.boardX) / this.cellSize);
        const r = Math.floor((py - this.boardY) / this.cellSize);
        if (c >= 0 && c < this.gridSize && r >= 0 && r < this.gridSize)
        {
            return { r, c };
        }
        return null;
    }

    snapToEightWay (start, rawEnd)
    {
        const dc = rawEnd.c - start.c;
        const dr = rawEnd.r - start.r;
        const steps = Math.max(Math.abs(dc), Math.abs(dr));
        if (steps === 0)
        {
            return start;
        }

        const ang = Math.atan2(dr, dc);
        const oct = Math.round(ang / (Math.PI / 4));
        const unitC = Math.round(Math.cos(oct * Math.PI / 4));
        const unitR = Math.round(Math.sin(oct * Math.PI / 4));

        const endC = Phaser.Math.Clamp(start.c + unitC * steps, 0, this.gridSize - 1);
        const endR = Phaser.Math.Clamp(start.r + unitR * steps, 0, this.gridSize - 1);
        const clampedSteps = Math.min(
            unitC !== 0 ? Math.abs(endC - start.c) : steps,
            unitR !== 0 ? Math.abs(endR - start.r) : steps
        );

        return {
            r: start.r + unitR * clampedSteps,
            c: start.c + unitC * clampedSteps
        };
    }

    buildMatrix (words)
    {
        //  Sort longest-to-shortest just like Robert Baker's algorithm (pp. 111-114)
        const sorted = words.slice().sort((a, b) => b.length - a.length);
        const grid = [];
        for (let r = 0; r < this.gridSize; r++)
        {
            grid.push(new Array(this.gridSize).fill('*'));
        }

        const placements = [];

        for (let w = 0; w < sorted.length; w++)
        {
            const word = sorted[w];
            let placed = false;

            for (let tries = 0; tries < 240 && !placed; tries++)
            {
                const dir = Phaser.Utils.Array.GetRandom(this.dirs);
                const sr = Phaser.Math.Between(0, this.gridSize - 1);
                const sc = Phaser.Math.Between(0, this.gridSize - 1);
                const er = sr + dir.dr * (word.length - 1);
                const ec = sc + dir.dc * (word.length - 1);

                if (er < 0 || er >= this.gridSize || ec < 0 || ec >= this.gridSize)
                {
                    continue;
                }

                let ok = true;
                for (let k = 0; k < word.length; k++)
                {
                    const ch = grid[sr + dir.dr * k][sc + dir.dc * k];
                    if (ch !== '*' && ch !== word[k])
                    {
                        ok = false;
                        break;
                    }
                }

                if (ok)
                {
                    for (let k = 0; k < word.length; k++)
                    {
                        grid[sr + dir.dr * k][sc + dir.dc * k] = word[k];
                    }
                    placements.push({ word, sr, sc, er, ec, dir });
                    placed = true;
                }
            }
        }

        //  Fill remaining * slots with random A-Z characters
        const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        for (let r = 0; r < this.gridSize; r++)
        {
            for (let c = 0; c < this.gridSize; c++)
            {
                if (grid[r][c] === '*')
                {
                    grid[r][c] = alphabet[Phaser.Math.Between(0, 25)];
                }
            }
        }

        return { grid, placements: Phaser.Utils.Array.Shuffle(placements) };
    }

    startNewPuzzle ()
    {
        const pack = this.wordPacks[this.packIndex];
        const built = this.buildMatrix(pack);
        this.grid = built.grid;
        this.placements = built.placements;
        this.currentIndex = 0;
        this.score = 0;
        this.foundCount = 0;
        this.foundHighlights = [];
        this.puzzleDone = false;
        this.revealPause = 0;
        this.maxWordTime = this.skillTimes[this.skillLevel - 1];
        this.wordElapsed = 0;
        this.demoTimer = 1150;

        for (let r = 0; r < this.gridSize; r++)
        {
            for (let c = 0; c < this.gridSize; c++)
            {
                this.letterTexts[r][c].setText(this.grid[r][c]).setColor('#e2e8f0');
            }
        }

        this.highlightGraphics.clear();
        this.dragGraphics.clear();
        this.refreshHud();
    }

    getPotentialScore ()
    {
        //  Faithful p. 109 scoring: 100 pts within 5s, decaying smoothly to 10 pts minimum
        if (this.wordElapsed <= 5)
        {
            return 100;
        }
        const frac = Phaser.Math.Clamp((this.wordElapsed - 5) / Math.max(1, this.maxWordTime - 5), 0, 1);
        return Math.max(10, Math.round(100 - frac * 90));
    }

    readLineString (start, end)
    {
        const dc = Math.sign(end.c - start.c);
        const dr = Math.sign(end.r - start.r);
        const steps = Math.max(Math.abs(end.c - start.c), Math.abs(end.r - start.r));
        let str = '';
        for (let k = 0; k <= steps; k++)
        {
            str += this.grid[start.r + dr * k][start.c + dc * k];
        }
        return str;
    }

    evaluateSelection (start, end)
    {
        const target = this.placements[this.currentIndex];
        if (!target)
        {
            return;
        }

        const picked = this.readLineString(start, end);
        if (picked === target.word)
        {
            const pts = this.getPotentialScore();
            this.score += pts;
            this.foundCount++;
            this.foundHighlights.push({ sr: start.r, sc: start.c, er: end.r, ec: end.c, color: 0x22c55e });
            this.drawAllHighlights();

            const mx = this.boardX + ((start.c + end.c) * 0.5 + 0.5) * this.cellSize;
            const my = this.boardY + ((start.r + end.r) * 0.5 + 0.5) * this.cellSize;
            this.particles.explode(22, mx, my);
            this.statusText.setText('FOUND ' + target.word + '! +' + pts + ' PTS').setColor('#4ade80');
            this.advanceWord(850);
        }
        else
        {
            //  Original rule: one try per word; wrong guess reveals the word with 0 points
            this.foundHighlights.push({ sr: target.sr, sc: target.sc, er: target.er, ec: target.ec, color: 0xf43f5e });
            this.drawAllHighlights();
            this.statusText.setText('MISSED! ' + target.word + ' REVEALED').setColor('#fb7185');
            this.advanceWord(1300);
        }
    }

    advanceWord (delay)
    {
        this.revealPause = delay;
        this.time.delayedCall(delay, () =>
        {
            this.revealPause = 0;
            this.currentIndex++;
            this.wordElapsed = 0;

            if (this.currentIndex >= this.placements.length)
            {
                this.puzzleDone = true;
                this.statusText.setText('PUZZLE COMPLETE!\n' + this.foundCount + '/10 FOUND  •  PRESS R').setColor('#fde047');
                if (this.demoMode)
                {
                    this.time.delayedCall(2000, () =>
                    {
                        if (this.demoMode)
                        {
                            this.packIndex = (this.packIndex + 1) % this.wordPacks.length;
                            this.startNewPuzzle();
                        }
                    });
                }
            }
            else
            {
                this.statusText.setText('Drag across letters\nin any of 8 directions!').setColor('#cbd5e1');
            }

            this.refreshHud();
        });
    }

    drawCapsule (g, sr, sc, er, ec, color, alpha)
    {
        const x1 = this.boardX + (sc + 0.5) * this.cellSize;
        const y1 = this.boardY + (sr + 0.5) * this.cellSize;
        const x2 = this.boardX + (ec + 0.5) * this.cellSize;
        const y2 = this.boardY + (er + 0.5) * this.cellSize;

        g.lineStyle(30, color, alpha);
        g.lineBetween(x1, y1, x2, y2);
        g.fillStyle(color, alpha);
        g.fillCircle(x1, y1, 15);
        g.fillCircle(x2, y2, 15);
    }

    drawAllHighlights ()
    {
        const g = this.highlightGraphics;
        g.clear();
        for (let i = 0; i < this.foundHighlights.length; i++)
        {
            const h = this.foundHighlights[i];
            this.drawCapsule(g, h.sr, h.sc, h.er, h.ec, h.color, 0.34);
        }
    }

    drawDragSelection ()
    {
        const g = this.dragGraphics;
        g.clear();
        if (this.dragStart && this.dragEnd)
        {
            this.drawCapsule(g, this.dragStart.r, this.dragStart.c, this.dragEnd.r, this.dragEnd.c, 0xfacc15, 0.42);
        }
    }

    refreshHud ()
    {
        const cur = this.placements[this.currentIndex];
        this.targetWordText.setText(cur ? cur.word : 'ALL DONE!');
        this.wordCounterText.setText('WORD ' + Math.min(this.currentIndex + 1, this.placements.length) + ' OF ' + this.placements.length);
        this.scoreText.setText('SCORE: ' + this.score);
        this.skillBtn.setText('SKILL LEVEL: ' + this.skillLevel + ' [1-5]');
        this.modeBadge.setText(this.demoMode ? 'AUTO DEMO (DRAG GRID TO PLAY)' : 'LIVE HUNT');
    }

    update (time, delta)
    {
        if (!this.puzzleDone && this.revealPause <= 0)
        {
            this.wordElapsed += delta / 1000;
            const rem = Math.max(0, this.maxWordTime - this.wordElapsed);
            const pot = this.getPotentialScore();

            this.timerLabel.setText('TIME: ' + Math.ceil(rem) + 's   POTENTIAL: ' + pot);

            //  Draw shrinking score/timer bar
            const tg = this.timerBarGraphics;
            tg.clear();
            const frac = Phaser.Math.Clamp(rem / this.maxWordTime, 0, 1);
            tg.fillStyle(0x0b1222, 1);
            tg.fillRoundedRect(542, 200, 208, 12, 6);
            tg.fillStyle(frac < 0.25 ? 0xf43f5e : 0x38bdf8, 0.95);
            tg.fillRoundedRect(542, 200, Math.max(4, 208 * frac), 12, 6);

            if (rem <= 0)
            {
                const target = this.placements[this.currentIndex];
                this.foundHighlights.push({ sr: target.sr, sc: target.sc, er: target.er, ec: target.ec, color: 0xf43f5e });
                this.drawAllHighlights();
                this.statusText.setText('TIME UP! ' + target.word + ' REVEALED').setColor('#fb7185');
                this.advanceWord(1300);
            }

            if (this.demoMode)
            {
                this.demoTimer -= delta;
                if (this.demoTimer <= 0)
                {
                    this.demoTimer = 1450;
                    const cur = this.placements[this.currentIndex];
                    if (cur)
                    {
                        this.evaluateSelection({ r: cur.sr, c: cur.sc }, { r: cur.er, c: cur.ec });
                    }
                }
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#090e1a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
