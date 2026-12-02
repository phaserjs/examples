class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.image('bolt', 'assets/sprites/orb-red.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 505, 800, 190, 0x161925, 0.92);
        this.add.rectangle(400, 412, 800, 4, 0x475569);

        this.add.text(400, 28, 'Blocking', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.anims.create({
            key: 'idle',
            frames: this.anims.generateFrameNames('knight', { prefix: 'idle/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 8,
            repeat: -1
        });
        this.anims.create({
            key: 'guard',
            frames: this.anims.generateFrameNames('knight', { prefix: 'guard/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 10,
            repeat: -1
        });
        this.anims.create({
            key: 'hit',
            frames: this.anims.generateFrameNames('knight', { prefix: 'get_hit/frame', start: 0, end: 4, zeroPad: 4 }),
            frameRate: 14,
            repeat: 0
        });

        this.knight = this.add.sprite(220, 412, 'knight', 'guard/frame0000').setOrigin(0.5, 1).setScale(3);
        this.knight.play('guard');

        this.enemy = this.add.image(650, 412, 'monsters', 'imp').setOrigin(0.5, 1).setScale(0.95).setFlipX(true);

        this.shieldGfx = this.add.graphics();
        this.hpGfx = this.add.graphics();

        this.blockSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white' ],
            lifespan: 420,
            speed: { min: 90, max: 240 },
            angle: { min: -70, max: 70 },
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });
        this.hitSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow' ],
            lifespan: 380,
            speed: { min: 80, max: 210 },
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.hp = 100;
        this.blockedCount = 0;
        this.isBlocking = true;
        this.autoDemo = true;
        this.bolts = [];

        this.statusText = this.add.text(400, 96, 'GUARDING — INCOMING DAMAGE BLOCKED', {
            font: 'bold 17px Arial',
            fill: '#38bdf8',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.add.rectangle(220, 158, 210, 48, 0x0f172a, 0.78).setStrokeStyle(1.5, 0x38bdf8, 0.5);
        this.statsText = this.add.text(220, 146, 'HP: 100   |   Blocked: 0', {
            font: 'bold 15px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);

        this.keyShift = this.input.keyboard.addKey('SHIFT');
        this.keySpace = this.input.keyboard.addKey('SPACE');
        this.pointerHeld = false;

        this.input.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.pointerHeld = true;
        });
        this.input.on('pointerup', () =>
        {
            this.pointerHeld = false;
        });
        this.input.keyboard.on('keydown', () =>
        {
            this.autoDemo = false;
        });

        this.add.text(400, 566, 'Hold SPACE / SHIFT / Mouse to raise Shield Guard  |  Release to drop guard and take full damage', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);

        //  Fire an immediate bolt right against the shield (sparks + BLOCKED!) + a second bolt mid-flight
        this.spawnBolt(305);
        this.spawnBolt(525);
        this.time.addEvent({
            delay: 850,
            loop: true,
            callback: () => this.spawnBolt(600)
        });
    }

    spawnBolt (startX)
    {
        const b = this.add.image(startX, 345, 'bolt').setScale(1.65);
        this.bolts.push(b);
    }

    update (time, delta)
    {
        if (this.autoDemo)
        {
            //  Hold guard for first 4.2s (captures shield + block sparks!), then drop briefly to show unguarded hit
            const cycle = (time / 1000) % 5.6;
            this.setBlocking(cycle < 4.2);
        }
        else
        {
            this.setBlocking(this.keyShift.isDown || this.keySpace.isDown || this.pointerHeld);
        }

        //  Move bolts and check collision with shield or knight
        for (let i = this.bolts.length - 1; i >= 0; i--)
        {
            const b = this.bolts[i];
            b.x -= 360 * (delta / 1000);

            const hitX = this.isBlocking ? 286 : 235;
            if (b.x <= hitX)
            {
                if (this.isBlocking)
                {
                    this.blockedCount++;
                    this.blockSparks.explode(18, hitX, b.y);
                    this.tweens.add({ targets: this.knight, x: 212, duration: 60, yoyo: true });
                    this.floatMsg(hitX + 8, b.y - 38, 'BLOCKED! (0 DMG)', '#38bdf8');
                }
                else
                {
                    this.hp = Math.max(0, this.hp - 20);
                    if (this.hp === 0)
                    {
                        this.hp = 100;
                    }
                    this.hitSparks.explode(16, hitX, b.y);
                    this.knight.play('hit', true);
                    this.knight.setTint(0xff4444).setTintMode(Phaser.TintModes.FILL);
                    this.time.delayedCall(150, () => this.knight.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
                    this.floatMsg(hitX, b.y - 45, '-20 HP!', '#f87171');
                }

                this.statsText.setText(`HP: ${this.hp}   |   Blocked: ${this.blockedCount}`);
                b.destroy();
                this.bolts.splice(i, 1);
            }
        }

        //  Draw glowing energy shield barrier when guarding
        this.shieldGfx.clear();
        if (this.isBlocking)
        {
            const pulse = 0.82 + Math.sin(time * 0.012) * 0.18;
            this.shieldGfx.fillStyle(0x0ea5e9, 0.36 * pulse);
            this.shieldGfx.fillRoundedRect(268, 268, 26, 142, 12);
            this.shieldGfx.lineStyle(5, 0x38bdf8, pulse);
            this.shieldGfx.strokeRoundedRect(268, 268, 26, 142, 12);
            this.shieldGfx.lineStyle(3, 0xffffff, 0.9);
            this.shieldGfx.beginPath();
            this.shieldGfx.moveTo(288, 280);
            this.shieldGfx.lineTo(288, 400);
            this.shieldGfx.strokePath();
        }

        //  Draw knight HP bar
        this.hpGfx.clear();
        this.hpGfx.fillStyle(0x0f172a, 0.9);
        this.hpGfx.fillRect(140, 162, 160, 14);
        this.hpGfx.fillStyle(this.hp > 40 ? 0x22c55e : 0xef4444, 1);
        this.hpGfx.fillRect(142, 164, 156 * (this.hp / 100), 10);
    }

    setBlocking (val)
    {
        if (val === this.isBlocking)
        {
            return;
        }
        this.isBlocking = val;
        if (val)
        {
            this.knight.play('guard', true);
            this.statusText.setText('GUARDING — INCOMING DAMAGE BLOCKED').setColor('#38bdf8');
        }
        else
        {
            this.knight.play('idle', true);
            this.statusText.setText('UNGUARDED — VULNERABLE TO ATTACKS').setColor('#f87171');
        }
    }

    floatMsg (x, y, text, color)
    {
        const t = this.add.text(x, y, text, {
            font: 'bold 18px Arial',
            fill: color,
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: t, y: y - 42, alpha: 0, duration: 700, onComplete: () => t.destroy() });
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
