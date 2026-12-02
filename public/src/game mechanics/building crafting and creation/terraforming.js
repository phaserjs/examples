class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/skies/sky1.png');
        this.load.spritesheet('explorer', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'sky').setDisplaySize(800, 600);
        this.add.rectangle(400, 566, 800, 68, 0x090d16, 0.94);

        this.add.text(400, 24, 'Terraforming', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.numCols = 80;
        this.colW = 10;
        this.seaLevel = 426;
        this.tool = 'raise';
        this.autoDemo = true;
        this.demoClock = 0.55;
        this.isSculpting = false;

        this.baseHeights = [];
        this.heights = [];
        this.resetTerrain(true);

        //  Draw ocean water behind terrain so submerged valleys fill with water while landmass stays rich earth
        this.waterGfx = this.add.graphics();
        this.terrainGfx = this.add.graphics();
        this.waveGfx = this.add.graphics();
        this.cursorGfx = this.add.graphics();

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({
                key: 'dude-left',
                frames: this.anims.generateFrameNumbers('explorer', { start: 0, end: 3 }),
                frameRate: 10,
                repeat: -1
            });

            this.anims.create({
                key: 'dude-turn',
                frames: [ { key: 'explorer', frame: 4 } ],
                frameRate: 20
            });

            this.anims.create({
                key: 'dude-right',
                frames: this.anims.generateFrameNumbers('explorer', { start: 5, end: 8 }),
                frameRate: 10,
                repeat: -1
            });
        }

        this.explorer = this.add.sprite(195, 340, 'explorer', 4).setScale(0.98);
        this.explorerDir = 1;
        this.explorerPause = 0;

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white', 'green' ],
            lifespan: 420,
            speed: { min: 35, max: 110 },
            angle: { min: 230, max: 310 },
            scale: { start: 0.34, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Top Terraforming Toolbar
        const buttons = [
            { id: 'raise', label: 'RAISE LAND', x: 118, w: 138, col: 0x22c55e },
            { id: 'lower', label: 'LOWER LAND', x: 266, w: 138, col: 0xf97316 },
            { id: 'seaDown', label: 'SEA -', x: 400, w: 100, col: 0x0284c7 },
            { id: 'seaUp', label: 'SEA +', x: 510, w: 100, col: 0x0284c7 },
            { id: 'reset', label: 'RESET ISLAND', x: 664, w: 168, col: 0x64748b }
        ];
        this.toolBtns = [];
        buttons.forEach((b) =>
        {
            const rect = this.add.rectangle(b.x, 68, b.w, 34, 0x0f172a, 0.9)
                .setStrokeStyle(2, b.col)
                .setInteractive({ useHandCursor: true });
            this.add.text(b.x, 68, b.label, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);

            rect.on('pointerdown', (p, lx, ly, ev) =>
            {
                ev.stopPropagation();
                this.autoDemo = false;
                if (b.id === 'raise' || b.id === 'lower')
                {
                    this.tool = b.id;
                    this.refreshButtons();
                }
                else if (b.id === 'seaUp')
                {
                    this.seaLevel = Phaser.Math.Clamp(this.seaLevel - 20, 280, 490);
                }
                else if (b.id === 'seaDown')
                {
                    this.seaLevel = Phaser.Math.Clamp(this.seaLevel + 20, 280, 490);
                }
                else if (b.id === 'reset')
                {
                    this.seaLevel = 426;
                    this.resetTerrain(false);
                }
            });
            this.toolBtns.push({ id: b.id, rect, col: b.col });
        });

        this.input.mouse.disableContextMenu();
        this.input.on('pointerdown', (p) =>
        {
            if (p.y > 92 && p.y < 530)
            {
                this.autoDemo = false;
                this.isSculpting = true;
            }
        });
        this.input.on('pointerup', () =>
        {
            this.isSculpting = false;
        });

        this.refreshButtons();

        this.add.text(400, 568, 'Left-drag to Raise Mountains, Right-drag (or Lower tool) to Carve Valleys — Elevation shifts biomes automatically!', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    resetTerrain (withPeak)
    {
        this.baseHeights = [];
        this.heights = [];
        for (let i = 0; i < this.numCols; i++)
        {
            const x = i * this.colW;
            const edgeDip = Math.pow((x - 400) / 390, 2) * 85;
            const wave = Math.sin(x * 0.018) * 26 + Math.cos(x * 0.032) * 14;
            const base = 368 + wave + edgeDip;
            this.baseHeights.push(base);
            const peak = withPeak ? Math.exp(-Math.pow((x - 410) / 95, 2)) * 145 : 0;
            this.heights.push(Phaser.Math.Clamp(base - peak, 145, 515));
        }
    }

    refreshButtons ()
    {
        this.toolBtns.forEach((b) =>
        {
            if (b.id === 'raise' || b.id === 'lower')
            {
                const active = b.id === this.tool;
                b.rect.setFillStyle(active ? 0x1e293b : 0x0f172a);
                b.rect.setStrokeStyle(active ? 3 : 2, active ? 0xfacc15 : b.col);
            }
        });
    }

    sculptAt (worldX, dir, dt)
    {
        const radius = 85;
        const strength = 185 * dt * dir;
        for (let i = 0; i < this.numCols; i++)
        {
            const cx = i * this.colW + this.colW / 2;
            const dist = cx - worldX;
            const falloff = Math.exp(-(dist * dist) / (2 * radius * radius * 0.35));
            this.heights[i] = Phaser.Math.Clamp(this.heights[i] - strength * falloff, 130, 520);
        }
        const colIdx = Phaser.Math.Clamp(Math.floor(worldX / this.colW), 0, this.numCols - 1);
        if (Math.random() < 0.45)
        {
            this.sparks.explode(2, worldX, this.heights[colIdx]);
        }
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        let arrowX = 410;
        let arrowDir = 1;

        if (this.autoDemo)
        {
            this.demoClock += dt;
            const ping = 0.5 + 0.5 * Math.sin(this.demoClock * 1.15);
            arrowDir = Math.cos(this.demoClock * 1.15) >= 0 ? 1 : -1;
            for (let i = 0; i < this.numCols; i++)
            {
                const x = i * this.colW;
                const bump = Math.exp(-Math.pow((x - 410) / 96, 2)) * 185 * ping;
                this.heights[i] = Phaser.Math.Clamp(this.baseHeights[i] - bump, 140, 515);
            }
            if (Math.random() < 0.2)
            {
                this.sparks.explode(1, 410 + Phaser.Math.Between(-25, 25), this.heights[41]);
            }
        }
        else if (this.isSculpting)
        {
            const p = this.input.activePointer;
            arrowX = Phaser.Math.Clamp(p.x, 20, 780);
            const lowering = p.rightButtonDown() || this.tool === 'lower';
            arrowDir = lowering ? -1 : 1;
            this.sculptAt(arrowX, arrowDir, dt);
        }
        else
        {
            arrowX = Phaser.Math.Clamp(this.input.activePointer.x || 410, 20, 780);
            arrowDir = this.tool === 'lower' ? -1 : 1;
        }

        //  Draw layered terrain columns by elevation biome
        const g = this.terrainGfx;
        g.clear();

        for (let i = 0; i < this.numCols; i++)
        {
            const x = i * this.colW;
            const h = this.heights[i];
            const bottom = 532;

            let topCol = 0x22c55e;
            let bodyCol = 0x78350f;
            if (h < 225)
            {
                topCol = 0xf8fafc;
                bodyCol = 0x64748b;
            }
            else if (h < 305)
            {
                topCol = 0x94a3b8;
                bodyCol = 0x475569;
            }
            else if (h > this.seaLevel - 16)
            {
                topCol = 0xfde68a;
                bodyCol = 0x92400e;
            }

            g.fillStyle(bodyCol, 1);
            g.fillRect(x, h + 10, this.colW + 0.5, bottom - h - 10);
            g.fillStyle(topCol, 1);
            g.fillRect(x, h, this.colW + 0.5, 14);

            //  Auto-sprout pine trees on lush grass elevations
            if (i % 5 === 2 && h >= 308 && h <= this.seaLevel - 24)
            {
                g.fillStyle(0x5c3a21, 1);
                g.fillRect(x + 3, h - 10, 4, 10);
                g.fillStyle(0x15803d, 1);
                g.fillTriangle(x - 4, h - 8, x + 14, h - 8, x + 5, h - 28);
            }
        }

        //  Keep explorer patrolling cleanly along the hillside
        if (this.explorerPause > 0)
        {
            this.explorerPause -= dt;
            this.explorer.anims.play('dude-turn');
        }
        else
        {
            this.explorer.x += this.explorerDir * 36 * dt;
            this.explorer.anims.play(this.explorerDir < 0 ? 'dude-left' : 'dude-right', true);
            if (this.explorer.x > 255)
            {
                this.explorer.x = 255;
                this.explorerDir = -1;
                this.explorerPause = 0.6;
            }
            else if (this.explorer.x < 135)
            {
                this.explorer.x = 135;
                this.explorerDir = 1;
                this.explorerPause = 0.6;
            }
        }
        const expCol = Phaser.Math.Clamp(Math.floor(this.explorer.x / this.colW), 0, this.numCols - 1);
        this.explorer.y = Math.min(this.heights[expCol], this.seaLevel) - 21;

        //  Draw ocean water behind land + shimmering wave crests over submerged columns
        const wg = this.waterGfx;
        wg.clear();
        wg.fillStyle(0x0284c7, 0.85);
        wg.fillRect(0, this.seaLevel, 800, 532 - this.seaLevel);

        const waveG = this.waveGfx;
        waveG.clear();
        for (let i = 0; i < this.numCols; i++)
        {
            if (this.heights[i] > this.seaLevel - 2)
            {
                const wx = i * this.colW;
                waveG.fillStyle(0x0284c7, 0.48);
                waveG.fillRect(wx, this.seaLevel, this.colW + 0.5, this.heights[i] - this.seaLevel + 4);
                const dy = Math.sin(time * 0.006 + i * 0.5) * 2;
                waveG.lineStyle(3, 0x7dd3fc, 0.9);
                waveG.lineBetween(wx, this.seaLevel + dy, wx + this.colW, this.seaLevel - dy);
            }
        }

        //  Draw hovering terraforming arrow cursor above active column
        const cg = this.cursorGfx;
        cg.clear();
        const peakY = this.heights[Phaser.Math.Clamp(Math.floor(arrowX / this.colW), 0, this.numCols - 1)];
        const cy = Math.max(106, peakY - 46) + Math.sin(time * 0.008) * 6;
        const col = arrowDir > 0 ? 0xfacc15 : 0xf97316;

        cg.lineStyle(4, col, 1);
        cg.lineBetween(arrowX, cy - 16, arrowX, cy + 12);
        cg.fillStyle(col, 1);
        if (arrowDir > 0)
        {
            cg.fillTriangle(arrowX - 11, cy - 8, arrowX + 11, cy - 8, arrowX, cy - 24);
        }
        else
        {
            cg.fillTriangle(arrowX - 11, cy + 4, arrowX + 11, cy + 4, arrowX, cy + 20);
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
