class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('bullet', 'assets/sprites/bullet.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x94a3b8);
        this.add.rectangle(400, 46, 800, 92, 0x090d16, 0.9);
        this.add.rectangle(400, 526, 800, 148, 0x090d16, 0.94);
        this.add.rectangle(400, 93, 800, 3, 0x334155);
        this.add.rectangle(400, 452, 800, 3, 0x334155);

        this.add.text(400, 24, 'Ammo Scarcity', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.statusText = this.add.text(400, 66, 'LOW AMMO: 4 ENEMIES — ONLY 2 BULLETS LEFT!', {
            font: 'bold 16px Arial',
            fill: '#fbbf24',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.lightGfx = this.add.graphics();
        this.ammoGfx = this.add.graphics();

        this.player = this.add.image(112, 275, 'monsters', 'hero-ranger').setScale(0.68);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            lifespan: 360,
            speed: { min: 90, max: 240 },
            scale: { start: 0.42, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Bottom magazine HUD + buttons
        this.ammoLabel = this.add.text(44, 474, 'MAGAZINE: 2 / 6 ROUNDS', {
            font: 'bold 15px Arial',
            fill: '#fde047'
        });

        this.evadedText = this.add.text(320, 496, 'EVADED: 0', {
            font: 'bold 16px Arial',
            fill: '#38bdf8'
        }).setOrigin(0.5);

        const fireBtn = this.add.rectangle(505, 498, 152, 42, 0xd97706)
            .setStrokeStyle(2, 0xfde047)
            .setInteractive({ useHandCursor: true });
        this.add.text(505, 498, 'FIRE [SPACE]', {
            font: 'bold 15px Arial',
            fill: '#ffffff'
        }).setOrigin(0.5);

        const resetBtn = this.add.rectangle(682, 498, 162, 42, 0x334155)
            .setStrokeStyle(2, 0x94a3b8)
            .setInteractive({ useHandCursor: true });
        this.add.text(682, 498, 'SCAVENGE +2 [R]', {
            font: 'bold 14px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);

        this.maxAmmo = 6;
        this.ammo = 3;
        this.evaded = 0;
        this.bullets = [];
        this.enemies = [];
        this.autoDemo = true;
        this.demoTimer = 320;

        this.spawnWave();

        fireBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.fireBullet();
        });
        resetBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.scavengeWave();
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keyW = this.input.keyboard.addKey('W');
        this.keyS = this.input.keyboard.addKey('S');

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            this.fireBullet();
        });
        this.input.keyboard.on('keydown-R', () =>
        {
            this.autoDemo = false;
            this.scavengeWave();
        });
        this.input.keyboard.on('keydown', () =>
        {
            this.autoDemo = false;
        });

        this.add.text(400, 570, 'UP / DOWN (or W / S) to evade monsters  |  SPACE / FIRE to spend scarce ammo  |  R to scavenge 2 rounds', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    spawnWave ()
    {
        this.enemies.forEach((e) => e.destroy());
        this.enemies = [];

        const defs = [
            { frame: 'zombie', x: 430, y: 275, scale: 0.72, spd: 58 },
            { frame: 'skeletalwarrior', x: 545, y: 168, scale: 0.68, spd: 64 },
            { frame: 'ghost', x: 635, y: 382, scale: 0.62, spd: 68 },
            { frame: 'giantspider', x: 740, y: 255, scale: 0.56, spd: 62 }
        ];

        defs.forEach((d) =>
        {
            const e = this.add.image(d.x, d.y, 'monsters', d.frame).setScale(d.scale).setFlipX(true);
            e.spd = d.spd;
            this.enemies.push(e);
        });
    }

    scavengeWave ()
    {
        this.ammo = Math.min(this.maxAmmo, this.ammo + 2);
        this.spawnWave();
        this.floatMsg(this.player.x + 25, this.player.y - 54, '+2 BULLETS FOUND!', '#fde047');
    }

    fireBullet ()
    {
        if (this.ammo <= 0)
        {
            this.floatMsg(this.player.x + 24, this.player.y - 48, '*CLICK* EMPTY!', '#f87171');
            this.tweens.add({ targets: this.player, x: 106, duration: 50, yoyo: true });
            return;
        }

        this.ammo--;
        const b = this.add.image(this.player.x + 36, this.player.y - 4, 'bullet').setAngle(90).setScale(2.1);
        this.bullets.push(b);
        this.sparks.explode(8, this.player.x + 38, this.player.y - 4);
    }

    floatMsg (x, y, text, color)
    {
        const t = this.add.text(x, y, text, {
            font: 'bold 16px Arial',
            fill: color,
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: t, y: y - 36, alpha: 0, duration: 680, onComplete: () => t.destroy() });
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        if (this.autoDemo)
        {
            //  Fire 1 early shot so thumbnail shows scarce 2/6 ammo + sparks, then shoot down to 0 and evade
            this.demoTimer -= delta;
            if (this.ammo > 0 && this.demoTimer <= 0 && this.enemies.length > 0)
            {
                this.fireBullet();
                this.demoTimer = 1150;
            }

            //  Steer vertically away from nearest threat when empty
            const threat = this.enemies[0];
            let targetY = 275;
            if (this.ammo > 0 && threat)
            {
                targetY = threat.y;
            }
            else if (threat)
            {
                targetY = threat.y > 275 ? 160 : 390;
            }
            this.player.y += Phaser.Math.Clamp((targetY - this.player.y) * 3.5, -180, 180) * dt;
        }
        else
        {
            if (this.cursors.up.isDown || this.keyW.isDown)
            {
                this.player.y -= 230 * dt;
            }
            else if (this.cursors.down.isDown || this.keyS.isDown)
            {
                this.player.y += 230 * dt;
            }
        }

        this.player.y = Phaser.Math.Clamp(this.player.y, 148, 398);

        //  Flashlight beam cone
        this.lightGfx.clear();
        this.lightGfx.fillStyle(0xfef08a, 0.14);
        this.lightGfx.fillTriangle(
            this.player.x + 20, this.player.y - 6,
            this.player.x + 360, this.player.y - 105,
            this.player.x + 360, this.player.y + 95
        );

        //  Move bullets and check hits
        for (let i = this.bullets.length - 1; i >= 0; i--)
        {
            const b = this.bullets[i];
            b.x += 580 * dt;

            let hit = false;
            for (let j = this.enemies.length - 1; j >= 0; j--)
            {
                const e = this.enemies[j];
                if (Phaser.Math.Distance.Between(b.x, b.y, e.x, e.y) < 42)
                {
                    this.sparks.explode(18, e.x, e.y);
                    this.floatMsg(e.x, e.y - 34, 'ELIMINATED!', '#fbbf24');
                    e.destroy();
                    this.enemies.splice(j, 1);
                    hit = true;
                    break;
                }
            }

            if (hit || b.x > 820)
            {
                b.destroy();
                this.bullets.splice(i, 1);
            }
        }

        //  Advance enemies toward player
        for (let i = this.enemies.length - 1; i >= 0; i--)
        {
            const e = this.enemies[i];
            e.x -= e.spd * dt;

            if (Phaser.Math.Distance.Between(this.player.x, this.player.y, e.x, e.y) < 44)
            {
                this.player.setTint(0xff4444).setTintMode(Phaser.TintModes.FILL);
                this.time.delayedCall(160, () => this.player.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
                this.floatMsg(this.player.x + 25, this.player.y - 52, 'SCRATCHED!', '#f87171');
                e.x = 770;
                e.y = Phaser.Math.Between(160, 390);
            }
            else if (e.x < 24)
            {
                this.evaded++;
                this.evadedText.setText(`EVADED: ${this.evaded}`);
                this.floatMsg(90, e.y, 'EVADED!', '#38bdf8');
                e.destroy();
                this.enemies.splice(i, 1);
            }
        }

        if (this.enemies.length === 0)
        {
            this.ammo = Math.min(this.maxAmmo, this.ammo + 2);
            this.spawnWave();
        }

        //  Draw 6-round magazine clip
        this.ammoGfx.clear();
        for (let i = 0; i < this.maxAmmo; i++)
        {
            const cx = 56 + i * 32;
            const cy = 516;
            const loaded = i < this.ammo;

            this.ammoGfx.fillStyle(loaded ? 0xfacc15 : 0x1e293b, 1);
            this.ammoGfx.fillRoundedRect(cx - 8, cy - 12, 16, 28, 3);
            this.ammoGfx.fillStyle(loaded ? 0xf97316 : 0x334155, 1);
            this.ammoGfx.fillTriangle(cx - 8, cy - 12, cx, cy - 22, cx + 8, cy - 12);
            this.ammoGfx.lineStyle(2, loaded ? 0xfef08a : 0x475569, 1);
            this.ammoGfx.strokeRoundedRect(cx - 8, cy - 12, 16, 28, 3);
        }

        this.ammoLabel.setText(`MAGAZINE: ${this.ammo} / ${this.maxAmmo} ROUNDS`).setColor(this.ammo === 0 ? '#f87171' : '#fde047');

        if (this.ammo === 0)
        {
            this.statusText.setText('EMPTY — RUN & EVADE! (NO BULLETS LEFT)').setColor('#f87171');
            this.statusText.setAlpha(0.55 + 0.45 * Math.sin(time * 0.015));
        }
        else
        {
            this.statusText.setText(`${this.enemies.length} THREATS APPROACHING — ONLY ${this.ammo} BULLETS LEFT!`).setColor('#fbbf24').setAlpha(1);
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
