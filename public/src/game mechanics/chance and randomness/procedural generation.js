class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setAlpha(0.35);

        this.add.text(400, 26, 'Procedural Generation', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Dungeon grid viewport frame
        const frame = this.add.graphics();
        frame.fillStyle(0x0b1020, 0.94);
        frame.fillRoundedRect(26, 64, 588, 376, 10);
        frame.lineStyle(2, 0x38bdf8, 0.75);
        frame.strokeRoundedRect(26, 64, 588, 376, 10);

        //  Right control & stats panel
        frame.fillStyle(0x0f172a, 0.94);
        frame.fillRoundedRect(628, 64, 152, 376, 10);
        frame.lineStyle(2, 0x475569, 1);
        frame.strokeRoundedRect(628, 64, 152, 376, 10);

        this.add.text(704, 88, 'ACTIVE SEED', {
            font: 'bold 12px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);

        this.seedText = this.add.text(704, 118, '#1042', {
            font: 'bold 26px Arial',
            fill: '#38bdf8'
        }).setOrigin(0.5);

        this.statsText = this.add.text(704, 186, '', {
            font: '13px Arial',
            fill: '#cbd5e1',
            align: 'center',
            lineSpacing: 6
        }).setOrigin(0.5);

        this.makeButton(704, 282, 126, 38, 'NEW SEED', 0x2563eb, () =>
        {
            this.autoDemo = false;
            this.generateDungeon(Phaser.Math.RND.between(1000, 9999));
        });

        this.makeButton(704, 334, 126, 36, 'NEXT (+1)', 0x16a34a, () =>
        {
            this.autoDemo = false;
            this.generateDungeon(this.seed + 1);
        });

        this.makeButton(704, 382, 126, 36, 'PREV (-1)', 0x475569, () =>
        {
            this.autoDemo = false;
            this.generateDungeon(Math.max(1, this.seed - 1));
        });

        //  Legend bar below map
        this.add.rectangle(400, 482, 748, 48, 0x0f172a, 0.9).setStrokeStyle(1.5, 0x334155);
        this.add.image(82, 482, 'knight', 'idle/frame0000').setScale(1.1);
        this.add.text(104, 482, 'Spawn', { font: '13px Arial', fill: '#e2e8f0' }).setOrigin(0, 0.5);

        this.add.image(204, 482, 'match3', 'Match3_Icon_28').setDisplaySize(24, 24);
        this.add.text(224, 482, 'Loot', { font: '13px Arial', fill: '#fde047' }).setOrigin(0, 0.5);

        this.add.image(312, 482, 'monsters', 'slime').setDisplaySize(28, 28);
        this.add.text(334, 482, 'Enemy', { font: '13px Arial', fill: '#fca5a5' }).setOrigin(0, 0.5);

        this.add.image(434, 482, 'match3', 'Match3_Icon_19').setDisplaySize(24, 24);
        this.add.text(454, 482, 'Exit Gem', { font: '13px Arial', fill: '#38bdf8' }).setOrigin(0, 0.5);

        this.add.text(754, 482, 'Same seed = identical map', {
            font: 'bold 13px Arial',
            fill: '#94a3b8'
        }).setOrigin(1, 0.5);

        this.add.text(400, 566, 'SPACE for random seed  |  LEFT / RIGHT to step seeds  |  Powered by Phaser.Math.RandomDataGenerator', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.mapLayer = this.add.container(32, 72);
        this.seed = 1042;
        this.autoDemo = true;

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            this.generateDungeon(Phaser.Math.RND.between(1000, 9999));
        });
        this.input.keyboard.on('keydown-RIGHT', () =>
        {
            this.autoDemo = false;
            this.generateDungeon(this.seed + 1);
        });
        this.input.keyboard.on('keydown-LEFT', () =>
        {
            this.autoDemo = false;
            this.generateDungeon(Math.max(1, this.seed - 1));
        });

        this.generateDungeon(this.seed, true);

        this.time.addEvent({
            delay: 3200,
            loop: true,
            callback: () =>
            {
                if (this.autoDemo)
                {
                    this.generateDungeon(this.seed + 1, false);
                }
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

    generateDungeon (seed, instant)
    {
        this.seed = seed;
        this.seedText.setText(`#${seed}`);
        this.mapLayer.removeAll(true);

        const cols = 16;
        const rows = 10;
        const size = 36;
        const rng = new Phaser.Math.RandomDataGenerator([ `dungeon-${seed}` ]);

        //  0 = void, 1 = floor, 2 = wall
        const grid = Array.from({ length: rows }, () => new Array(cols).fill(0));
        const rooms = [];

        //  Carve 5–6 non-overlapping rooms across the 16x10 dungeon grid
        for (let attempt = 0; attempt < 160 && rooms.length < 6; attempt++)
        {
            const w = rng.between(2, 4);
            const h = rng.between(2, 3);
            const x = rng.between(1, cols - w - 2);
            const y = rng.between(1, rows - h - 2);

            const overlap = rooms.some((r) => x <= r.x + r.w && x + w >= r.x && y <= r.y + r.h && y + h >= r.y);
            if (!overlap)
            {
                rooms.push({ x, y, w, h, cx: Math.floor(x + w / 2), cy: Math.floor(y + h / 2) });
                for (let ry = y; ry < y + h; ry++)
                {
                    for (let rx = x; rx < x + w; rx++)
                    {
                        grid[ry][rx] = 1;
                    }
                }
            }
        }

        //  Sort rooms left-to-right for clean winding dungeon flow
        rooms.sort((a, b) => a.cx - b.cx);

        //  Connect rooms with L-shaped corridors
        for (let i = 1; i < rooms.length; i++)
        {
            const a = rooms[i - 1];
            const b = rooms[i];
            for (let x = Math.min(a.cx, b.cx); x <= Math.max(a.cx, b.cx); x++)
            {
                grid[a.cy][x] = 1;
            }
            for (let y = Math.min(a.cy, b.cy); y <= Math.max(a.cy, b.cy); y++)
            {
                grid[y][b.cx] = 1;
            }
        }

        //  Surround floor tiles with stone walls
        let floorCount = 0;
        for (let y = 0; y < rows; y++)
        {
            for (let x = 0; x < cols; x++)
            {
                if (grid[y][x] === 1)
                {
                    floorCount++;
                }
                else
                {
                    for (let dy = -1; dy <= 1; dy++)
                    {
                        for (let dx = -1; dx <= 1; dx++)
                        {
                            if (grid[y + dy] && grid[y + dy][x + dx] === 1)
                            {
                                grid[y][x] = 2;
                            }
                        }
                    }
                }
            }
        }

        //  Render tiles (instant on first frame, animated wave on new seeds)
        for (let y = 0; y < rows; y++)
        {
            for (let x = 0; x < cols; x++)
            {
                const cell = grid[y][x];
                if (cell === 0)
                {
                    continue;
                }

                const px = x * size + size / 2;
                const py = y * size + size / 2;
                const fill = cell === 1 ? ((x + y) % 2 === 0 ? 0x334155 : 0x2b3648) : 0x64748b;
                const tile = this.add.rectangle(px, py, size - 2, size - 2, fill)
                    .setStrokeStyle(1, cell === 1 ? 0x1e293b : 0x94a3b8);

                this.mapLayer.add(tile);
                if (!instant)
                {
                    tile.setScale(0.2);
                    this.tweens.add({
                        targets: tile,
                        scale: 1,
                        duration: 180,
                        delay: (x + y) * 14,
                        ease: 'Back.easeOut'
                    });
                }
            }
        }

        //  Place hero in first room, exit gem in last room, loot & enemies in interior rooms
        let lootCount = 0;
        let foeCount = 0;
        const foeTypes = [ 'slime', 'imp', 'skeletalwarrior' ];

        if (rooms.length >= 2)
        {
            const start = rooms[0];
            const end = rooms[rooms.length - 1];
            const hero = this.add.image(start.cx * size + 18, start.cy * size + 18, 'knight', 'idle/frame0000').setScale(1.15);
            const exit = this.add.image(end.cx * size + 18, end.cy * size + 18, 'match3', 'Match3_Icon_19').setDisplaySize(28, 28);
            this.mapLayer.add([ hero, exit ]);

            for (let i = 1; i < rooms.length - 1; i++)
            {
                const r = rooms[i];
                const coin = this.add.image(r.x * size + 18, r.y * size + 18, 'match3', 'Match3_Icon_28').setDisplaySize(24, 24);
                const foe = this.add.image((r.x + r.w - 1) * size + 18, (r.y + r.h - 1) * size + 18, 'monsters', rng.pick(foeTypes)).setDisplaySize(30, 30);
                this.mapLayer.add([ coin, foe ]);
                lootCount++;
                foeCount++;
            }
        }

        const pct = Math.round((floorCount / (cols * rows)) * 100);
        this.statsText.setText(`Rooms: ${rooms.length}\nFloor: ${pct}%\nTreasures: ${lootCount}\nEnemies: ${foeCount}`);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#121622',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
