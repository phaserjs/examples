class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/grass.jpg');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setDisplaySize(800, 600);

        //  Draw tall grass encounter zones across the overworld
        const gfx = this.add.graphics();
        this.grassZones = [
            new Phaser.Geom.Rectangle(40, 128, 250, 360),
            new Phaser.Geom.Rectangle(320, 110, 440, 170),
            new Phaser.Geom.Rectangle(330, 330, 430, 170)
        ];

        for (const z of this.grassZones)
        {
            gfx.fillStyle(0x14532d, 0.55);
            gfx.fillRoundedRect(z.x, z.y, z.width, z.height, 14);
            gfx.lineStyle(2, 0x22c55e, 0.6);
            gfx.strokeRoundedRect(z.x, z.y, z.width, z.height, 14);

            //  Grass tufts
            gfx.fillStyle(0x16a34a, 0.9);
            for (let gx = z.x + 18; gx < z.right - 14; gx += 32)
            {
                for (let gy = z.y + 20; gy < z.bottom - 14; gy += 30)
                {
                    gfx.fillTriangle(gx - 6, gy + 8, gx, gy - 8, gx + 2, gy + 8);
                    gfx.fillTriangle(gx + 1, gy + 8, gx + 7, gy - 6, gx + 10, gy + 8);
                }
            }
        }

        this.add.text(400, 26, 'Random Encounters', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Top HUD: step danger bar + wins counter
        this.add.rectangle(195, 76, 330, 40, 0x0f172a, 0.9).setStrokeStyle(2, 0x22c55e);
        this.statusText = this.add.text(44, 76, 'TALL GRASS  |  18% chance / step', {
            font: 'bold 13px Arial',
            fill: '#86efac'
        }).setOrigin(0, 0.5);

        this.add.rectangle(655, 76, 210, 40, 0x0f172a, 0.9).setStrokeStyle(2, 0xfacc15);
        this.wins = 1;
        this.winsText = this.add.text(655, 76, 'BATTLES WON: 1', {
            font: 'bold 14px Arial',
            fill: '#fde047'
        }).setOrigin(0.5);

        //  Knight animations
        this.anims.create({
            key: 'hero-idle',
            frames: this.anims.generateFrameNames('knight', { prefix: 'idle/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 8,
            repeat: -1
        });
        this.anims.create({
            key: 'hero-run',
            frames: this.anims.generateFrameNames('knight', { prefix: 'run/frame', start: 0, end: 7, zeroPad: 4 }),
            frameRate: 12,
            repeat: -1
        });

        this.player = this.add.sprite(155, 316, 'knight', 'run/frame0000').setScale(2.3).play('hero-run');
        this.alertMark = this.add.text(155, 232, '!', {
            font: 'bold 42px Arial',
            fill: '#facc15',
            stroke: '#7f1d1d',
            strokeThickness: 7
        }).setOrigin(0.5).setVisible(false);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            lifespan: 450,
            speed: { min: 70, max: 190 },
            scale: { start: 0.42, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Classic JRPG encounter battle popup (positioned right-of-center so tall grass remains visible)
        this.inBattle = false;
        this.battleBox = this.add.container(495, 316).setDepth(20).setVisible(false);

        const bgPanel = this.add.rectangle(0, 0, 456, 310, 0x0f172a, 0.96).setStrokeStyle(4, 0xf8fafc);
        const innerLine = this.add.rectangle(0, 0, 442, 296).setStrokeStyle(2, 0x38bdf8);
        this.battleTitle = this.add.text(0, -124, 'A WILD GOBLIN APPEARED!', {
            font: 'bold 18px Arial',
            fill: '#fde047'
        }).setOrigin(0.5);

        const arenaBg = this.add.rectangle(0, -16, 404, 152, 0x1e293b, 0.9).setStrokeStyle(1.5, 0x475569);
        this.battleHero = this.add.sprite(-126, 26, 'knight', 'idle/frame0000').setScale(2.1).play('hero-idle');
        this.battleEnemy = this.add.sprite(108, 6, 'monsters', 'goblin').setScale(0.68);

        this.enemyHpBg = this.add.rectangle(108, -76, 126, 12, 0x334155);
        this.enemyHpFill = this.add.rectangle(45, -76, 126, 12, 0xef4444).setOrigin(0, 0.5);

        const fightBtn = this.add.rectangle(-98, 102, 174, 44, 0xdc2626)
            .setStrokeStyle(2, 0xfca5a5)
            .setInteractive({ useHandCursor: true });
        const fightTxt = this.add.text(-98, 102, 'FIGHT (SPACE)', { font: 'bold 15px Arial', fill: '#ffffff' }).setOrigin(0.5);

        const runBtn = this.add.rectangle(98, 102, 174, 44, 0x2563eb)
            .setStrokeStyle(2, 0x93c5fd)
            .setInteractive({ useHandCursor: true });
        const runTxt = this.add.text(98, 102, 'RUN (ESC)', { font: 'bold 15px Arial', fill: '#ffffff' }).setOrigin(0.5);

        this.battleBox.add([
            bgPanel, innerLine, this.battleTitle, arenaBg,
            this.battleHero, this.battleEnemy, this.enemyHpBg, this.enemyHpFill,
            fightBtn, fightTxt, runBtn, runTxt
        ]);

        fightBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.resolveBattle(true);
        });
        runBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.resolveBattle(false);
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');
        this.stepAccum = 0;
        this.autoDemo = true;
        this.demoDir = 1;

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            if (this.inBattle)
            {
                this.resolveBattle(true);
            }
        });
        this.input.keyboard.on('keydown-ESC', () =>
        {
            this.autoDemo = false;
            if (this.inBattle)
            {
                this.resolveBattle(false);
            }
        });

        this.add.rectangle(400, 566, 760, 30, 0x0f172a, 0.85);
        this.add.text(400, 566, 'ARROW KEYS / WASD to explore tall grass (18% encounter roll per step)  |  Click FIGHT or RUN', {
            font: '14px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);

        //  Open first encounter immediately (no flash) so both tall grass + wild battle shine right away
        this.triggerEncounter('hobgoblin', true);
    }

    update (time, delta)
    {
        if (this.inBattle)
        {
            return;
        }

        let vx = 0;
        let vy = 0;

        if (this.cursors.left.isDown || this.wasd.A.isDown) { vx = -1; this.autoDemo = false; }
        else if (this.cursors.right.isDown || this.wasd.D.isDown) { vx = 1; this.autoDemo = false; }
        if (this.cursors.up.isDown || this.wasd.W.isDown) { vy = -1; this.autoDemo = false; }
        else if (this.cursors.down.isDown || this.wasd.S.isDown) { vy = 1; this.autoDemo = false; }

        if (this.autoDemo)
        {
            vy = this.demoDir;
            if (this.player.y > 430) { this.demoDir = -1; }
            if (this.player.y < 180) { this.demoDir = 1; }
        }

        const speed = 170 * (delta / 1000);
        if (vx !== 0 || vy !== 0)
        {
            this.player.x = Phaser.Math.Clamp(this.player.x + vx * speed, 60, 740);
            this.player.y = Phaser.Math.Clamp(this.player.y + vy * speed, 130, 485);
            if (vx !== 0) { this.player.setFlipX(vx < 0); }
            if (this.player.anims.currentAnim.key !== 'hero-run') { this.player.play('hero-run'); }

            const inGrass = this.grassZones.some((z) => z.contains(this.player.x, this.player.y));
            this.statusText.setText(inGrass ? 'IN TALL GRASS  |  18% chance / step' : 'SAFE PATH  |  0% encounter chance');
            this.statusText.setFill(inGrass ? '#86efac' : '#94a3b8');

            if (inGrass)
            {
                this.stepAccum += Math.hypot(vx * speed, vy * speed);
                if (this.stepAccum >= 46)
                {
                    this.stepAccum = 0;
                    if (Phaser.Math.RND.frac() < 0.18)
                    {
                        this.triggerEncounter();
                    }
                }
            }
        }
        else if (this.player.anims.currentAnim.key !== 'hero-idle')
        {
            this.player.play('hero-idle');
        }
    }

    triggerEncounter (forcedEnemy, instant)
    {
        this.inBattle = true;
        this.player.play('hero-idle');
        this.alertMark.setPosition(this.player.x, this.player.y - 78).setVisible(true);

        const pool = [ 'goblin', 'hobgoblin', 'slime', 'frogman', 'giantspider' ];
        const enemyKey = forcedEnemy || Phaser.Math.RND.pick(pool);

        if (!instant)
        {
            this.cameras.main.flash(180, 255, 255, 255);
        }
        this.battleEnemy.setFrame(enemyKey).setAlpha(1).setScale(0.68);
        this.enemyHpFill.width = 126;
        this.battleTitle.setText(`A WILD ${enemyKey.toUpperCase()} APPEARED!`);

        this.battleBox.setVisible(true).setScale(instant ? 1 : 0.85);
        if (!instant)
        {
            this.tweens.add({
                targets: this.battleBox,
                scale: 1,
                duration: 200,
                ease: 'Back.easeOut'
            });
        }

        if (this.autoDemo)
        {
            this.time.delayedCall(2500, () =>
            {
                if (this.autoDemo && this.inBattle)
                {
                    this.resolveBattle(true);
                }
            });
        }
    }

    resolveBattle (didFight)
    {
        if (!this.inBattle)
        {
            return;
        }

        if (didFight)
        {
            this.enemyHpFill.width = 0;
            this.battleEnemy.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
            this.sparks.explode(18, 603, 322);
            this.wins++;
            this.winsText.setText(`BATTLES WON: ${this.wins}`);
            this.battleTitle.setText('VICTORY! BACK TO EXPLORING...');
        }
        else
        {
            this.battleTitle.setText('GOT AWAY SAFELY!');
        }

        this.time.delayedCall(520, () =>
        {
            this.battleEnemy.clearTint();
            this.battleBox.setVisible(false);
            this.alertMark.setVisible(false);
            this.inBattle = false;
            this.stepAccum = 0;
        });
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
