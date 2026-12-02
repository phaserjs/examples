class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/starfield.png');
        this.load.image('ship', 'assets/sprites/shmup-ship.png');
        this.load.image('baddie', 'assets/sprites/space-baddie.png');
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.image('bullet', 'assets/sprites/bullet.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.stars = this.add.tileSprite(400, 300, 800, 600, 'bg');

        this.add.text(400, 26, 'Escalating Difficulty', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Speed / Threat escalation HUD bar at top
        this.add.rectangle(400, 74, 720, 44, 0x0f172a, 0.88).setStrokeStyle(2, 0x334155);
        this.waveText = this.add.text(60, 74, '', { font: 'bold 16px Arial', fill: '#f8fafc' }).setOrigin(0, 0.5);
        this.speedText = this.add.text(516, 74, '', { font: 'bold 16px Arial', fill: '#f87171' }).setOrigin(1, 0.5);
        this.barGfx = this.add.graphics();

        const boostBtn = this.add.rectangle(692, 74, 118, 28, 0xdc2626)
            .setStrokeStyle(2, 0xfca5a5)
            .setInteractive({ useHandCursor: true });
        this.add.text(692, 74, '+RAMP SPEED', { font: 'bold 12px Arial', fill: '#ffffff' }).setOrigin(0.5);
        boostBtn.on('pointerdown', () =>
        {
            this.speedMult = Math.min(5.0, this.speedMult + 0.65);
        });

        this.ship = this.add.image(400, 498, 'ship').setScale(2.1);
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow', 'white' ],
            lifespan: 340,
            speed: { min: 70, max: 180 },
            scale: { start: 0.35, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Start mid-ramp (2.2x) so thumbnails immediately show intense escalating speed!
        this.wave = 2;
        this.speedMult = 2.2;
        this.dir = 1;
        this.invaders = [];
        this.bullets = [];
        this.fireCd = 0;
        this.autoPilot = true;

        this.spawnFormation(142);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoPilot = false;
            this.fireBullet();
        });

        this.add.text(400, 568, 'Arrows to Move & SPACE to Shoot (or click +RAMP SPEED) — enemies accelerate endlessly each wave!', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);
    }

    spawnFormation (startY)
    {
        this.invaders.forEach((inv) => inv.destroy());
        this.invaders = [];

        for (let r = 0; r < 3; r++)
        {
            for (let c = 0; c < 8; c++)
            {
                const key = r === 0 ? 'ufo' : 'baddie';
                const inv = this.add.image(160 + c * 68, startY + r * 48, key).setScale(r === 0 ? 1.8 : 2.2);
                inv.setTint(r === 0 ? 0xf87171 : (r === 1 ? 0xfacc15 : 0x38bdf8));
                this.invaders.push(inv);
            }
        }
    }

    fireBullet ()
    {
        if (this.fireCd > 0)
        {
            return;
        }
        this.fireCd = 190;
        const b = this.add.image(this.ship.x, this.ship.y - 24, 'bullet').setScale(1.8).setTint(0x4ade80);
        this.bullets.push(b);
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        this.fireCd = Math.max(0, this.fireCd - delta);

        //  Difficulty ramps relentlessly over time
        this.speedMult = Math.min(5.0, this.speedMult + 0.16 * dt);
        this.stars.tilePositionY -= 45 * this.speedMult * dt;

        //  Player movement or auto-pilot
        if (this.cursors.left.isDown || this.cursors.right.isDown)
        {
            this.autoPilot = false;
        }
        if (this.autoPilot)
        {
            this.ship.x = 400 + Math.sin(time * 0.0022 * this.speedMult) * 260;
            this.fireBullet();
        }
        else if (this.cursors.left.isDown)
        {
            this.ship.x = Math.max(48, this.ship.x - 320 * dt);
        }
        else if (this.cursors.right.isDown)
        {
            this.ship.x = Math.min(752, this.ship.x + 320 * dt);
        }

        //  March invader formation faster as speedMult climbs
        const vx = this.dir * 58 * this.speedMult * dt;
        let hitEdge = false;
        let lowestY = 0;
        for (const inv of this.invaders)
        {
            inv.x += vx;
            if (inv.x < 56 || inv.x > 744)
            {
                hitEdge = true;
            }
            if (inv.y > lowestY)
            {
                lowestY = inv.y;
            }
        }

        if (hitEdge)
        {
            this.dir *= -1;
            const drop = 14 + this.speedMult * 3;
            for (const inv of this.invaders)
            {
                inv.y += drop;
            }
        }

        //  Reset wave if cleared or breached bottom
        if (this.invaders.length === 0)
        {
            this.wave++;
            this.speedMult = Math.min(5.0, this.speedMult + 0.35);
            this.spawnFormation(128);
        }
        else if (lowestY > 455)
        {
            this.sparks.explode(28, this.ship.x, this.ship.y);
            this.wave = 1;
            this.speedMult = 1.2;
            this.spawnFormation(128);
        }

        //  Update bullets & collisions
        for (let i = this.bullets.length - 1; i >= 0; i--)
        {
            const b = this.bullets[i];
            b.y -= 520 * dt;
            let hit = false;
            for (let j = this.invaders.length - 1; j >= 0; j--)
            {
                const inv = this.invaders[j];
                if (Phaser.Math.Distance.Between(b.x, b.y, inv.x, inv.y) < 26)
                {
                    this.sparks.explode(10, inv.x, inv.y);
                    inv.destroy();
                    this.invaders.splice(j, 1);
                    hit = true;
                    break;
                }
            }
            if (hit || b.y < 96)
            {
                b.destroy();
                this.bullets.splice(i, 1);
            }
        }

        //  Redraw Threat / Speed meter
        const ratio = Phaser.Math.Clamp((this.speedMult - 1) / 4, 0, 1);
        const barCol = ratio < 0.4 ? 0x22c55e : (ratio < 0.72 ? 0xf59e0b : 0xef4444);
        this.waveText.setText(`WAVE ${this.wave}   •   FOES: ${this.invaders.length}`);
        this.speedText.setText(`SPEED ${this.speedMult.toFixed(1)}x`).setColor(ratio > 0.7 ? '#f87171' : '#fde047');

        this.barGfx.clear();
        this.barGfx.fillStyle(0x1e293b, 1);
        this.barGfx.fillRoundedRect(250, 65, 160, 18, 5);
        this.barGfx.fillStyle(barCol, 1);
        this.barGfx.fillRoundedRect(252, 67, Math.max(8, 156 * ratio), 14, 4);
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
