class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky1.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.image('heart', 'assets/sprites/heart.png');
        this.load.image('slime', 'assets/sprites/slime.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 505, 800, 190, 0x132238, 0.94);
        this.add.rectangle(400, 412, 800, 4, 0x38bdf8);

        this.add.text(400, 28, 'Mercy Invincibility', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.hp = 5;
        this.hearts = [];
        for (let i = 0; i < 5; i++)
        {
            this.hearts.push(this.add.image(300 + i * 50, 78, 'heart').setScale(0.32));
        }

        this.hero = this.add.image(320, 412, 'monsters', 'hero-warrior').setOrigin(0.5, 1).setScale(1.0);
        this.mercyTimer = 0;
        this.mercyDuration = 1800;
        this.ignoredHits = 0;
        this.autoDemo = true;

        this.ringGfx = this.add.graphics();
        this.barGfx = this.add.graphics();

        this.statusText = this.add.text(400, 114, 'VULNERABLE', {
            font: 'bold 18px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow' ],
            lifespan: 360,
            speed: { min: 90, max: 210 },
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  A parade of slimes marching across so mercy frames visibly prevent multi-hit cascade!
        this.slimes = [];
        const startXs = [ 370, 510, 650, 790 ];
        startXs.forEach((sx) =>
        {
            const s = this.add.image(sx, 412, 'slime').setOrigin(0.5, 1).setScale(1.35);
            s.ignoredPopped = false;
            this.slimes.push(s);
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.on('pointerdown', (pointer) =>
        {
            this.autoDemo = false;
            this.hero.x = Phaser.Math.Clamp(pointer.x, 90, 710);
        });

        this.add.text(400, 566, 'Left/Right or Click: Move Hero  |  Flashing Mercy i-Frames block cascading hits from overlapping enemies', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    takeDamage ()
    {
        this.hp--;
        if (this.hp <= 0)
        {
            this.hp = 5;
        }
        this.hearts.forEach((h, i) =>
        {
            h.setAlpha(i < this.hp ? 1 : 0.28);
            if (i < this.hp)
            {
                h.clearTint();
            }
            else
            {
                h.setTint(0x334155);
            }
        });

        this.mercyTimer = this.mercyDuration;
        this.sparks.explode(16, this.hero.x, this.hero.y - 60);
        this.tweens.add({ targets: this.hero, y: 392, duration: 90, yoyo: true });

        const pop = this.add.text(this.hero.x, this.hero.y - 145, '-1 HEART!', {
            font: 'bold 22px Arial',
            fill: '#f87171',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: pop.y - 40, alpha: 0, duration: 700, onComplete: () => pop.destroy() });
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        if (this.cursors.left.isDown)
        {
            this.autoDemo = false;
            this.hero.x = Phaser.Math.Clamp(this.hero.x - 240 * dt, 90, 710);
        }
        else if (this.cursors.right.isDown)
        {
            this.autoDemo = false;
            this.hero.x = Phaser.Math.Clamp(this.hero.x + 240 * dt, 90, 710);
        }

        if (this.mercyTimer > 0)
        {
            this.mercyTimer = Math.max(0, this.mercyTimer - delta);
            //  Classic arcade blink during mercy invincibility
            const blink = Math.floor(time / 75) % 2 === 0;
            this.hero.setAlpha(blink ? 0.35 : 0.95);
            if (blink)
            {
                this.hero.setTint(0x93c5fd);
            }
            else
            {
                this.hero.clearTint();
            }
        }
        else
        {
            this.hero.setAlpha(1).clearTint();
        }

        //  Move slimes and check overlap
        this.slimes.forEach((s) =>
        {
            s.x -= 195 * dt;
            s.y = 412 - Math.abs(Math.sin(time * 0.008 + s.x * 0.02)) * 12;

            if (s.x < -40)
            {
                s.x = 840;
                s.ignoredPopped = false;
            }

            if (Math.abs(s.x - this.hero.x) < 46)
            {
                if (this.mercyTimer <= 0)
                {
                    this.takeDamage();
                    s.ignoredPopped = true;
                }
                else if (!s.ignoredPopped)
                {
                    s.ignoredPopped = true;
                    this.ignoredHits++;
                    const pop = this.add.text(s.x, s.y - 68, 'IGNORED (MERCY)', {
                        font: 'bold 14px Arial',
                        fill: '#38bdf8',
                        stroke: '#000000',
                        strokeThickness: 3
                    }).setOrigin(0.5);
                    this.tweens.add({ targets: pop, y: pop.y - 36, alpha: 0, duration: 650, onComplete: () => pop.destroy() });
                }
            }
        });

        //  Draw invulnerability shield ring & countdown bar
        this.ringGfx.clear();
        this.barGfx.clear();
        this.barGfx.fillStyle(0x0f172a, 0.9);
        this.barGfx.fillRoundedRect(250, 138, 300, 16, 5);

        if (this.mercyTimer > 0)
        {
            const ratio = this.mercyTimer / this.mercyDuration;
            this.barGfx.fillStyle(0x38bdf8, 1);
            this.barGfx.fillRoundedRect(253, 141, 294 * ratio, 10, 4);

            this.ringGfx.lineStyle(3, 0x38bdf8, 0.75);
            this.ringGfx.strokeCircle(this.hero.x, this.hero.y - 62, 66);

            this.statusText.setText(`MERCY INVULNERABLE (${(this.mercyTimer / 1000).toFixed(1)}s)`).setColor('#38bdf8');
        }
        else
        {
            this.statusText.setText('VULNERABLE — NEXT CONTACT HURTS').setColor('#fca5a5');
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
