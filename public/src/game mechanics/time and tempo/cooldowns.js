class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky2.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('darkui', 'assets/ui/dark-ui.png', 'assets/ui/dark-ui.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 462, 800, 276, 0x0b1120, 0.88);
        this.add.rectangle(400, 326, 800, 4, 0x334155);

        //  Title
        this.add.text(400, 26, 'Cooldowns', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Arena combatants: Hero Mage vs Training Stone Golem
        this.mage = this.add.image(195, 224, 'monsters', 'hero-mage').setScale(0.75);
        this.golem = this.add.image(605, 220, 'monsters', 'stonegolem').setScale(0.8);

        //  Golem HP bar
        this.golemHp = 100;
        this.add.text(605, 76, 'TRAINING GOLEM', { font: 'bold 13px Arial', fill: '#fca5a5', stroke: '#000000', strokeThickness: 3 }).setOrigin(0.5);
        this.add.image(605, 96, 'darkui', 'track-empty').setDisplaySize(170, 14);
        this.hpBar = this.add.image(520, 96, 'darkui', 'track-red').setOrigin(0, 0.5).setDisplaySize(170, 14);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow', 'blue', 'green', 'white' ],
            speed: { min: 55, max: 165 },
            lifespan: 460,
            scale: { start: 0.28, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Four MOBA / RPG ability slots with distinct cooldown durations
        const defs = [
            { key: '1', name: 'Fireball', cd: 2.2, icon: 'Match3_Icon_02', color: 0xf97316, flare: 'red', dmg: 18 },
            { key: '2', name: 'Frost Nova', cd: 4.5, icon: 'Match3_Icon_09', color: 0x38bdf8, flare: 'blue', dmg: 26 },
            { key: '3', name: 'Arcane Heal', cd: 6.0, icon: 'Match3_Icon_16', color: 0x4ade80, flare: 'green', dmg: 0 },
            { key: '4', name: 'Meteor', cd: 9.0, icon: 'Match3_Icon_24', color: 0xfacc15, flare: 'yellow', dmg: 45 }
        ];

        this.abilities = [];
        this.sweepGfx = this.add.graphics().setDepth(10);

        for (let i = 0; i < defs.length; i++)
        {
            const d = defs[i];
            const x = 160 + i * 160;
            const y = 442;

            const card = this.add.rectangle(x, y, 108, 108, 0x1e293b, 0.96)
                .setStrokeStyle(3, d.color)
                .setInteractive({ useHandCursor: true });

            const icon = this.add.image(x, y, 'match3', d.icon).setDisplaySize(56, 56);
            this.add.rectangle(x - 36, y - 36, 24, 22, 0x0f172a).setStrokeStyle(1, 0x94a3b8).setDepth(11);
            this.add.text(x - 36, y - 36, d.key, { font: 'bold 13px Arial', fill: '#f8fafc' }).setOrigin(0.5).setDepth(12);

            const nameTxt = this.add.text(x, y - 70, d.name, { font: 'bold 14px Arial', fill: '#f1f5f9' }).setOrigin(0.5);
            const cdText = this.add.text(x, y + 4, '', {
                font: 'bold 28px Arial',
                fill: '#ffffff',
                stroke: '#000000',
                strokeThickness: 5
            }).setOrigin(0.5).setDepth(12);

            const statusTxt = this.add.text(x, y + 70, 'READY', {
                font: 'bold 13px Arial',
                fill: '#4ade80'
            }).setOrigin(0.5);

            const slot = { ...d, x, y, card, icon, nameTxt, cdText, statusTxt, remaining: 0 };
            this.abilities.push(slot);

            card.on('pointerdown', () => this.castAbility(i));
            this.input.keyboard.on(`keydown-${d.key}`, () => this.castAbility(i));
        }

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.9).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'Press Keys 1–4 or Click Any Ability Slot  |  Radial Sweep Shows Remaining Cooldown Before Next Cast', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        //  Pre-populate lively mid-cooldown states & cast Fireball at 350ms for crisp demo
        this.abilities[1].remaining = 3.1;
        this.abilities[3].remaining = 6.9;
        this.time.delayedCall(350, () => this.castAbility(0));
    }

    castAbility (idx)
    {
        const ab = this.abilities[idx];
        if (ab.remaining > 0)
        {
            //  Shake slot & notify player it is still cooling down
            this.tweens.add({ targets: ab.card, x: ab.x + 6, duration: 45, yoyo: true, repeat: 2, onComplete: () => { ab.card.x = ab.x; } });
            const warn = this.add.text(ab.x, ab.y - 68, `COOLDOWN ${ab.remaining.toFixed(1)}s`, {
                font: 'bold 13px Arial',
                fill: '#f87171',
                stroke: '#000000',
                strokeThickness: 3
            }).setOrigin(0.5);
            this.tweens.add({ targets: warn, y: warn.y - 22, alpha: 0, duration: 600, onComplete: () => warn.destroy() });
            return;
        }

        ab.remaining = ab.cd;

        //  Expanding activation ring around the slot
        const ring = this.add.circle(ab.x, ab.y, 50, ab.color, 0).setStrokeStyle(4, ab.color).setDepth(11);
        this.tweens.add({ targets: ring, scale: 1.5, alpha: 0, duration: 380, onComplete: () => ring.destroy() });

        //  Spell visual in the battle arena
        this.tweens.add({ targets: this.mage, x: 222, duration: 100, yoyo: true });

        if (ab.dmg > 0)
        {
            const bolt = this.add.image(240, 210, 'flares', ab.flare).setScale(0.55).setBlendMode('ADD');
            this.tweens.add({
                targets: bolt,
                x: this.golem.x - 36,
                y: this.golem.y - 6,
                duration: 240,
                ease: 'Cubic.easeIn',
                onComplete: () =>
                {
                    bolt.destroy();
                    this.sparks.setConfig({ frame: [ ab.flare, 'white' ] });
                    this.sparks.explode(14, this.golem.x - 38, this.golem.y - 6);
                    this.golem.setTint(ab.color).setTintMode(Phaser.TintModes.FILL);
                    this.time.delayedCall(120, () => this.golem.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));

                    this.golemHp = this.golemHp - ab.dmg;
                    if (this.golemHp <= 0)
                    {
                        this.golemHp = 100;
                    }
                    this.hpBar.setDisplaySize(Math.max(4, 170 * (this.golemHp / 100)), 14);

                    const pop = this.add.text(this.golem.x - 20, this.golem.y - 84, `-${ab.dmg}  ${ab.name.toUpperCase()}!`, {
                        font: 'bold 18px Arial',
                        fill: '#fde047',
                        stroke: '#000000',
                        strokeThickness: 4
                    }).setOrigin(0.5);
                    this.tweens.add({ targets: pop, y: pop.y - 34, alpha: 0, duration: 850, onComplete: () => pop.destroy() });
                }
            });
        }
        else
        {
            this.sparks.setConfig({ frame: [ 'green', 'white' ] });
            this.sparks.explode(20, this.mage.x, this.mage.y - 15);
            const pop = this.add.text(this.mage.x, this.mage.y - 78, '+35 HEAL!', {
                font: 'bold 19px Arial',
                fill: '#4ade80',
                stroke: '#000000',
                strokeThickness: 4
            }).setOrigin(0.5);
            this.tweens.add({ targets: pop, y: pop.y - 36, alpha: 0, duration: 800, onComplete: () => pop.destroy() });
        }
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const g = this.sweepGfx;
        g.clear();

        for (const ab of this.abilities)
        {
            if (ab.remaining > 0)
            {
                ab.remaining = Math.max(0, ab.remaining - dt);
                const pct = ab.remaining / ab.cd;

                //  Radial dark cooldown pie wipe sweeping clockwise to 0
                g.fillStyle(0x020617, 0.72);
                g.slice(ab.x, ab.y, 51, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2, false);
                g.fillPath();

                g.lineStyle(3, 0x64748b, 0.9);
                g.strokeRect(ab.x - 54, ab.y - 54, 108, 108);

                ab.icon.setAlpha(0.45);
                ab.cdText.setText(`${ab.remaining.toFixed(1)}s`);
                ab.statusTxt.setText(`CD ${ab.cd}s`).setColor('#94a3b8');
                ab.card.setStrokeStyle(3, 0x475569);

                if (ab.remaining === 0)
                {
                    const readyRing = this.add.circle(ab.x, ab.y, 48, 0x4ade80, 0).setStrokeStyle(3, 0x4ade80).setDepth(11);
                    this.tweens.add({ targets: readyRing, scale: 1.35, alpha: 0, duration: 350, onComplete: () => readyRing.destroy() });
                }
            }
            else
            {
                ab.icon.setAlpha(1);
                ab.cdText.setText('');
                ab.statusTxt.setText('READY').setColor('#4ade80');
                ab.card.setStrokeStyle(3, ab.color);
            }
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
