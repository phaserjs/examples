class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 476, 800, 248, 0x0f172a, 0.94);
        this.add.rectangle(400, 352, 800, 3, 0x38bdf8);

        this.add.text(400, 26, 'Active Time Battle (ATB)', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Boss on right with its own continuous ATB timer
        this.boss = this.add.image(625, 338, 'monsters', 'icegolem').setOrigin(0.5, 1).setScale(0.84).setFlipX(true);
        this.bossHp = 300;
        this.bossAtb = 45;
        this.bossHpText = this.add.text(625, 92, 'ICE GOLEM  300 HP', {
            font: 'bold 16px Arial',
            fill: '#bae6fd',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow', 'white' ],
            lifespan: 380,
            speed: { min: 90, max: 240 },
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Three party members with distinct Speed stats (Rogue starts READY! while others fill)
        const defs = [
            { name: 'ROGUE', keyHint: '1', frame: 'assassin', x: 145, y: 338, scale: 0.95, spd: 34, atb: 100, dmg: 22 },
            { name: 'WARRIOR', keyHint: '2', frame: 'hero-warrior', x: 255, y: 338, scale: 0.85, spd: 24, atb: 64, dmg: 32 },
            { name: 'MAGE', keyHint: '3', frame: 'hero-mage', x: 365, y: 338, scale: 0.80, spd: 18, atb: 30, dmg: 44 }
        ];

        this.hudGfx = this.add.graphics();
        this.autoDemo = true;

        this.party = defs.map((d, i) =>
        {
            const sprite = this.add.image(d.x, d.y, 'monsters', d.frame).setOrigin(0.5, 1).setScale(d.scale);
            const rowY = 388 + i * 52;

            this.add.text(58, rowY, `${d.name}  (SPD ${d.spd})`, {
                font: 'bold 15px Arial',
                fill: '#e2e8f0'
            }).setOrigin(0, 0.5);

            const statusTxt = this.add.text(508, rowY, 'CHARGING...', {
                font: 'bold 14px Arial',
                fill: '#94a3b8'
            }).setOrigin(0.5);

            const btn = this.add.rectangle(665, rowY, 152, 36, 0x334155, 0.95)
                .setStrokeStyle(2, 0x64748b)
                .setInteractive({ useHandCursor: true });
            const btnTxt = this.add.text(665, rowY, `[${d.keyHint}] WAIT`, {
                font: 'bold 13px Arial',
                fill: '#94a3b8'
            }).setOrigin(0.5);

            const unit = { ...d, sprite, rowY, statusTxt, btn, btnTxt, readyWait: 0 };
            btn.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.triggerHeroAction(i);
            });
            return unit;
        });

        this.input.keyboard.on('keydown-ONE', () => { this.autoDemo = false; this.triggerHeroAction(0); });
        this.input.keyboard.on('keydown-TWO', () => { this.autoDemo = false; this.triggerHeroAction(1); });
        this.input.keyboard.on('keydown-THREE', () => { this.autoDemo = false; this.triggerHeroAction(2); });

        this.add.text(400, 572, 'Press 1 / 2 / 3 or Click READY! buttons as each hero\'s ATB gauge fills (Boss ATB fills simultaneously!)', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);
    }

    triggerHeroAction (i)
    {
        const u = this.party[i];
        if (u.atb < 100)
        {
            return;
        }
        u.atb = 0;
        u.readyWait = 0;

        this.tweens.add({ targets: u.sprite, x: u.x + 48, duration: 110, yoyo: true, ease: 'Power2' });
        this.sparks.explode(18, this.boss.x - 30, 230);
        this.boss.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
        this.time.delayedCall(120, () => this.boss.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));

        this.bossHp -= u.dmg;
        if (this.bossHp <= 0)
        {
            this.bossHp = 300;
        }
        this.bossHpText.setText(`ICE GOLEM  ${this.bossHp} HP`);

        const pop = this.add.text(this.boss.x, 165, `${u.name} -${u.dmg}!`, {
            font: 'bold 22px Arial',
            fill: '#4ade80',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: 120, alpha: 0, duration: 700, onComplete: () => pop.destroy() });
    }

    bossAttack ()
    {
        this.bossAtb = 0;
        const victim = Phaser.Utils.Array.GetRandom(this.party);
        this.tweens.add({ targets: this.boss, x: 585, duration: 110, yoyo: true });
        victim.sprite.setTint(0xff4444).setTintMode(Phaser.TintModes.FILL);
        this.time.delayedCall(150, () => victim.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));

        const pop = this.add.text(victim.x, 225, 'BOSS HIT -15!', {
            font: 'bold 18px Arial',
            fill: '#f87171',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: 185, alpha: 0, duration: 700, onComplete: () => pop.destroy() });
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        this.hudGfx.clear();

        //  Boss ATB timer ticks continuously in real-time
        this.bossAtb = Math.min(100, this.bossAtb + 19 * dt);
        if (this.bossAtb >= 100)
        {
            this.bossAttack();
        }

        //  Draw Boss ATB bar below boss title
        this.hudGfx.fillStyle(0x0f172a, 0.9);
        this.hudGfx.fillRoundedRect(540, 108, 170, 12, 4);
        this.hudGfx.fillStyle(0xef4444, 1);
        this.hudGfx.fillRoundedRect(542, 110, 166 * (this.bossAtb / 100), 8, 3);

        //  Update and draw each party member's ATB bar
        this.party.forEach((u, i) =>
        {
            if (u.atb < 100)
            {
                u.atb = Math.min(100, u.atb + u.spd * dt);
            }
            else if (this.autoDemo)
            {
                //  Wait ~900ms while glowing READY! so viewer clearly sees ready state before auto-firing
                u.readyWait += delta;
                if (u.readyWait >= 950)
                {
                    this.triggerHeroAction(i);
                }
            }

            const ready = u.atb >= 100;
            const bx = 235;
            const by = u.rowY - 11;
            const bw = 205;

            this.hudGfx.fillStyle(0x1e293b, 1);
            this.hudGfx.fillRoundedRect(bx, by, bw, 22, 5);
            this.hudGfx.lineStyle(2, ready ? 0x4ade80 : 0x475569, 1);
            this.hudGfx.strokeRoundedRect(bx, by, bw, 22, 5);

            this.hudGfx.fillStyle(ready ? 0x22c55e : 0x3b82f6, 1);
            this.hudGfx.fillRoundedRect(bx + 3, by + 3, (bw - 6) * (u.atb / 100), 16, 4);

            u.statusTxt.setText(ready ? 'READY!' : `${Math.floor(u.atb)}%`).setColor(ready ? '#4ade80' : '#94a3b8');
            u.btn.setFillStyle(ready ? 0x16a34a : 0x334155, 0.95);
            u.btn.setStrokeStyle(2, ready ? 0x86efac : 0x475569);
            u.btnTxt.setText(ready ? `[${u.keyHint}] ATTACK!` : `[${u.keyHint}] WAIT`).setColor(ready ? '#ffffff' : '#64748b');

            if (ready)
            {
                u.sprite.y = u.y - Math.abs(Math.sin(time * 0.008)) * 8;
            }
            else
            {
                u.sprite.y = u.y;
            }
        });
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
