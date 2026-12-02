class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/cavern1.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Dungeon floor
        this.add.rectangle(400, 515, 800, 170, 0x1b1014, 0.94);
        this.add.rectangle(400, 432, 800, 5, 0x9a3412);

        //  Title
        this.add.text(400, 26, 'Permadeath', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Run Progress Card at top
        this.add.rectangle(400, 108, 690, 96, 0x0f172a, 0.88).setStrokeStyle(2, 0xf97316, 0.75);
        this.runHeaderText = this.add.text(400, 76, 'RUN #3   |   LEVEL 7   |   FLOOR 4   |   GOLD 1,420', {
            font: 'bold 19px Courier',
            fill: '#fde047'
        }).setOrigin(0.5);

        this.wipeBadge = this.add.text(400, 102, 'NO SAVES  •  NO CONTINUES  •  ONE LIFE ONLY', {
            font: 'bold 12px Arial',
            fill: '#fca5a5'
        }).setOrigin(0.5);

        this.progressGfx = this.add.graphics();

        //  Hero + Boss Enemy on dungeon floor
        this.groundY = 432;
        this.hero = this.add.image(250, this.groundY, 'monsters', 'hero-warrior').setOrigin(0.5, 1).setScale(0.75);
        this.boss = this.add.image(565, this.groundY, 'monsters', 'magmagolem').setOrigin(0.5, 1).setScale(0.84).setFlipX(true);

        //  Stone Tombstone graphic (shown on permadeath)
        this.tombstone = this.add.container(330, this.groundY).setVisible(false);
        const tombGfx = this.add.graphics();
        tombGfx.fillStyle(0x64748b, 1);
        tombGfx.fillRoundedRect(-36, -96, 72, 96, { tl: 36, tr: 36, bl: 4, br: 4 });
        tombGfx.lineStyle(3, 0x94a3b8, 1);
        tombGfx.strokeRoundedRect(-36, -96, 72, 96, { tl: 36, tr: 36, bl: 4, br: 4 });
        tombGfx.fillStyle(0x1e293b, 1);
        tombGfx.fillRect(-4, -78, 8, 34);
        tombGfx.fillRect(-15, -67, 30, 8);
        this.tombLabel = this.add.text(0, -24, 'R.I.P.\nRUN #3', {
            font: 'bold 13px Courier',
            fill: '#0f172a',
            align: 'center'
        }).setOrigin(0.5);
        this.tombstone.add([ tombGfx, this.tombLabel ]);

        //  Dramatic RUN ERASED callout
        this.erasedBanner = this.add.text(330, 224, 'PERMADEATH\nRUN ERASED!', {
            font: 'bold 30px Courier',
            fill: '#ef4444',
            align: 'center',
            stroke: '#000000',
            strokeThickness: 6
        }).setOrigin(0.5).setVisible(false);

        //  Death sparks
        this.deathSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow', 'white' ],
            speed: { min: 100, max: 280 },
            lifespan: 600,
            scale: { start: 0.52, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Graveyard history strip
        this.graveText = this.add.text(400, 456, 'GRAVEYARD:  Run #1 (Fl. 2)  •  Run #2 (Fl. 3)', {
            font: '13px Courier',
            fill: '#94a3b8'
        }).setOrigin(0.5);

        //  Interactive buttons
        this.makeBtn(190, 502, 185, 38, 'DELVE DEEPER (+LOOT)', 0xd97706, () =>
        {
            this.autoDemo = false;
            this.delveDeeper();
        });
        this.makeBtn(405, 502, 185, 38, 'TAKE FATAL HIT (D)', 0xdc2626, () =>
        {
            this.autoDemo = false;
            this.triggerPermadeath();
        });
        this.makeBtn(615, 502, 175, 38, 'NEW RUN — LVL 1 (R)', 0x2563eb, () =>
        {
            this.autoDemo = false;
            this.startFreshRun();
        });

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            this.delveDeeper();
        });
        this.input.keyboard.on('keydown-D', () =>
        {
            this.autoDemo = false;
            this.triggerPermadeath();
        });
        this.input.keyboard.on('keydown-R', () =>
        {
            this.autoDemo = false;
            this.startFreshRun();
        });

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'SPACE: Delve Deeper (build Level & Gold)  |  D: Die (erases entire run)  |  R: Start Fresh Run at Level 1', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.runNumber = 3;
        this.level = 7;
        this.floor = 4;
        this.gold = 1420;
        this.progress = 0.85;
        this.isDead = false;
        this.autoDemo = true;
        this.fallenHistory = [ 'Run #1 (Fl. 2)', 'Run #2 (Fl. 3)' ];

        //  Trigger dramatic permadeath right away so thumbnail reliably shows tombstone, RUN ERASED, and draining bar
        this.time.delayedCall(60, () =>
        {
            if (this.autoDemo && !this.isDead)
            {
                this.triggerPermadeath();
            }
        });
    }

    makeBtn (x, y, w, h, label, color, onClick)
    {
        const bg = this.add.rectangle(x, y, w, h, color, 0.92)
            .setStrokeStyle(2, 0xffffff, 0.5)
            .setInteractive({ useHandCursor: true });
        this.add.text(x, y, label, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        bg.on('pointerdown', onClick);
        return bg;
    }

    delveDeeper ()
    {
        if (this.isDead)
        {
            this.startFreshRun();
            return;
        }
        this.floor++;
        this.level++;
        this.gold += Phaser.Math.Between(220, 480);
        this.progress = Math.min(1, this.progress + 0.14);
        this.refreshRunText();

        this.tweens.add({ targets: this.hero, x: 290, duration: 120, yoyo: true });
        const pop = this.add.text(this.hero.x, this.hero.y - 130, `FLOOR ${this.floor} (+LVL!)`, {
            font: 'bold 18px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: pop.y - 40, alpha: 0, duration: 750, onComplete: () => pop.destroy() });
    }

    triggerPermadeath ()
    {
        if (this.isDead)
        {
            return;
        }
        this.isDead = true;

        //  Boss lunges and eliminates the hero permanently
        this.tweens.add({ targets: this.boss, x: 465, duration: 140, yoyo: true });
        this.cameras.main.shake(220, 0.012);
        this.deathSparks.explode(30, this.hero.x + 40, this.groundY - 60);

        this.hero.setVisible(false);
        this.tombLabel.setText(`R.I.P.\nRUN #${this.runNumber}`);
        this.tombstone.setPosition(this.hero.x + 55, this.groundY).setVisible(true).setScale(0.4);
        this.tweens.add({ targets: this.tombstone, scale: 1, duration: 280, ease: 'Back.easeOut' });

        this.erasedBanner.setVisible(true).setScale(1.2);
        this.tweens.add({ targets: this.erasedBanner, scale: 1, duration: 300, ease: 'Power2' });

        //  Record fallen run in graveyard
        this.fallenHistory.push(`Run #${this.runNumber} (Fl. ${this.floor})`);
        if (this.fallenHistory.length > 3)
        {
            this.fallenHistory.shift();
        }
        this.graveText.setText(`GRAVEYARD:  ${this.fallenHistory.join('  •  ')}`);

        //  Visibly drain all accumulated progress to ZERO (erased forever)
        this.tweens.add({
            targets: this,
            progress: 0,
            gold: 0,
            duration: 1250,
            ease: 'Quad.easeIn',
            onUpdate: () =>
            {
                this.runHeaderText
                    .setText(`RUN #${this.runNumber} WIPED   |   LVL 0   |   FLOOR 0   |   GOLD ${Math.floor(this.gold)}`)
                    .setColor('#f87171');
            },
            onComplete: () =>
            {
                this.runHeaderText.setText(`RUN #${this.runNumber} PERMANENTLY ERASED — ALL PROGRESS LOST`);
                if (this.autoDemo)
                {
                    this.time.delayedCall(2100, () =>
                    {
                        if (this.autoDemo)
                        {
                            this.startFreshRun();
                        }
                    });
                }
            }
        });
    }

    startFreshRun ()
    {
        this.isDead = false;
        this.runNumber++;
        this.level = 1;
        this.floor = 1;
        this.gold = 0;
        this.progress = 0.12;
        this.tombstone.setVisible(false);
        this.erasedBanner.setVisible(false);
        this.hero.setVisible(true).setAlpha(0);
        this.tweens.add({ targets: this.hero, alpha: 1, duration: 300 });
        this.refreshRunText();

        if (this.autoDemo)
        {
            this.time.delayedCall(900, () =>
            {
                if (this.autoDemo && !this.isDead)
                {
                    this.delveDeeper();
                }
            });
            this.time.delayedCall(1700, () =>
            {
                if (this.autoDemo && !this.isDead)
                {
                    this.delveDeeper();
                }
            });
            this.time.delayedCall(2500, () =>
            {
                if (this.autoDemo && !this.isDead)
                {
                    this.triggerPermadeath();
                }
            });
        }
    }

    refreshRunText ()
    {
        this.runHeaderText
            .setText(`RUN #${this.runNumber}   |   LEVEL ${this.level}   |   FLOOR ${this.floor}   |   GOLD ${Math.floor(this.gold).toLocaleString()}`)
            .setColor('#fde047');
    }

    update ()
    {
        //  Draw Run Progress Bar (drains red to empty on permadeath)
        this.progressGfx.clear();
        this.progressGfx.fillStyle(0x1e293b, 1);
        this.progressGfx.fillRoundedRect(105, 122, 590, 20, 6);

        const fillW = Math.max(0, 584 * this.progress);
        if (fillW > 0)
        {
            this.progressGfx.fillStyle(this.isDead ? 0xef4444 : 0x38bdf8, 1);
            this.progressGfx.fillRoundedRect(108, 125, fillW, 14, 4);
        }
        this.progressGfx.lineStyle(1.5, 0x475569, 1);
        this.progressGfx.strokeRoundedRect(105, 122, 590, 20, 6);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a0f14',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
