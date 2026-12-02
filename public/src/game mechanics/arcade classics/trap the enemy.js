class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky2.png');
        this.load.spritesheet('player', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('enemy', 'assets/sprites/ghost.png');
        this.load.image('bubble', 'assets/games/bubble-shooter/bubble-blue.png');
        this.load.image('gem', 'assets/sprites/diamond.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.platGfx = this.add.graphics().setDepth(2);
        this.bubbleRingGfx = this.add.graphics().setDepth(7);

        //  Classic Bubble Bobble multi-tier arcade ledges
        this.platforms = this.physics.add.staticGroup();
        const platSpecs = [
            { x: 400, y: 530, w: 740, h: 20 },
            { x: 205, y: 405, w: 280, h: 18 },
            { x: 595, y: 405, w: 280, h: 18 },
            { x: 400, y: 282, w: 320, h: 18 },
            { x: 170, y: 164, w: 200, h: 18 },
            { x: 630, y: 164, w: 200, h: 18 }
        ];
        for (const p of platSpecs)
        {
            const rect = this.add.rectangle(p.x, p.y, p.w, p.h, 0x6366f1).setVisible(false);
            this.physics.add.existing(rect, true);
            this.platforms.add(rect);

            const left = p.x - p.w / 2;
            const top = p.y - p.h / 2;
            this.platGfx.fillStyle(0x4338ca, 1);
            this.platGfx.fillRoundedRect(left, top, p.w, p.h, 6);
            this.platGfx.fillStyle(0x818cf8, 1);
            this.platGfx.fillRoundedRect(left + 2, top + 1, p.w - 4, 6, 3);
            this.platGfx.lineStyle(2, 0xc7d2fe, 0.85);
            this.platGfx.strokeRoundedRect(left, top, p.w, p.h, 6);
        }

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

        this.player = this.physics.add.sprite(195, 488, 'player', 4).setScale(1.0).setDepth(6);
        this.player.body.setSize(22, 42).setOffset(5, 6);
        this.player.setCollideWorldBounds(true);
        this.physics.add.collider(this.player, this.platforms);

        this.bubbles = this.physics.add.group({ allowGravity: false });
        this.loot = this.physics.add.group();
        this.physics.add.collider(this.loot, this.platforms);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow', 'white' ],
            speed: { min: 80, max: 230 },
            scale: { start: 0.48, end: 0 },
            lifespan: 380,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(9);

        this.score = 0;
        this.popped = 0;
        this.facing = 1;
        this.lastBlow = 0;
        this.manualControl = false;

        //  HUD
        this.add.text(400, 26, 'Trap the Enemy', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);

        this.scoreText = this.add.text(24, 22, 'POPPED: 0  •  SCORE: 0', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#facc15', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setDepth(10);

        this.blowBtn = this.add.text(776, 22, 'BLOW BUBBLE [SPACE]', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold',
            color: '#38bdf8', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true });

        this.blowBtn.on('pointerdown', () => this.blowBubble(this.time.now));

        this.add.text(400, 568, 'Arrows / WASD to run & jump  •  Space / Click to blow bubbles  •  Jump into trapped bubbles to POP!', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(10);

        //  Spawn 4 colorful patrolling enemies (one already encased inside a floating bubble!)
        this.enemies = [];
        const enemySpawns = [
            { x: 475, y: 492, tint: 0xf472b6, dir: -1, trapped: false },
            { x: 585, y: 310, tint: 0xfb923c, dir: -1, trapped: true },
            { x: 385, y: 246, tint: 0x4ade80, dir: 1, trapped: false },
            { x: 205, y: 368, tint: 0xfde047, dir: 1, trapped: false }
        ];
        for (const cfg of enemySpawns)
        {
            this.enemies.push(this.createEnemy(cfg.x, cfg.y, cfg.tint, cfg.dir, cfg.trapped));
        }

        //  Pre-fire a mid-flight bubble right toward the ground enemy so action shows at frame 1!
        this.blowBubble(0, 315, 490, 1);

        //  Collect dropped gems for bonus points
        this.physics.add.overlap(this.player, this.loot, (player, gem) =>
        {
            this.sparks.explode(10, gem.x, gem.y);
            gem.destroy();
            this.score += 500;
            this.updateHud();
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.input.on('pointerdown', (p) =>
        {
            if (p.y > 70)
            {
                this.manualControl = true;
                this.blowBubble(this.time.now);
            }
        });
    }

    createEnemy (x, y, tint, dir, startTrapped = false)
    {
        const sp = this.physics.add.sprite(x, y, 'enemy').setScale(0.42).setTint(tint).setDepth(5);
        sp.setCollideWorldBounds(true);
        this.physics.add.collider(sp, this.platforms);

        const tag = this.add.text(x, y - 46, 'TRAPPED — JUMP TO POP!', {
            fontFamily: 'Arial', fontSize: '12px', fontStyle: 'bold',
            color: '#7dd3fc', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(8).setVisible(false);

        const e = { sprite: sp, tag, tint, dir, trapped: false, trapTime: 0, dead: false };
        if (startTrapped)
        {
            this.trapEnemy(e);
            sp.y = 295;
        }
        return e;
    }

    blowBubble (time, x = this.player.x + this.facing * 28, y = this.player.y - 4, dir = this.facing)
    {
        this.lastBlow = time;
        const b = this.bubbles.create(x, y, 'bubble').setScale(0.75).setDepth(6);
        b.setVelocityX(dir * 320);
        b.setData('born', time);
    }

    trapEnemy (e)
    {
        e.trapped = true;
        e.trapTime = 6.5;
        e.sprite.setScale(0.36);
        e.sprite.body.setAllowGravity(false);
        e.sprite.setVelocity(0, 0);
        e.tag.setVisible(true);
    }

    popEnemy (e)
    {
        e.dead = true;
        e.trapped = false;
        e.tag.setVisible(false);
        e.sprite.setVisible(false);
        e.sprite.body.enable = false;

        this.popped++;
        this.score += 1000;
        this.updateHud();
        this.sparks.explode(22, e.sprite.x, e.sprite.y);

        const pop = this.add.text(e.sprite.x, e.sprite.y - 10, 'POP! +1000', {
            fontFamily: 'Arial', fontSize: '18px', fontStyle: 'bold',
            color: '#fde047', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(12);
        this.tweens.add({ targets: pop, y: pop.y - 42, alpha: 0, duration: 800, onComplete: () => pop.destroy() });

        const gem = this.loot.create(e.sprite.x, e.sprite.y, 'gem').setScale(0.95).setBounce(0.45).setDepth(5);
        gem.setVelocity(Phaser.Math.Between(-60, 60), -180);

        this.time.delayedCall(2800, () =>
        {
            e.dead = false;
            e.sprite.body.enable = true;
            e.sprite.body.setAllowGravity(true);
            e.sprite.setScale(0.42).setPosition(Phaser.Math.Between(180, 620), 115).setVisible(true);
        });
    }

    updateHud ()
    {
        this.scoreText.setText(`POPPED: ${this.popped}  •  SCORE: ${this.score}`);
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        const leftDown = this.cursors.left.isDown || this.wasd.A.isDown;
        const rightDown = this.cursors.right.isDown || this.wasd.D.isDown;
        const upDown = this.cursors.up.isDown || this.wasd.W.isDown;

        if (leftDown || rightDown || upDown || this.spaceKey.isDown)
        {
            this.manualControl = true;
        }

        if (this.manualControl)
        {
            const vx = (rightDown ? 260 : 0) - (leftDown ? 260 : 0);
            this.player.setVelocityX(vx);
            if (vx !== 0)
            {
                this.facing = Math.sign(vx);
            }
            if (upDown && this.player.body.touching.down)
            {
                this.player.setVelocityY(-540);
            }
            if (this.spaceKey.isDown && time - this.lastBlow > 320)
            {
                this.blowBubble(time);
            }
        }
        else
        {
            const trapped = this.enemies.find((e) => !e.dead && e.trapped);
            const free = this.enemies.find((e) => !e.dead && !e.trapped);
            const target = trapped && trapped.sprite.y < 380 ? trapped : free || trapped;

            if (target)
            {
                const dx = target.sprite.x - this.player.x;
                if (target.trapped)
                {
                    const vx = Phaser.Math.Clamp(dx * 3, -230, 230);
                    this.player.setVelocityX(vx);
                    if (Math.abs(vx) > 10)
                    {
                        this.facing = Math.sign(vx);
                    }
                    if (target.sprite.y < this.player.y - 35 && this.player.body.touching.down)
                    {
                        this.player.setVelocityY(-550);
                    }
                }
                else
                {
                    this.facing = dx >= 0 ? 1 : -1;
                    const desiredX = target.sprite.x - this.facing * 170;
                    this.player.setVelocityX(Phaser.Math.Clamp((desiredX - this.player.x) * 2.5, -210, 210));
                    if (time - this.lastBlow > 950) this.blowBubble(time);
                }
            }
        }

        const pvx = this.player.body.velocity.x;
        if (pvx < -10)
        {
            this.player.anims.play('dude-left', true);
        }
        else if (pvx > 10)
        {
            this.player.anims.play('dude-right', true);
        }
        else
        {
            this.player.anims.play('dude-turn');
        }

        //  Update flying bubbles
        this.bubbles.children.forEach((b) =>
        {
            const age = time - b.getData('born');
            if (age > 650)
            {
                b.setVelocityX(b.body.velocity.x * 0.94);
                b.setVelocityY(-55);
            }
            if (age > 3400 || b.y < 70)
            {
                b.destroy();
                return;
            }

            for (const e of this.enemies)
            {
                if (!e.dead && !e.trapped && Phaser.Math.Distance.Between(b.x, b.y, e.sprite.x, e.sprite.y) < 34)
                {
                    this.trapEnemy(e);
                    this.sparks.explode(8, e.sprite.x, e.sprite.y);
                    b.destroy();
                    break;
                }
            }
        });

        //  Draw translucent shimmering soap bubbles cleanly around every trapped enemy
        this.bubbleRingGfx.clear();
        for (const e of this.enemies)
        {
            if (e.dead) continue;

            if (e.trapped)
            {
                e.trapTime -= dt;
                e.sprite.y = Math.max(118, e.sprite.y - 32 * dt);
                e.sprite.x += Math.sin(time * 0.005 + e.trapTime) * 22 * dt;
                e.tag.setPosition(e.sprite.x, e.sprite.y - 46);

                const r = 34 + Math.sin(time * 0.01) * 2.5;
                this.bubbleRingGfx.fillStyle(0x38bdf8, 0.24);
                this.bubbleRingGfx.fillCircle(e.sprite.x, e.sprite.y, r);
                this.bubbleRingGfx.lineStyle(3.5, 0x7dd3fc, 0.92);
                this.bubbleRingGfx.strokeCircle(e.sprite.x, e.sprite.y, r);
                //  Glossy bubble highlight arc
                this.bubbleRingGfx.fillStyle(0xffffff, 0.72);
                this.bubbleRingGfx.fillEllipse(e.sprite.x - 12, e.sprite.y - 14, 12, 7);

                if (Phaser.Math.Distance.Between(this.player.x, this.player.y, e.sprite.x, e.sprite.y) < 44)
                {
                    this.popEnemy(e);
                    continue;
                }

                if (e.trapTime <= 0)
                {
                    e.trapped = false;
                    e.tag.setVisible(false);
                    e.sprite.setScale(0.42);
                    e.sprite.body.setAllowGravity(true);
                }
            }
            else
            {
                e.sprite.setVelocityX(e.dir * 85);
                if (e.sprite.x < 90) e.dir = 1;
                if (e.sprite.x > 710) e.dir = -1;
                e.sprite.setFlipX(e.dir < 0);
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#120d2b',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 880 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
