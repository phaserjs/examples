class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/skies/sky1.png');
        this.load.image('ocean', 'assets/skies/underwater1.png');
        this.load.spritesheet('dude', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.image('crate', 'assets/sprites/crate.png');
    }

    create ()
    {
        this.waterline = 152;

        //  Sky above surface + underwater backdrop below
        this.add.image(400, 300, 'ocean');
        this.add.image(400, 76, 'sky').setDisplaySize(800, this.waterline);

        //  Seabed floor & scattered underwater rocks
        this.add.rectangle(400, 560, 800, 80, 0x102a43, 0.9);
        this.add.image(155, 505, 'crate').setScale(0.95).setTint(0x3b6e8c);
        this.add.image(640, 505, 'crate').setScale(1.05).setTint(0x3b6e8c);

        //  Collectible deep-sea pearls/gems
        this.gems = [];
        const gemCoords = [ [ 260, 390 ], [ 460, 445 ], [ 625, 340 ], [ 365, 295 ] ];
        for (const [ gx, gy ] of gemCoords)
        {
            const g = this.add.image(gx, gy, 'diamond').setScale(1.1);
            this.tweens.add({
                targets: g,
                y: gy - 10,
                duration: 1200,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });
            this.gems.push(g);
        }

        //  Animated surface waves + rising bubble rings
        this.waterGfx = this.add.graphics().setDepth(6);
        this.bubbles = [];
        for (let i = 0; i < 6; i++)
        {
            this.bubbles.push({
                x: 240 + i * 16,
                y: 320 - i * 24,
                r: 3 + (i % 3) * 1.8,
                vy: 55 + (i % 3) * 15
            });
        }

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({
                key: 'dude-left',
                frames: this.anims.generateFrameNumbers('dude', { start: 0, end: 3 }),
                frameRate: 10,
                repeat: -1
            });
            this.anims.create({
                key: 'dude-turn',
                frames: [ { key: 'dude', frame: 4 } ],
                frameRate: 20
            });
            this.anims.create({
                key: 'dude-right',
                frames: this.anims.generateFrameNumbers('dude', { start: 5, end: 8 }),
                frameRate: 10,
                repeat: -1
            });
        }

        //  Swimmer with buoyant low-gravity water physics
        this.player = this.physics.add.sprite(245, 330, 'dude', 4).setScale(1.15).setDepth(5);
        this.player.setCollideWorldBounds(true);
        this.player.setDrag(150, 140);
        this.player.setMaxVelocity(210, 210);
        this.player.body.setGravityY(95);
        this.player.anims.play('dude-right', true);
        this.facing = 1;
        this.surfacing = false;

        //  Header & Oxygen / Air Meter HUD
        this.add.text(400, 26, 'Swimming', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#041c32',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(10);

        this.add.rectangle(645, 72, 260, 38, 0x061a2e, 0.85).setStrokeStyle(2, 0x4cc9f0).setDepth(10);
        this.airLabel = this.add.text(530, 72, 'AIR:', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#8ce8ff'
        }).setOrigin(0, 0.5).setDepth(10);
        this.add.rectangle(578, 72, 180, 14, 0x16324f).setOrigin(0, 0.5).setDepth(10);
        this.airBar = this.add.rectangle(578, 72, 150, 14, 0x4cc9f0).setOrigin(0, 0.5).setDepth(10);

        this.modeBadge = this.add.text(165, 72, 'UNDERWATER (FLOATY)', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#8ce8ff',
            backgroundColor: '#061a2ecc',
            padding: { x: 10, y: 5 }
        }).setOrigin(0.5).setDepth(10);

        this.add.text(400, 566, 'ARROW KEYS / WASD to swim  •  SPACE / Click to stroke upward  •  Surface above waves to refill Air!', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);

        //  State & controls
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.air = 86;
        this.manual = false;
        this.bubbleTimer = 0;
        this.demoDir = 1;

        this.input.keyboard.on('keydown', () =>
        {
            this.manual = true;
        });

        this.input.on('pointerdown', (p) =>
        {
            this.manual = true;
            const ang = Math.atan2(p.y - this.player.y, p.x - this.player.x);
            const vx = Math.cos(ang) * 190;
            this.player.setVelocity(vx, Math.sin(ang) * 190);
            if (Math.abs(vx) > 15)
            {
                this.facing = vx < 0 ? -1 : 1;
                this.player.anims.play(vx < 0 ? 'dude-left' : 'dude-right', true);
            }
            this.spawnBubble(this.player.x, this.player.y - 10);
        });
    }

    spawnBubble (x, y)
    {
        this.bubbles.push({
            x: x + Phaser.Math.Between(-8, 8),
            y,
            r: Phaser.Math.FloatBetween(3, 6.5),
            vy: Phaser.Math.FloatBetween(55, 95)
        });
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const underwater = this.player.y > this.waterline + 8;

        //  Switch physics smoothly between air and water!
        if (underwater)
        {
            this.player.body.setGravityY(85);
            this.player.setDrag(150, 140);
            this.air = Math.max(0, this.air - 9.5 * dt);
            this.modeBadge.setText('UNDERWATER (FLOATY + DRAG)').setColor('#8ce8ff');
        }
        else
        {
            this.player.body.setGravityY(520);
            this.player.setDrag(30, 10);
            this.air = Math.min(100, this.air + 55 * dt);
            this.modeBadge.setText('AT SURFACE — REFILLING AIR!').setColor('#66ffaa');
        }

        if (!this.manual)
        {
            //  Auto-demo: glides through the ocean bobbing rhythmically, surfacing when air drops low
            if (this.air < 26)
            {
                this.surfacing = true;
            }
            else if (this.air >= 95)
            {
                this.surfacing = false;
            }

            if (this.surfacing)
            {
                this.player.setVelocityY(-140);
            }
            else
            {
                const targetY = 335 + Math.sin(time * 0.0028) * 65;
                this.player.setVelocityY((targetY - this.player.y) * 2.1);
            }
            this.player.setVelocityX(135 * this.demoDir);
            this.facing = this.demoDir;
            this.player.anims.play(this.demoDir < 0 ? 'dude-left' : 'dude-right', true);

            if (this.player.x > 690) this.demoDir = -1;
            if (this.player.x < 110) this.demoDir = 1;
        }
        else
        {
            const accel = underwater ? 360 : 280;
            let ax = 0;
            let ay = 0;
            if (this.cursors.left.isDown || this.wasd.A.isDown)
            {
                ax = -accel;
                this.facing = -1;
                this.player.anims.play('dude-left', true);
            }
            else if (this.cursors.right.isDown || this.wasd.D.isDown)
            {
                ax = accel;
                this.facing = 1;
                this.player.anims.play('dude-right', true);
            }
            else if (Math.abs(this.player.body.velocity.x) < 25)
            {
                this.player.anims.play('dude-turn');
            }
            if (this.cursors.up.isDown || this.wasd.W.isDown) ay = -accel;
            else if (this.cursors.down.isDown || this.wasd.S.isDown) ay = accel;
            this.player.setAcceleration(ax, ay);

            if (Phaser.Input.Keyboard.JustDown(this.spaceKey) && underwater)
            {
                this.player.setVelocityY(-185);
                this.spawnBubble(this.player.x, this.player.y - 12);
                this.spawnBubble(this.player.x + 6, this.player.y - 6);
            }
        }

        //  Gentle swim tilt angle
        this.player.setAngle(Phaser.Math.Clamp(this.player.body.velocity.x * 0.08, -16, 16));

        //  Keep above seabed
        if (this.player.y > 494)
        {
            this.player.y = 494;
            if (this.player.body.velocity.y > 0)
            {
                this.player.setVelocityY(0);
            }
        }

        //  Emit rising bubbles periodically underwater
        if (underwater)
        {
            this.bubbleTimer += delta;
            if (this.bubbleTimer > 220)
            {
                this.bubbleTimer = 0;
                this.spawnBubble(this.player.x + this.facing * 8, this.player.y - 12);
            }
        }

        //  Collect gems on touch
        for (const g of this.gems)
        {
            if (g.visible && Phaser.Math.Distance.Between(this.player.x, this.player.y, g.x, g.y) < 34)
            {
                g.setVisible(false);
                this.time.delayedCall(2500, () => g.setVisible(true));
            }
        }

        //  Update oxygen HUD
        this.airBar.width = 180 * (this.air / 100);
        const lowAir = this.air < 30;
        this.airBar.setFillStyle(lowAir ? 0xff595e : 0x4cc9f0);
        this.airLabel.setColor(lowAir ? '#ff7b7b' : '#8ce8ff');

        //  Draw translucent water overlay, wavy surface crest, and rising bubble rings
        const wg = this.waterGfx;
        wg.clear();
        wg.fillStyle(0x0ea5e9, 0.16);
        wg.fillRect(0, this.waterline, 800, 600 - this.waterline);

        wg.lineStyle(3.5, 0x7dd3fc, 0.95);
        wg.beginPath();
        for (let x = 0; x <= 800; x += 20)
        {
            const wy = this.waterline + Math.sin(x * 0.025 + time * 0.004) * 5;
            if (x === 0) wg.moveTo(x, wy);
            else wg.lineTo(x, wy);
        }
        wg.strokePath();

        //  Update & draw bubbles
        for (let i = this.bubbles.length - 1; i >= 0; i--)
        {
            const b = this.bubbles[i];
            b.y -= b.vy * dt;
            b.x += Math.sin(time * 0.006 + i) * 18 * dt;
            if (b.y <= this.waterline)
            {
                this.bubbles.splice(i, 1);
                continue;
            }
            wg.lineStyle(2, 0xbaf2ff, 0.85);
            wg.strokeCircle(b.x, b.y, b.r);
            wg.fillStyle(0xffffff, 0.65);
            wg.fillCircle(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.25);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#041c32',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 }
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);
