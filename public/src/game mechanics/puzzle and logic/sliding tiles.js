class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.atlas('gems', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x273248);

        this.size = 3;
        this.cell = 122;
        this.ox = 148;
        this.oy = 114;
        this.icons = [
            'Match3_Icon_17', 'Match3_Icon_18', 'Match3_Icon_19', 'Match3_Icon_21',
            'Match3_Icon_22', 'Match3_Icon_23', 'Match3_Icon_24', 'Match3_Icon_32'
        ];

        //  Puzzle frame
        this.add.rectangle(this.ox + 183, this.oy + 183, 384, 384, 0x0b1120, 0.96)
            .setStrokeStyle(4, 0x64748b);

        //  Side info card
        this.add.rectangle(646, 297, 210, 310, 0x0f172a, 0.9).setStrokeStyle(2, 0x38bdf8);
        this.add.text(646, 174, 'TARGET ORDER', {
            fontFamily: 'monospace', fontSize: '14px', fontStyle: 'bold', color: '#38bdf8'
        }).setOrigin(0.5);
        this.add.text(646, 224, '1  2  3\n4  5  6\n7  8  _', {
            fontFamily: 'monospace', fontSize: '18px', fontStyle: 'bold', color: '#94a3b8', align: 'center'
        }).setOrigin(0.5);

        this.statusText = this.add.text(646, 318, 'MOVES: 0', {
            fontFamily: 'monospace', fontSize: '16px', fontStyle: 'bold', color: '#fde047', align: 'center'
        }).setOrigin(0.5);

        this.makeBtn(646, 384, 'Shuffle Puzzle', 0x0284c7, () => { this.manual = true; this.scramble(32); });
        this.makeBtn(646, 424, 'Auto-Demo', 0x15803d, () => { this.manual = false; this.startScrambledDemo(); });

        this.add.text(400, 28, 'Sliding Tiles', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#090d16', strokeThickness: 5
        }).setOrigin(0.5);

        this.add.text(400, 568, 'Click any tile adjacent to the empty slot (or use Arrow keys) to slide it into order', {
            fontFamily: 'Arial', fontSize: '14px', color: '#cbd5e1', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.burst = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'yellow', 'white' ],
            speed: { min: 60, max: 180 },
            scale: { start: 0.45, end: 0 },
            lifespan: 600,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(20);

        this.tiles = [];
        this.moves = 0;
        this.sliding = false;
        this.manual = true;
        this.demoQueue = [];

        this.buildTiles();
        this.applyLayout([ 1, 2, 3, 4, 5, 6, 7, 8, 0 ]);
        this.scramble(32);

        this.input.keyboard.on('keydown', (e) =>
        {
            const map = {
                ArrowUp: [ 1, 0 ], KeyW: [ 1, 0 ],
                ArrowDown: [ -1, 0 ], KeyS: [ -1, 0 ],
                ArrowLeft: [ 0, 1 ], KeyA: [ 0, 1 ],
                ArrowRight: [ 0, -1 ], KeyD: [ 0, -1 ]
            };
            if (!map[e.code]) return;
            this.manual = true;
            const [ dr, dc ] = map[e.code];
            this.trySlide(this.emptyR + dr, this.emptyC + dc);
        });

        this.time.addEvent({
            delay: 420,
            loop: true,
            callback: () =>
            {
                if (this.manual || this.sliding) return;
                if (this.demoQueue.length === 0)
                {
                    this.startScrambledDemo();
                    return;
                }
                const [ r, c ] = this.demoQueue.shift();
                this.trySlide(r, c);
            }
        });
    }

    makeBtn (x, y, label, color, cb)
    {
        const btn = this.add.text(x, y, label, {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold',
            color: '#ffffff', backgroundColor: '#' + color.toString(16).padStart(6, '0'),
            padding: { x: 14, y: 7 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        btn.on('pointerdown', cb);
        return btn;
    }

    cellPos (r, c)
    {
        return { x: this.ox + c * this.cell + this.cell / 2, y: this.oy + r * this.cell + this.cell / 2 };
    }

    buildTiles ()
    {
        for (let n = 1; n <= 8; n++)
        {
            const box = this.add.rectangle(0, 0, 112, 112, 0x1e293b).setStrokeStyle(3, 0x94a3b8);
            const icon = this.add.image(0, -18, 'gems', this.icons[n - 1]).setDisplaySize(46, 46);
            const num = this.add.text(0, 30, String(n), {
                fontFamily: 'Arial', fontSize: '28px', fontStyle: 'bold', color: '#f8fafc'
            }).setOrigin(0.5);

            const cont = this.add.container(0, 0, [ box, icon, num ]).setSize(112, 112).setInteractive({ useHandCursor: true }).setDepth(5);
            const tile = { num: n, r: 0, c: 0, box, cont };
            cont.on('pointerdown', () =>
            {
                this.manual = true;
                this.trySlide(tile.r, tile.c);
            });
            this.tiles.push(tile);
        }
    }

    startScrambledDemo ()
    {
        //  Build a deep, genuinely scrambled solvable board and store its reverse move path so Auto-Demo solves it step-by-step
        this.applyLayout([ 1, 2, 3, 4, 5, 6, 7, 8, 0 ]);
        const reverseSteps = this.scramble(14);
        this.demoQueue = reverseSteps;
    }

    applyLayout (order)
    {
        for (let i = 0; i < 9; i++)
        {
            const r = Math.floor(i / 3);
            const c = i % 3;
            const n = order[i];
            if (n === 0) { this.emptyR = r; this.emptyC = c; continue; }
            const tile = this.tiles[n - 1];
            tile.r = r;
            tile.c = c;
            const { x, y } = this.cellPos(r, c);
            tile.cont.setPosition(x, y);
        }
    }

    scramble (steps)
    {
        //  Perform valid random empty-slot swaps (guaranteed 100% solvable) and ensure the board is thoroughly mixed
        let reverseMoves = [];
        for (let attempt = 0; attempt < 6; attempt++)
        {
            reverseMoves = [];
            let lastR = -1;
            let lastC = -1;
            for (let i = 0; i < steps; i++)
            {
                const neighbors = [ [ -1, 0 ], [ 1, 0 ], [ 0, -1 ], [ 0, 1 ] ]
                    .map(([ dr, dc ]) => [ this.emptyR + dr, this.emptyC + dc ])
                    .filter(([ r, c ]) => r >= 0 && r < 3 && c >= 0 && c < 3 && !(r === lastR && c === lastC));
                const [ nr, nc ] = Phaser.Utils.Array.GetRandom(neighbors);
                const tile = this.tiles.find((t) => t.r === nr && t.c === nc);
                lastR = this.emptyR;
                lastC = this.emptyC;
                reverseMoves.unshift([ this.emptyR, this.emptyC ]);
                tile.r = this.emptyR;
                tile.c = this.emptyC;
                this.emptyR = nr;
                this.emptyC = nc;
                const { x, y } = this.cellPos(tile.r, tile.c);
                tile.cont.setPosition(x, y);
            }

            let correct = 0;
            for (const t of this.tiles)
            {
                if (t.r === Math.floor((t.num - 1) / 3) && t.c === (t.num - 1) % 3) correct++;
            }
            if (correct <= 2) break;
        }
        this.moves = 0;
        this.updateColors();
        return reverseMoves;
    }

    trySlide (r, c)
    {
        if (this.sliding || r < 0 || r >= 3 || c < 0 || c >= 3) return;
        if (Math.abs(r - this.emptyR) + Math.abs(c - this.emptyC) !== 1) return;

        const tile = this.tiles.find((t) => t.r === r && t.c === c);
        if (!tile) return;

        this.sliding = true;
        tile.r = this.emptyR;
        tile.c = this.emptyC;
        this.emptyR = r;
        this.emptyC = c;
        this.moves++;

        const { x, y } = this.cellPos(tile.r, tile.c);
        this.tweens.add({
            targets: tile.cont, x, y, duration: 180, ease: 'Quad.easeOut',
            onComplete: () =>
            {
                this.sliding = false;
                const solved = this.updateColors();
                if (solved)
                {
                    this.burst.explode(30, this.ox + 183, this.oy + 183);
                }
            }
        });
    }

    updateColors ()
    {
        let correct = 0;
        for (const t of this.tiles)
        {
            const homeR = Math.floor((t.num - 1) / 3);
            const homeC = (t.num - 1) % 3;
            const ok = t.r === homeR && t.c === homeC;
            if (ok) correct++;
            t.box.setFillStyle(ok ? 0x14532d : 0x1e293b);
            t.box.setStrokeStyle(3, ok ? 0x4ade80 : 0x64748b);
        }
        const solved = correct === 8;
        this.statusText.setText(solved ? `SOLVED!\n(${this.moves} moves)` : `IN PLACE: ${correct}/8\nMOVES: ${this.moves}`);
        this.statusText.setColor(solved ? '#4ade80' : '#fde047');
        return solved;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e1422',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
