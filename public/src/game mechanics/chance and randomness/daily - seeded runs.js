class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky1.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 24, 'Daily / Seeded Runs', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Shared seed banner
        this.add.rectangle(400, 64, 736, 36, 0x0f172a, 0.92).setStrokeStyle(2, 0xfacc15);
        this.seedBanner = this.add.text(400, 64, 'SHARED SEED: DAILY-2026-12-02  |  IDENTICAL COURSE FOR BOTH PLAYERS', {
            font: 'bold 14px Arial',
            fill: '#fde047'
        }).setOrigin(0.5);

        //  Twin side-by-side player frames
        const frame = this.add.graphics();
        frame.fillStyle(0x0f172a, 0.9);
        frame.fillRoundedRect(32, 94, 352, 344, 12);
        frame.lineStyle(2, 0x38bdf8, 0.9);
        frame.strokeRoundedRect(32, 94, 352, 344, 12);

        frame.fillStyle(0x0f172a, 0.9);
        frame.fillRoundedRect(416, 94, 352, 344, 12);
        frame.lineStyle(2, 0xc084fc, 0.9);
        frame.strokeRoundedRect(416, 94, 352, 344, 12);

        this.add.text(50, 114, 'PLAYER 1 (YOU)', { font: 'bold 15px Arial', fill: '#38bdf8' }).setOrigin(0, 0.5);
        this.p1ScoreText = this.add.text(366, 114, 'SCORE: 0', { font: 'bold 15px Arial', fill: '#fde047' }).setOrigin(1, 0.5);

        this.add.text(434, 114, 'PLAYER 2 (RIVAL)', { font: 'bold 15px Arial', fill: '#c084fc' }).setOrigin(0, 0.5);
        this.p2ScoreText = this.add.text(750, 114, 'SCORE: 0', { font: 'bold 15px Arial', fill: '#fde047' }).setOrigin(1, 0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: 340,
            speed: { min: 40, max: 110 },
            scale: { start: 0.3, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.cols = 7;
        this.rows = 6;
        this.cell = 44;
        this.boards = [
            { ox: 54, oy: 146, heroFrame: 'hero-warrior', ringColor: 0x38bdf8, container: this.add.container(0, 0), scoreText: this.p1ScoreText },
            { ox: 438, oy: 146, heroFrame: 'hero-mage', ringColor: 0xc084fc, container: this.add.container(0, 0), scoreText: this.p2ScoreText }
        ];

        //  Seed preset buttons
        const seeds = [
            { label: 'DAILY 2026-12-02', value: 'DAILY-2026-12-02', x: 144, w: 184, color: 0x2563eb },
            { label: 'SEED #42', value: 'SEED-42', x: 312, w: 124, color: 0x475569 },
            { label: 'SEED #777', value: 'SEED-777', x: 454, w: 132, color: 0x475569 },
            { label: 'RANDOM SEED', value: null, x: 632, w: 188, color: 0x16a34a }
        ];

        for (const s of seeds)
        {
            this.makeButton(s.x, 488, s.w, 40, s.label, s.color, () =>
            {
                const next = s.value || `SEED-${Phaser.Math.RND.between(100, 9999)}`;
                this.startSeededRun(next);
            });
        }

        this.autoPlayer1 = true;
        this.currentSeed = 'DAILY-2026-12-02';

        this.input.keyboard.on('keydown', (ev) =>
        {
            const dirs = {
                ArrowLeft: [ -1, 0 ], KeyA: [ -1, 0 ],
                ArrowRight: [ 1, 0 ], KeyD: [ 1, 0 ],
                ArrowUp: [ 0, -1 ], KeyW: [ 0, -1 ],
                ArrowDown: [ 0, 1 ], KeyS: [ 0, 1 ]
            };
            if (dirs[ev.code])
            {
                this.autoPlayer1 = false;
                this.moveBoardPlayer(this.boards[0], dirs[ev.code][0], dirs[ev.code][1]);
            }
        });

        this.add.text(400, 566, 'ARROW KEYS / WASD to steer Player 1  |  Both boards use the exact same RandomDataGenerator seed', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.startSeededRun(this.currentSeed);

        //  Step rival (and Player 1 while in auto-demo) so both heroes race across identical maps
        this.time.addEvent({
            delay: 420,
            loop: true,
            callback: () =>
            {
                if (this.autoPlayer1)
                {
                    this.stepBot(this.boards[0], true);
                }
                this.stepBot(this.boards[1], false);
            }
        });
    }

    makeButton (x, y, w, h, label, color, onClick)
    {
        const btn = this.add.rectangle(x, y, w, h, color)
            .setStrokeStyle(2, 0xffffff, 0.7)
            .setInteractive({ useHandCursor: true });
        this.add.text(x, y, label, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        btn.on('pointerover', () => btn.setScale(1.04));
        btn.on('pointerout', () => btn.setScale(1));
        btn.on('pointerdown', onClick);
        return btn;
    }

    startSeededRun (seed)
    {
        this.currentSeed = seed;
        this.seedBanner.setText(`SHARED SEED: ${seed}  |  IDENTICAL COURSE FOR BOTH PLAYERS`);

        for (const board of this.boards)
        {
            this.buildBoardFromSeed(board, seed);
        }

        //  Advance 2 initial steps right away so scores and routes diverge visibly at 700ms
        this.stepBot(this.boards[0], true);
        this.stepBot(this.boards[1], false);
    }

    buildBoardFromSeed (board, seed)
    {
        board.container.removeAll(true);
        board.score = 0;
        board.px = 0;
        board.py = 0;
        board.items = [];

        //  Independent RNG initialized with the EXACT same seed string
        const rng = new Phaser.Math.RandomDataGenerator([ seed ]);
        board.grid = Array.from({ length: this.rows }, () => new Array(this.cols).fill(0));

        for (let y = 0; y < this.rows; y++)
        {
            for (let x = 0; x < this.cols; x++)
            {
                const cx = board.ox + x * this.cell + this.cell / 2;
                const cy = board.oy + y * this.cell + this.cell / 2;
                const roll = rng.frac();

                //  Keep start tile clear; place identical walls, gems, and coins
                const isWall = !(x === 0 && y === 0) && !(x === 1 && y === 0) && !(x === 0 && y === 1) && roll < 0.22;
                board.grid[y][x] = isWall ? 1 : 0;

                const tile = this.add.rectangle(
                    cx, cy, this.cell - 3, this.cell - 3,
                    isWall ? 0x475569 : ((x + y) % 2 === 0 ? 0x1e293b : 0x172033)
                ).setStrokeStyle(1, isWall ? 0x94a3b8 : 0x334155);
                board.container.add(tile);

                if (!isWall && !(x === 0 && y === 0))
                {
                    if (roll > 0.84)
                    {
                        const gem = this.add.image(cx, cy, 'match3', 'Match3_Icon_19').setDisplaySize(28, 28);
                        board.container.add(gem);
                        board.items.push({ x, y, value: 25, sprite: gem, collected: false });
                    }
                    else if (roll > 0.56)
                    {
                        const coin = this.add.image(cx, cy, 'match3', 'Match3_Icon_28').setDisplaySize(24, 24);
                        board.container.add(coin);
                        board.items.push({ x, y, value: 10, sprite: coin, collected: false });
                    }
                }
            }
        }

        const hx = board.ox + this.cell / 2;
        const hy = board.oy + this.cell / 2;
        board.heroRing = this.add.circle(hx, hy, 20, board.ringColor, 0.28).setStrokeStyle(2.5, board.ringColor);
        board.hero = this.add.image(hx, hy, 'monsters', board.heroFrame).setDisplaySize(42, 42);
        board.container.add([ board.heroRing, board.hero ]);
        board.scoreText.setText('SCORE: 0');
    }

    moveBoardPlayer (board, dx, dy)
    {
        const nx = board.px + dx;
        const ny = board.py + dy;
        if (nx < 0 || nx >= this.cols || ny < 0 || ny >= this.rows || board.grid[ny][nx] === 1)
        {
            return false;
        }

        board.px = nx;
        board.py = ny;
        const tx = board.ox + nx * this.cell + this.cell / 2;
        const ty = board.oy + ny * this.cell + this.cell / 2;
        this.tweens.add({ targets: [ board.hero, board.heroRing ], x: tx, y: ty, duration: 150, ease: 'Quad.easeOut' });

        for (const item of board.items)
        {
            if (!item.collected && item.x === nx && item.y === ny)
            {
                item.collected = true;
                item.sprite.setVisible(false);
                board.score += item.value;
                board.scoreText.setText(`SCORE: ${board.score}`);
                this.sparks.explode(8, tx, ty);
            }
        }
        return true;
    }

    stepBot (board, preferGems)
    {
        const remaining = board.items.filter((it) => !it.collected);
        if (remaining.length === 0)
        {
            return;
        }

        //  Player 1 prioritizes nearby gems; Player 2 sweeps closest coins (different strategy on same seed!)
        remaining.sort((a, b) =>
        {
            const da = Math.abs(a.x - board.px) + Math.abs(a.y - board.py) - (preferGems && a.value === 25 ? 2 : 0);
            const db = Math.abs(b.x - board.px) + Math.abs(b.y - board.py) - (preferGems && b.value === 25 ? 2 : 0);
            return da - db;
        });

        const target = remaining[0];
        const candidates = [
            [ Math.sign(target.x - board.px), 0 ],
            [ 0, Math.sign(target.y - board.py) ],
            [ 1, 0 ], [ 0, 1 ], [ -1, 0 ], [ 0, -1 ]
        ];

        for (const [ dx, dy ] of candidates)
        {
            if ((dx !== 0 || dy !== 0) && this.moveBoardPlayer(board, dx, dy))
            {
                return;
            }
        }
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
