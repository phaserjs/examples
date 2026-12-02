class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/skies/sky4.png');
        this.load.image('mountains', 'assets/skies/mountains-tile.png');
        this.load.spritesheet('player', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('crate', 'assets/sprites/crate32.png');
        this.load.image('platform', 'assets/sprites/platform.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.image('slime', 'assets/sprites/slime.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.levelWidth = 1920;
        this.finishX = 1790;
        this.stageIdx = 0;
        this.starsGot = 0;
        this.manual = false;
        this.clearing = false;

        this.stages = [
            { id: '1-1', name: 'Sunlit Meadow', skyTint: 0xffffff, mtnTint: 0x7cb88b, groundColor: 0x4d7c3f },
            { id: '1-2', name: 'Sunset Ridge', skyTint: 0xffb4a2, mtnTint: 0xb56576, groundColor: 0x8d5524 },
            { id: '1-3', name: 'Twilight Run', skyTint: 0x6b7fd7, mtnTint: 0x3b4270, groundColor: 0x3e4c5e }
        ];

        this.sky = this.add.image(400, 300, 'sky').setScrollFactor(0);
        this.mountains = this.add.tileSprite(400, 355, 800, 307, 'mountains').setScrollFactor(0);

        this.physics.world.setBounds(0, 0, this.levelWidth, 600);
        this.cameras.main.setBounds(0, 0, this.levelWidth, 600);

        this.levelGroup = this.add.group();
        this.obstacles = this.physics.add.staticGroup();
        this.stars = this.physics.add.staticGroup();

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({
                key: 'dude-left',
                frames: this.anims.generateFrameNumbers('player', { start: 0, end: 3 }),
                frameRate: 10,
                repeat: -1
            });
            this.anims.create({
                key: 'dude-turn',
                frames: [ { key: 'player', frame: 4 } ],
                frameRate: 20
            });
            this.anims.create({
                key: 'dude-right',
                frames: this.anims.generateFrameNumbers('player', { start: 5, end: 8 }),
                frameRate: 10,
                repeat: -1
            });
        }

        this.player = this.physics.add.sprite(160, 390, 'player', 4).setScale(1.15).setDepth(8);
        this.player.body.setSize(22, 42).setOffset(5, 6);
        this.player.setCollideWorldBounds(true);
        this.clearTimer = null;

        this.physics.add.collider(this.player, this.obstacles);
        this.physics.add.overlap(this.player, this.stars, (p, star) =>
        {
            this.sparkles.explode(10, star.x, star.y);
            star.destroy();
            this.starsGot++;
            this.updateHud();
        });

        this.sparkles = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green', 'white' ],
            speed: { min: 40, max: 140 },
            scale: { start: 0.4, end: 0 },
            lifespan: 500,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(12);

        this.cameras.main.startFollow(this.player, true, 0.12, 0.12);

        //  Header & stage switcher
        this.add.text(400, 26, 'Linear Levels', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#102136',
            strokeThickness: 5
        }).setOrigin(0.5).setScrollFactor(0).setDepth(20);

        this.stageHud = this.add.text(400, 62, '', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#ffd166',
            backgroundColor: '#0e1726dd',
            padding: { x: 12, y: 4 }
        }).setOrigin(0.5).setScrollFactor(0).setDepth(20);

        const nextBtn = this.add.text(772, 26, 'Next Stage ▶', {
            fontFamily: 'Arial',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#2563eb',
            padding: { x: 10, y: 5 }
        }).setOrigin(1, 0.5).setScrollFactor(0).setDepth(20).setInteractive({ useHandCursor: true });

        nextBtn.on('pointerdown', () => this.loadStage((this.stageIdx + 1) % this.stages.length));

        //  Linear route progress bar (Start -> Finish Flag)
        this.add.rectangle(400, 526, 680, 32, 0x0e1726, 0.85)
            .setStrokeStyle(2, 0x38bdf8).setScrollFactor(0).setDepth(19);
        this.add.text(80, 526, 'START', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#94a3b8'
        }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(20);
        this.add.text(720, 526, '⚑ GOAL', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#4ade80'
        }).setOrigin(1, 0.5).setScrollFactor(0).setDepth(20);

        this.barGfx = this.add.graphics().setScrollFactor(0).setDepth(20);
        this.runnerDot = this.add.circle(135, 526, 7, 0xffd166).setScrollFactor(0).setDepth(21);

        this.banner = this.add.text(400, 140, '', {
            fontFamily: 'Arial',
            fontSize: '28px',
            fontStyle: 'bold',
            color: '#4ade80',
            stroke: '#0b1320',
            strokeThickness: 6
        }).setOrigin(0.5).setScrollFactor(0).setDepth(22).setAlpha(0);

        this.add.text(400, 572, 'Arrows / Space to run & jump to the finish flag  |  Click Next Stage to skip', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setScrollFactor(0).setDepth(20);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.loadStage(0);
    }

    loadStage (idx)
    {
        if (this.clearTimer)
        {
            this.clearTimer.remove();
            this.clearTimer = null;
        }
        this.stageIdx = idx;
        this.clearing = false;
        this.banner.setAlpha(0);
        this.tweens.killAll();
        this.levelGroup.clear(true, true);
        this.obstacles.clear(true, true);
        this.stars.clear(true, true);

        const st = this.stages[idx];
        this.sky.setTint(st.skyTint);
        this.mountains.setTint(st.mtnTint);

        //  Ground strip extending cleanly to bottom edge of canvas
        const gnd = this.add.rectangle(this.levelWidth / 2, 522, this.levelWidth, 160, st.groundColor);
        const top = this.add.rectangle(this.levelWidth / 2, 444, this.levelWidth, 10, 0x86efac);
        this.levelGroup.addMultiple([ gnd, top ]);
        this.physics.add.existing(gnd, true);
        this.obstacles.add(gnd);

        //  Designed obstacle blocks, platforms & star arcs along the linear route
        const blockXs = [ 340, 560, 780, 1020, 1260, 1490 ];
        for (let i = 0; i < blockXs.length; i++)
        {
            const bx = blockXs[i];
            const stack = (i + idx) % 2 === 0 ? 1 : 2;
            for (let s = 0; s < stack; s++)
            {
                const c = this.obstacles.create(bx, 424 - s * 34, 'crate');
                c.refreshBody();
            }
            const star = this.stars.create(bx, 338 - stack * 24, 'star').setScale(0.32);
            star.refreshBody();

            if (i % 2 === 1)
            {
                const plat = this.obstacles.create(bx + 115, 340, 'platform');
                plat.refreshBody();
                const s2 = this.stars.create(bx + 115, 300, 'star').setScale(0.32);
                s2.refreshBody();
            }
        }

        //  Decorative patrolling slimes along the course
        for (const sx of [ 670, 1140, 1610 ])
        {
            const slime = this.add.image(sx, 424, 'slime').setScale(0.8);
            this.tweens.add({ targets: slime, x: sx + 48, duration: 900, yoyo: true, repeat: -1 });
            this.levelGroup.add(slime);
        }

        //  Finish Flagpole at end of the stage
        const pole = this.add.rectangle(this.finishX, 340, 8, 200, 0xe2e8f0).setDepth(4);
        const finial = this.add.circle(this.finishX, 240, 9, 0xffd166).setDepth(5);
        const flag = this.add.triangle(this.finishX + 34, 266, 0, 0, 62, 18, 0, 36, 0x4ade80).setDepth(5);
        this.levelGroup.addMultiple([ pole, finial, flag ]);

        this.player.setPosition(140, 385).setVelocity(0, 0);
        this.player.anims.play('dude-turn', true);
        this.updateHud();
    }

    updateHud ()
    {
        const st = this.stages[this.stageIdx];
        this.stageHud.setText(`STAGE ${st.id}: ${st.name}  |  ★ ${this.starsGot}`);
    }

    update ()
    {
        this.mountains.tilePositionX = this.cameras.main.scrollX * 0.35;

        if (!this.clearing)
        {
            if (this.cursors.left.isDown || this.cursors.right.isDown || this.cursors.up.isDown || this.cursors.space.isDown)
            {
                this.manual = true;
            }

            if (this.manual)
            {
                if (this.cursors.left.isDown)
                {
                    this.player.setVelocityX(-230);
                    this.player.anims.play('dude-left', true);
                }
                else if (this.cursors.right.isDown)
                {
                    this.player.setVelocityX(230);
                    this.player.anims.play('dude-right', true);
                }
                else
                {
                    this.player.setVelocityX(0);
                    this.player.anims.play('dude-turn', true);
                }

                if ((this.cursors.up.isDown || this.cursors.space.isDown) && this.player.body.touching.down)
                {
                    this.player.setVelocityY(-460);
                }
            }
            else
            {
                //  Auto-demo: brisk linear run jumping over blocks cleanly
                this.player.setVelocityX(245);
                this.player.anims.play('dude-right', true);
                if (this.player.body.touching.down)
                {
                    for (const ob of this.obstacles.children)
                    {
                        if (ob.y < 450 && ob.x > this.player.x && ob.x - this.player.x < 82)
                        {
                            this.player.setVelocityY(-460);
                            break;
                        }
                    }
                }
            }

            if (this.player.x >= this.finishX - 18)
            {
                this.clearing = true;
                this.player.setVelocity(0, 0);
                this.player.anims.play('dude-turn', true);
                this.sparkles.explode(24, this.finishX, 270);
                this.banner.setText(`STAGE ${this.stages[this.stageIdx].id} CLEAR!`).setAlpha(1);
                this.clearTimer = this.time.delayedCall(1200, () => this.loadStage((this.stageIdx + 1) % this.stages.length));
            }
        }

        //  Draw linear route progress track
        const pct = Phaser.Math.Clamp((this.player.x - 140) / (this.finishX - 140), 0, 1);
        const startX = 135;
        const endX = 655;
        const curX = Phaser.Math.Linear(startX, endX, pct);

        this.barGfx.clear();
        this.barGfx.lineStyle(4, 0x334155, 1);
        this.barGfx.lineBetween(startX, 526, endX, 526);
        this.barGfx.lineStyle(4, 0x4ade80, 1);
        this.barGfx.lineBetween(startX, 526, curX, 526);
        this.runnerDot.setPosition(curX, 526);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1d3557',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 1050 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
