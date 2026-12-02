class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/skies/sky4.png');
        this.load.image('carrot', 'assets/sprites/carrot.png');
        this.load.spritesheet('farmer', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.sky = this.add.image(400, 300, 'sky').setDisplaySize(800, 600);

        //  Rolling sunny pasture and fenced garden bed
        this.add.ellipse(400, 440, 960, 420, 0x3f8f47);
        this.add.rectangle(400, 366, 650, 214, 0x5c3a21, 0.92).setStrokeStyle(5, 0x92623a);
        this.add.rectangle(400, 566, 800, 68, 0x090d16, 0.94);

        this.add.text(400, 24, 'Farming & Growing', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.seasons = [
            { name: 'SPRING', skyTint: 0xffffff, fav: 'berry', favLabel: 'Berry x2' },
            { name: 'SUMMER', skyTint: 0xffe9a8, fav: 'carrot', favLabel: 'Carrot x2' },
            { name: 'AUTUMN', skyTint: 0xfdba74, fav: 'pumpkin', favLabel: 'Pumpkin x2' },
            { name: 'WINTER', skyTint: 0xbae6fd, fav: null, favLabel: 'Slow Growth' }
        ];
        this.crops = [
            { id: 'pumpkin', name: 'Pumpkin', tex: 'match3', frame: 'Match3_Icon_06', value: 15, speed: 0.14 },
            { id: 'berry', name: 'Berry', tex: 'match3', frame: 'Match3_Icon_16', value: 12, speed: 0.18 },
            { id: 'carrot', name: 'Carrot', tex: 'carrot', frame: null, value: 10, speed: 0.22 }
        ];

        this.seasonIdx = 0;
        this.day = 4;
        this.dayClock = 0;
        this.gold = 95;
        this.harvested = 11;
        this.selectedCrop = 'pumpkin';

        //  Animated sun in upper sky
        this.sunGlow = this.add.circle(690, 146, 36, 0xfef08a, 0.35);
        this.sun = this.add.circle(690, 146, 22, 0xfacc15).setStrokeStyle(3, 0xfef08a);

        //  Top HUD
        this.add.rectangle(166, 68, 258, 34, 0x0f172a, 0.88).setStrokeStyle(2, 0x4ade80);
        this.seasonText = this.add.text(166, 68, '', { font: 'bold 14px Arial', fill: '#86efac' }).setOrigin(0.5);

        this.add.rectangle(416, 68, 180, 34, 0x0f172a, 0.88).setStrokeStyle(2, 0xfacc15);
        this.goldText = this.add.text(416, 68, '', { font: 'bold 14px Arial', fill: '#facc15' }).setOrigin(0.5);

        this.add.rectangle(586, 68, 128, 34, 0x0f172a, 0.88).setStrokeStyle(2, 0x38bdf8);
        this.harvText = this.add.text(586, 68, '', { font: 'bold 14px Arial', fill: '#7dd3fc' }).setOrigin(0.5);

        const seasonBtn = this.add.rectangle(718, 68, 114, 34, 0xd97706)
            .setStrokeStyle(2, 0xfef08a)
            .setInteractive({ useHandCursor: true });
        this.add.text(718, 68, 'NEXT SEASON', { font: 'bold 12px Arial', fill: '#ffffff' }).setOrigin(0.5);
        seasonBtn.on('pointerdown', () => this.nextSeason());

        //  8 Tilled Farm Plots (4 cols x 2 rows) staggered across all growth stages
        this.plantGfx = this.add.graphics().setDepth(5);
        this.plots = [];
        const initState = [
            { crop: 'pumpkin', g: 1.0 },
            { crop: 'berry', g: 0.72 },
            { crop: 'carrot', g: 0.34 },
            { crop: 'berry', g: 1.0 },
            { crop: 'carrot', g: 0.14 },
            { crop: 'pumpkin', g: 1.0 },
            { crop: 'pumpkin', g: 0.56 },
            { crop: 'carrot', g: 1.0 }
        ];

        for (let i = 0; i < 8; i++)
        {
            const col = i % 4;
            const row = Math.floor(i / 4);
            const px = 190 + col * 140;
            const py = 320 + row * 98;

            const soil = this.add.rectangle(px, py + 12, 110, 44, 0x3f2310)
                .setStrokeStyle(2, 0x784421)
                .setInteractive({ useHandCursor: true });

            const sprite = this.add.image(px, py - 10, 'carrot').setDisplaySize(44, 44).setDepth(6).setVisible(false);
            const tag = this.add.text(px, py - 42, 'READY!', {
                font: 'bold 11px Arial',
                fill: '#fde047',
                stroke: '#000000',
                strokeThickness: 3
            }).setOrigin(0.5).setDepth(7).setVisible(false);

            const plot = {
                x: px,
                y: py,
                crop: initState[i].crop,
                growth: initState[i].g,
                watered: false,
                soil,
                sprite,
                tag
            };

            soil.on('pointerdown', () =>
            {
                this.moveFarmerTo(plot.x - 42, plot.y + 4);
                this.interactPlot(plot);
            });
            this.plots.push(plot);
        }

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({
                key: 'dude-left',
                frames: this.anims.generateFrameNumbers('farmer', { start: 0, end: 3 }),
                frameRate: 10,
                repeat: -1
            });

            this.anims.create({
                key: 'dude-turn',
                frames: [ { key: 'farmer', frame: 4 } ],
                frameRate: 20
            });

            this.anims.create({
                key: 'dude-right',
                frames: this.anims.generateFrameNumbers('farmer', { start: 5, end: 8 }),
                frameRate: 10,
                repeat: -1
            });
        }

        //  Friendly farmer sprite who auto-tends the field
        this.farmer = this.add.sprite(112, 355, 'farmer', 4).setScale(1.1).setDepth(8);

        //  Bottom seed & watering toolbar
        this.seedBtns = [];
        this.crops.forEach((c, idx) =>
        {
            const bx = 136 + idx * 176;
            const btn = this.add.rectangle(bx, 504, 160, 38, 0x1e293b)
                .setStrokeStyle(2, 0x4ade80)
                .setInteractive({ useHandCursor: true });
            const icon = c.frame ? this.add.image(bx - 54, 504, c.tex, c.frame) : this.add.image(bx - 54, 504, c.tex);
            icon.setDisplaySize(26, 26);
            this.add.text(bx + 12, 504, `${c.name} (${c.value}G)`, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);

            btn.on('pointerdown', () =>
            {
                this.selectedCrop = c.id;
                this.refreshHUD();
            });
            this.seedBtns.push({ id: c.id, btn });
        });

        const waterBtn = this.add.rectangle(674, 504, 176, 38, 0x0284c7)
            .setStrokeStyle(2, 0x7dd3fc)
            .setInteractive({ useHandCursor: true });
        this.add.text(674, 504, 'WATER ALL CROPS', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        waterBtn.on('pointerdown', () =>
        {
            this.plots.forEach((p) =>
            {
                if (p.crop && p.growth < 1)
                {
                    p.growth = Math.min(1, p.growth + 0.32);
                    p.watered = true;
                    this.waterDrops.explode(6, p.x, p.y);
                }
            });
        });

        this.harvestSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green', 'white' ],
            lifespan: 420,
            speed: { min: 45, max: 145 },
            scale: { start: 0.36, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });
        this.waterDrops = this.add.particles(0, 0, 'flares', {
            frame: 'blue',
            lifespan: 340,
            speed: { min: 30, max: 90 },
            scale: { start: 0.28, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Auto-harvest one ripe plot periodically so the field stays active on its own
        this.time.addEvent({
            delay: 2600,
            loop: true,
            callback: () =>
            {
                const ripe = this.plots.find((p) => p.crop && p.growth >= 1);
                if (ripe)
                {
                    this.moveFarmerTo(ripe.x - 42, ripe.y + 4, () =>
                    {
                        if (ripe.crop && ripe.growth >= 1)
                        {
                            this.interactPlot(ripe);
                            this.time.delayedCall(450, () =>
                            {
                                if (!ripe.crop)
                                {
                                    this.interactPlot(ripe);
                                }
                            });
                        }
                    });
                }
            }
        });

        this.refreshHUD();

        this.add.text(400, 568, 'Click Soil to Plant, Growing Crops to Water (+35%), or Ripe Crops to Harvest — Seasons boost favorite crops!', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    moveFarmerTo (tx, ty, onArrive)
    {
        this.tweens.killTweensOf(this.farmer);
        const dx = tx - this.farmer.x;
        if (dx < -2)
        {
            this.farmer.anims.play('dude-left', true);
        }
        else if (dx > 2)
        {
            this.farmer.anims.play('dude-right', true);
        }
        else
        {
            this.farmer.anims.play('dude-turn');
        }

        this.tweens.add({
            targets: this.farmer,
            x: tx,
            y: ty,
            duration: 380,
            onComplete: () =>
            {
                this.farmer.anims.play('dude-turn');
                if (onArrive)
                {
                    onArrive();
                }
            }
        });
    }

    nextSeason ()
    {
        this.seasonIdx = (this.seasonIdx + 1) % this.seasons.length;
        this.day = 1;
        this.sky.setTint(this.seasons[this.seasonIdx].skyTint);
        this.refreshHUD();
    }

    interactPlot (plot)
    {
        if (!plot.crop)
        {
            plot.crop = this.selectedCrop;
            plot.growth = 0.05;
            plot.watered = false;
            return;
        }
        if (plot.growth < 1)
        {
            plot.growth = Math.min(1, plot.growth + 0.35);
            plot.watered = true;
            this.waterDrops.explode(8, plot.x, plot.y);
            return;
        }

        //  Harvest ripe crop
        const spec = this.crops.find((c) => c.id === plot.crop);
        const season = this.seasons[this.seasonIdx];
        const bonus = season.fav === spec.id ? 2 : 1;
        const earned = spec.value * bonus;

        this.gold += earned;
        this.harvested++;
        plot.crop = null;
        plot.growth = 0;
        plot.watered = false;
        plot.sprite.setVisible(false);
        plot.tag.setVisible(false);

        this.harvestSparks.explode(16, plot.x, plot.y - 12);
        const pop = this.add.text(plot.x, plot.y - 24, `+${earned}G${bonus > 1 ? ' (x2!)' : ''}`, {
            font: 'bold 16px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: plot.y - 68, alpha: 0, duration: 800, onComplete: () => pop.destroy() });
        this.refreshHUD();
    }

    refreshHUD ()
    {
        const s = this.seasons[this.seasonIdx];
        this.seasonText.setText(`${s.name} · DAY ${this.day} (${s.favLabel})`);
        this.goldText.setText(`GOLD: ${this.gold}`);
        this.harvText.setText(`CROP: ${this.harvested}`);
        this.seedBtns.forEach((b) =>
        {
            const active = b.id === this.selectedCrop;
            b.btn.setFillStyle(active ? 0x334155 : 0x1e293b);
            b.btn.setStrokeStyle(active ? 3 : 2, active ? 0xfacc15 : 0x4ade80);
        });
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const season = this.seasons[this.seasonIdx];
        const seasonMult = season.name === 'WINTER' ? 0.55 : 1.0;

        //  Gentle sun pulse & day progression
        this.sunGlow.setScale(1 + 0.12 * Math.sin(time * 0.004));
        this.dayClock += delta;
        if (this.dayClock >= 4000)
        {
            this.dayClock = 0;
            this.day++;
            if (this.day > 7)
            {
                this.nextSeason();
            }
            else
            {
                this.refreshHUD();
            }
        }

        //  Grow crops & draw stems/sprouts/progress bars
        this.plantGfx.clear();
        for (const p of this.plots)
        {
            p.soil.setFillStyle(p.watered ? 0x2c1608 : 0x3f2310);
            if (!p.crop)
            {
                p.sprite.setVisible(false);
                p.tag.setVisible(false);
                continue;
            }

            const spec = this.crops.find((c) => c.id === p.crop);
            if (p.growth < 1)
            {
                p.growth = Math.min(1, p.growth + spec.speed * seasonMult * (p.watered ? 1.4 : 1) * dt);
            }

            //  Growth progress bar under soil plot
            this.plantGfx.fillStyle(0x0f172a, 0.85);
            this.plantGfx.fillRect(p.x - 42, p.y + 26, 84, 6);
            this.plantGfx.fillStyle(p.growth >= 1 ? 0xfacc15 : 0x4ade80, 1);
            this.plantGfx.fillRect(p.x - 42, p.y + 26, 84 * p.growth, 6);

            if (p.growth < 1)
            {
                //  Seeds and growing leafy sprout stages
                if (p.growth < 0.25)
                {
                    this.plantGfx.fillStyle(0xfde047, 1);
                    this.plantGfx.fillCircle(p.x - 14, p.y + 8, 4);
                    this.plantGfx.fillCircle(p.x, p.y + 10, 4);
                    this.plantGfx.fillCircle(p.x + 14, p.y + 8, 4);
                }
                else
                {
                    const h = 14 + p.growth * 34;
                    this.plantGfx.fillStyle(0x22c55e, 1);
                    this.plantGfx.fillRect(p.x - 3, p.y + 14 - h, 6, h);
                    this.plantGfx.fillEllipse(p.x - 11, p.y + 10 - h * 0.55, 16, 8);
                    if (p.growth > 0.52)
                    {
                        this.plantGfx.fillEllipse(p.x + 11, p.y + 10 - h * 0.8, 18, 9);
                    }
                }
                p.sprite.setVisible(false);
                p.tag.setVisible(false);
            }
            else
            {
                //  Ripe bobbing crop ready to harvest
                p.sprite.setTexture(spec.tex, spec.frame || undefined)
                    .setDisplaySize(46, 46)
                    .setPosition(p.x, p.y - 12 + Math.sin(time * 0.006 + p.x) * 3)
                    .setVisible(true);
                p.tag.setVisible(true);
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
