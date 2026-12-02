class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky2.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.image('heart', 'assets/sprites/heart.png');
        this.load.image('orb', 'assets/sprites/orb-red.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 505, 800, 190, 0x161428, 0.92);
        this.add.rectangle(400, 412, 800, 4, 0x6366f1);

        this.add.text(400, 28, 'Hit Points & Damage', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.maxHp = 100;
        this.hp = 100;
        this.displayHp = 100;
        this.autoDemo = true;
        this.bolts = [];

        //  5 Heart icons representing 20 HP each
        this.hearts = [];
        for (let i = 0; i < 5; i++)
        {
            const h = this.add.image(280 + i * 60, 86, 'heart').setScale(0.36);
            this.hearts.push(h);
        }

        this.barGfx = this.add.graphics();
        this.hpText = this.add.text(400, 146, '100 / 100 HP', {
            font: 'bold 17px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.hero = this.add.image(270, 412, 'monsters', 'hero-warrior').setOrigin(0.5, 1).setScale(1.15);
        this.enemy = this.add.image(620, 412, 'monsters', 'gnoll').setOrigin(0.5, 1).setScale(1.15).setFlipX(true);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow' ],
            lifespan: 400,
            speed: { min: 90, max: 230 },
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Interactive buttons
        this.makeButton(250, 470, 'TAKE HIT (-20)', 0xdc2626, () =>
        {
            this.autoDemo = false;
            this.fireBolt();
        });
        this.makeButton(430, 470, 'HEAL (+20)', 0x16a34a, () =>
        {
            this.autoDemo = false;
            this.changeHp(20);
        });
        this.makeButton(590, 470, 'RESET', 0x334155, () =>
        {
            this.autoDemo = false;
            this.revive();
        });

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            this.fireBolt();
        });
        this.input.keyboard.on('keydown-H', () =>
        {
            this.autoDemo = false;
            this.changeHp(20);
        });

        this.add.text(400, 566, 'SPACE or Click Buttons: Deal -20 Damage, Heal +20, or Reset  |  At 0 HP the hero is KO\'d', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        //  Start with 1 hit already landed & a second bolt arriving right around ~700ms
        this.changeHp(-20, true);
        this.fireBolt(460);
        this.time.addEvent({
            delay: 1150,
            loop: true,
            callback: () =>
            {
                if (this.autoDemo)
                {
                    if (this.hp <= 0)
                    {
                        this.revive();
                    }
                    else
                    {
                        this.fireBolt();
                    }
                }
            }
        });
    }

    makeButton (x, y, label, color, onClick)
    {
        const bg = this.add.rectangle(x, y, 148, 40, color, 0.95)
            .setStrokeStyle(2, 0xffffff, 0.5)
            .setInteractive({ useHandCursor: true });
        this.add.text(x, y, label, { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
        bg.on('pointerdown', onClick);
        bg.on('pointerover', () => bg.setScale(1.04));
        bg.on('pointerout', () => bg.setScale(1));
    }

    fireBolt (startX = 575)
    {
        const b = this.add.image(startX, 340, 'orb').setScale(1.7);
        this.bolts.push(b);
    }

    changeHp (delta, silent = false)
    {
        if (this.hp <= 0 && delta < 0)
        {
            return;
        }
        this.hp = Phaser.Math.Clamp(this.hp + delta, 0, this.maxHp);
        this.hpText.setText(this.hp > 0 ? `${this.hp} / ${this.maxHp} HP` : '0 / 100 HP — DEFEATED (KO!)');

        //  Update hearts
        const fullHearts = Math.ceil(this.hp / 20);
        this.hearts.forEach((h, i) =>
        {
            if (i < fullHearts)
            {
                h.clearTint().setAlpha(1).setScale(0.36);
            }
            else
            {
                h.setTint(0x334155).setAlpha(0.45).setScale(0.3);
            }
        });

        if (silent)
        {
            this.displayHp = this.hp;
            return;
        }

        if (delta < 0)
        {
            this.sparks.explode(16, this.hero.x + 15, this.hero.y - 75);
            this.hero.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
            this.time.delayedCall(120, () =>
            {
                if (this.hp > 0)
                {
                    this.hero.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
                }
                else
                {
                    this.hero.setTint(0x64748b).setTintMode(Phaser.TintModes.MULTIPLY);
                    this.tweens.add({ targets: this.hero, angle: -90, y: 428, duration: 280, ease: 'Bounce.easeOut' });
                }
            });
            this.tweens.add({ targets: this.hero, x: 252, duration: 75, yoyo: true });
        }
        else
        {
            this.hero.setAngle(0).setY(412).clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        }

        const pop = this.add.text(this.hero.x, this.hero.y - 155, delta < 0 ? `${delta} HP` : `+${delta} HP`, {
            font: 'bold 26px Arial',
            fill: delta < 0 ? '#f87171' : '#4ade80',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: pop.y - 50, alpha: 0, duration: 700, onComplete: () => pop.destroy() });
    }

    revive ()
    {
        this.hp = this.maxHp;
        this.displayHp = this.maxHp;
        this.hero.setAngle(0).setY(412).clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        this.changeHp(0, true);
    }

    update (time, delta)
    {
        //  Smooth trailing red damage ghost bar
        this.displayHp = Phaser.Math.Linear(this.displayHp, this.hp, Math.min(1, delta * 0.008));

        for (let i = this.bolts.length - 1; i >= 0; i--)
        {
            const b = this.bolts[i];
            b.x -= 320 * (delta / 1000);
            if (b.x <= this.hero.x + 35)
            {
                this.changeHp(-20);
                b.destroy();
                this.bolts.splice(i, 1);
            }
        }

        //  Render HP bar with trailing damage fill
        this.barGfx.clear();
        this.barGfx.fillStyle(0x0f172a, 0.92);
        this.barGfx.fillRoundedRect(230, 122, 340, 22, 6);
        this.barGfx.fillStyle(0xf97316, 0.85);
        this.barGfx.fillRoundedRect(233, 125, 334 * (this.displayHp / this.maxHp), 16, 4);
        const col = this.hp > 50 ? 0x22c55e : (this.hp > 20 ? 0xfacc15 : 0xef4444);
        this.barGfx.fillStyle(col, 1);
        this.barGfx.fillRoundedRect(233, 125, 334 * (this.hp / this.maxHp), 16, 4);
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
