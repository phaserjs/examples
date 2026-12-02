class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.image('bullet-red', 'assets/sprites/orb-red.png');
        this.load.image('bullet-blue', 'assets/sprites/orb-blue.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 505, 800, 190, 0x131722, 0.94);
        this.add.rectangle(400, 412, 800, 4, 0x64748b);

        this.add.text(400, 28, 'Cover', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Player crouches behind crates or peeks over top to fire back
        this.player = this.add.image(195, 412, 'monsters', 'hero-ranger').setOrigin(0.5, 1).setScale(0.92).setDepth(2);

        //  Solid barricade cover (2 stacked crates in front of player)
        this.add.image(272, 380, 'crate').setScale(1.0).setDepth(5);
        this.add.image(272, 316, 'crate').setScale(1.0).setDepth(5);
        this.add.text(272, 430, 'COVER BARRICADE', {
            font: 'bold 13px Arial',
            fill: '#38bdf8'
        }).setOrigin(0.5);

        //  Enemy gunner across the arena
        this.enemy = this.add.image(660, 412, 'monsters', 'ruffian').setOrigin(0.5, 1).setScale(1.4).setFlipX(true);

        this.enemyBullets = [];
        this.playerBullets = [];
        this.peeking = false;
        this.autoDemo = true;
        this.playerFireTimer = 0;
        this.blockedShots = 0;
        this.hitsDealt = 0;

        this.coverSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: 300,
            speed: { min: 70, max: 200 },
            angle: { min: -70, max: 70 },
            scale: { start: 0.38, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });
        this.hitSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white' ],
            lifespan: 360,
            speed: { min: 90, max: 220 },
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.stateBanner = this.add.text(400, 88, 'IN COVER — ENEMY FIRE BLOCKED BY BARRICADE', {
            font: 'bold 18px Arial',
            fill: '#38bdf8',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.statsText = this.add.text(400, 126, 'Blocked by Cover: 0   |   Return Hits: 0', {
            font: 'bold 14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.keySpace = this.input.keyboard.addKey('SPACE');
        this.pointerDown = false;
        this.input.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.pointerDown = true;
        });
        this.input.on('pointerup', () =>
        {
            this.pointerDown = false;
        });
        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
        });

        this.add.text(400, 566, 'Hold SPACE / Mouse to PEEK & FIRE over cover  |  Release to duck safely behind the barricade', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);

        //  Pre-seed enemy suppression stream so shots are actively sparking off cover at ~700-900ms
        this.spawnEnemyShot(390, 336);
        this.spawnEnemyShot(530, 355);
        this.time.addEvent({
            delay: 360,
            loop: true,
            callback: () => this.spawnEnemyShot(615, Phaser.Math.Between(315, 368))
        });
    }

    spawnEnemyShot (x, y)
    {
        const b = this.add.image(x, y, 'bullet-red').setScale(1.1);
        this.enemyBullets.push(b);
    }

    spawnPlayerShot ()
    {
        const b = this.add.image(this.player.x + 48, 256, 'bullet-blue').setScale(1.3);
        this.playerBullets.push(b);
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        if (this.autoDemo)
        {
            //  Cycle between ducking behind cover (0..1.4s, blocks shots) and peeking to return fire (1.4..2.4s)
            const cyc = (time / 1000) % 2.8;
            this.peeking = cyc > 1.4 && cyc < 2.45;
        }
        else
        {
            this.peeking = this.keySpace.isDown || this.pointerDown;
        }

        //  Smoothly transition between crouched cover stance & standing peek stance behind crate
        const targetX = this.peeking ? 218 : 190;
        const targetY = this.peeking ? 352 : 412;
        const targetScaleY = this.peeking ? 0.92 : 0.72;
        this.player.x = Phaser.Math.Linear(this.player.x, targetX, Math.min(1, dt * 12));
        this.player.y = Phaser.Math.Linear(this.player.y, targetY, Math.min(1, dt * 12));
        this.player.scaleY = Phaser.Math.Linear(this.player.scaleY, targetScaleY, Math.min(1, dt * 12));

        if (this.peeking)
        {
            this.stateBanner.setText('PEEKING OVER COVER — RETURNING FIRE! (EXPOSED)').setColor('#facc15');
            this.playerFireTimer += delta;
            if (this.playerFireTimer >= 260)
            {
                this.playerFireTimer = 0;
                this.spawnPlayerShot();
            }
        }
        else
        {
            this.stateBanner.setText('IN COVER — ENEMY SUPPRESSION BLOCKED BY BARRICADE').setColor('#38bdf8');
            this.playerFireTimer = 180;
        }

        //  Move enemy bullets & check cover vs exposed player collision
        for (let i = this.enemyBullets.length - 1; i >= 0; i--)
        {
            const b = this.enemyBullets[i];
            b.x -= 440 * dt;

            //  Hits cover barricade (x ~ 305, y >= 285)
            if (b.x <= 308 && b.y >= 284)
            {
                this.blockedShots++;
                this.coverSparks.explode(10, 308, b.y);
                if (this.blockedShots % 2 === 1)
                {
                    const t = this.add.text(318, b.y - 26, 'BLOCKED', {
                        font: 'bold 13px Arial',
                        fill: '#38bdf8',
                        stroke: '#000000',
                        strokeThickness: 3
                    }).setOrigin(0, 0.5);
                    this.tweens.add({ targets: t, y: t.y - 24, alpha: 0, duration: 480, onComplete: () => t.destroy() });
                }
                b.destroy();
                this.enemyBullets.splice(i, 1);
            }
            else if (b.x < -20)
            {
                b.destroy();
                this.enemyBullets.splice(i, 1);
            }
        }

        //  Move player return-fire bullets
        for (let i = this.playerBullets.length - 1; i >= 0; i--)
        {
            const b = this.playerBullets[i];
            b.x += 580 * dt;
            b.y += 95 * dt;

            if (b.x >= this.enemy.x - 35)
            {
                this.hitsDealt++;
                this.hitSparks.explode(14, this.enemy.x - 20, b.y);
                this.enemy.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
                this.time.delayedCall(100, () => this.enemy.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
                b.destroy();
                this.playerBullets.splice(i, 1);
            }
            else if (b.x > 820)
            {
                b.destroy();
                this.playerBullets.splice(i, 1);
            }
        }

        this.statsText.setText(`Blocked by Cover: ${this.blockedShots}   |   Return Hits: ${this.hitsDealt}`);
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
