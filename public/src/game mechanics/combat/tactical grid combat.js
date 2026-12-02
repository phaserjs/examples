class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Tactical Grid Combat', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.cols = 9;
        this.rows = 5;
        this.tile = 76;
        this.originX = (800 - this.cols * this.tile) / 2;
        this.originY = 104;

        //  Obstacles block movement
        this.walls = [ { c: 3, r: 1 }, { c: 3, r: 2 }, { c: 5, r: 3 } ];
        this.moveRange = 3;
        this.attackRange = 3;
        this.autoDemo = true;

        this.gridGfx = this.add.graphics();
        this.lineGfx = this.add.graphics().setDepth(10);

        //  Place cover crates on obstacle tiles
        this.walls.forEach((w) =>
        {
            const p = this.cellCenter(w.c, w.r);
            this.add.image(p.x, p.y, 'crate').setScale(0.95);
        });

        this.hero = {
            c: 1,
            r: 2,
            sprite: this.add.image(0, 0, 'monsters', 'hero-ranger').setScale(0.52).setDepth(5)
        };
        this.enemies = [
            { c: 6, r: 2, hp: 75, sprite: this.add.image(0, 0, 'monsters', 'hobgoblin').setScale(0.46).setFlipX(true).setDepth(5) },
            { c: 7, r: 4, hp: 75, sprite: this.add.image(0, 0, 'monsters', 'skeletalwarrior').setScale(0.50).setFlipX(true).setDepth(5) }
        ];

        this.syncPositions();

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow', 'white' ],
            lifespan: 380,
            speed: { min: 80, max: 210 },
            scale: { start: 0.42, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(15);

        this.statusText = this.add.text(400, 68, 'BLUE: Move Range (3 tiles)   |   RED: Attack Range (Click Enemy to Fire)', {
            font: 'bold 15px Arial',
            fill: '#93c5fd',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.previewLabel = this.add.text(0, 0, '', {
            font: 'bold 14px Arial',
            fill: '#fef08a',
            backgroundColor: '#7f1d1d',
            padding: { x: 6, y: 3 }
        }).setOrigin(0.5).setDepth(12).setVisible(false);

        this.drawGrid();

        //  Click grid to move (blue tiles) or attack enemy in red range
        this.input.on('pointerdown', (p) =>
        {
            this.autoDemo = false;
            const c = Math.floor((p.x - this.originX) / this.tile);
            const r = Math.floor((p.y - this.originY) / this.tile);
            if (c < 0 || c >= this.cols || r < 0 || r >= this.rows)
            {
                return;
            }

            const enemy = this.enemies.find((e) => e.c === c && e.r === r);
            if (enemy && this.manhattan(this.hero.c, this.hero.r, enemy.c, enemy.r) <= this.attackRange)
            {
                this.attackEnemy(enemy);
            }
            else if (this.canMoveTo(c, r))
            {
                this.moveHero(c, r);
            }
        });

        this.add.text(400, 568, 'Click any Blue Tile to Move  |  Click an Enemy inside Red Range to Fire  (Manhattan Distance & Terrain)', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);

        //  Auto-demo advances hero into firing position at ~450ms so Move Range + Attack Sightline shine at ~800ms
        this.time.delayedCall(350, () =>
        {
            if (this.autoDemo)
            {
                this.moveHero(4, 2);
            }
        });
        this.time.addEvent({
            delay: 2200,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo) return;
                if (this.hero.c === 4)
                {
                    this.attackEnemy(this.enemies[0]);
                    this.time.delayedCall(850, () => { if (this.autoDemo) this.moveHero(1, 2); });
                }
                else
                {
                    this.moveHero(4, 2);
                }
            }
        });
    }

    cellCenter (c, r)
    {
        return {
            x: this.originX + c * this.tile + this.tile / 2,
            y: this.originY + r * this.tile + this.tile / 2
        };
    }

    manhattan (c1, r1, c2, r2)
    {
        return Math.abs(c1 - c2) + Math.abs(r1 - r2);
    }

    isBlocked (c, r)
    {
        if (this.walls.some((w) => w.c === c && w.r === r)) return true;
        if (this.enemies.some((e) => e.c === c && e.r === r)) return true;
        return false;
    }

    canMoveTo (c, r)
    {
        if (c === this.hero.c && r === this.hero.r) return false;
        if (this.isBlocked(c, r)) return false;
        return this.manhattan(this.hero.c, this.hero.r, c, r) <= this.moveRange;
    }

    syncPositions ()
    {
        const hp = this.cellCenter(this.hero.c, this.hero.r);
        this.hero.sprite.setPosition(hp.x, hp.y);
        this.enemies.forEach((e) =>
        {
            const ep = this.cellCenter(e.c, e.r);
            e.sprite.setPosition(ep.x, ep.y);
        });
    }

    moveHero (c, r)
    {
        this.hero.c = c;
        this.hero.r = r;
        const dest = this.cellCenter(c, r);
        this.tweens.add({
            targets: this.hero.sprite,
            x: dest.x,
            y: dest.y,
            duration: 240,
            ease: 'Power2',
            onComplete: () => this.drawGrid()
        });
        this.drawGrid();
    }

    attackEnemy (enemy)
    {
        const ep = this.cellCenter(enemy.c, enemy.r);
        this.sparks.explode(18, ep.x, ep.y);
        enemy.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
        this.time.delayedCall(140, () => enemy.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));

        enemy.hp = enemy.hp > 25 ? enemy.hp - 25 : 75;
        const pop = this.add.text(ep.x, ep.y - 38, '-25 DMG!', {
            font: 'bold 20px Arial',
            fill: '#facc15',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(16);
        this.tweens.add({ targets: pop, y: pop.y - 36, alpha: 0, duration: 700, onComplete: () => pop.destroy() });
    }

    drawGrid ()
    {
        this.gridGfx.clear();
        this.lineGfx.clear();

        for (let r = 0; r < this.rows; r++)
        {
            for (let c = 0; c < this.cols; c++)
            {
                const x = this.originX + c * this.tile;
                const y = this.originY + r * this.tile;
                const dist = this.manhattan(this.hero.c, this.hero.r, c, r);
                const enemyHere = this.enemies.find((e) => e.c === c && e.r === r);
                const wallHere = this.walls.some((w) => w.c === c && w.r === r);

                let fill = (r + c) % 2 === 0 ? 0x1e293b : 0x172033;
                let alpha = 0.82;

                if (c === this.hero.c && r === this.hero.r)
                {
                    fill = 0x0284c7;
                    alpha = 0.72;
                }
                else if (enemyHere && dist <= this.attackRange)
                {
                    fill = 0xdc2626;
                    alpha = 0.65;
                }
                else if (!wallHere && !enemyHere && dist <= this.moveRange)
                {
                    fill = 0x3b82f6;
                    alpha = 0.36;
                }

                this.gridGfx.fillStyle(fill, alpha);
                this.gridGfx.fillRect(x + 2, y + 2, this.tile - 4, this.tile - 4);
                this.gridGfx.lineStyle(1.5, 0x475569, 0.75);
                this.gridGfx.strokeRect(x + 2, y + 2, this.tile - 4, this.tile - 4);
            }
        }

        //  Draw dashed red attack sightline to the first enemy in range
        const inRange = this.enemies.find((e) => this.manhattan(this.hero.c, this.hero.r, e.c, e.r) <= this.attackRange);
        if (inRange)
        {
            const a = this.cellCenter(this.hero.c, this.hero.r);
            const b = this.cellCenter(inRange.c, inRange.r);
            this.lineGfx.lineStyle(4, 0xef4444, 0.95);
            const segs = 12;
            for (let i = 0; i < segs; i += 2)
            {
                const f1 = i / segs;
                const f2 = (i + 1) / segs;
                this.lineGfx.lineBetween(
                    Phaser.Math.Linear(a.x, b.x, f1),
                    Phaser.Math.Linear(a.y, b.y, f1),
                    Phaser.Math.Linear(a.x, b.x, f2),
                    Phaser.Math.Linear(a.y, b.y, f2)
                );
            }
            this.previewLabel.setPosition((a.x + b.x) / 2, (a.y + b.y) / 2 - 24).setText('85% HIT • 25 DMG').setVisible(true);
        }
        else
        {
            this.previewLabel.setVisible(false);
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
