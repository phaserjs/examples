class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.image('ship', 'assets/sprites/thrust_ship.png');
        this.load.image('orb', 'assets/sprites/orb-red.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Boss Patterns', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Boss at top center
        this.boss = this.add.image(400, 152, 'monsters', 'magmagolem').setScale(0.58);
        this.boss.enableFilters();
        this.boss.filters.external.addGlow(0xf97316, 4, 0, 1, false, 10);

        this.player = this.add.image(400, 488, 'ship').setScale(1.65);

        this.fxGfx = this.add.graphics();
        this.bullets = [];

        this.phases = [ 'PHASE 1: SPREAD FAN', 'PHASE 2: LASER SWEEP', 'PHASE 3: BULLET SPIRAL' ];
        this.phase = 0;
        this.phaseTime = 0;
        this.phaseDuration = 3400;
        this.fireAccum = 0;
        this.spiralAngle = 0;
        this.autoDemo = true;

        this.phaseLabel = this.add.text(400, 62, this.phases[0], {
            font: 'bold 17px Arial',
            fill: '#facc15',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Clickable phase selector pills
        this.phaseBtns = [];
        [ '[1] SPREAD', '[2] LASER', '[3] SPIRAL' ].forEach((lbl, i) =>
        {
            const bx = 250 + i * 150;
            const bg = this.add.rectangle(bx, 530, 132, 28, 0x1e293b, 0.92)
                .setStrokeStyle(2, 0x475569)
                .setInteractive({ useHandCursor: true });
            const txt = this.add.text(bx, 530, lbl, { font: 'bold 12px Arial', fill: '#cbd5e1' }).setOrigin(0.5);
            bg.on('pointerdown', () => this.setPhase(i));
            this.phaseBtns.push({ bg, txt });
        });
        this.updatePhaseButtons();

        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.keyboard.on('keydown-ONE', () => this.setPhase(0));
        this.input.keyboard.on('keydown-TWO', () => this.setPhase(1));
        this.input.keyboard.on('keydown-THREE', () => this.setPhase(2));

        this.add.text(400, 572, 'Arrows: Dodge Patterns  |  1 / 2 / 3 or Click Tabs: Preview Spread, Laser Sweep, or Spiral Cycle', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);

        //  Fire an initial spread volley immediately so pattern is unmistakable at ~750ms
        this.fireSpread();
    }

    setPhase (idx)
    {
        this.phase = idx;
        this.phaseTime = 0;
        this.fireAccum = 0;
        this.phaseLabel.setText(this.phases[idx]);
        this.updatePhaseButtons();
    }

    updatePhaseButtons ()
    {
        this.phaseBtns.forEach((b, i) =>
        {
            const active = i === this.phase;
            b.bg.setFillStyle(active ? 0xb45309 : 0x1e293b, 0.95);
            b.bg.setStrokeStyle(2, active ? 0xfacc15 : 0x475569);
            b.txt.setColor(active ? '#ffffff' : '#94a3b8');
        });
    }

    spawnBullet (x, y, vx, vy, tint = 0xffffff)
    {
        const b = this.add.image(x, y, 'orb').setScale(1.1);
        if (tint !== 0xffffff)
        {
            b.setTint(tint);
        }
        this.bullets.push({ sprite: b, vx, vy });
    }

    fireSpread ()
    {
        for (let i = -3; i <= 3; i++)
        {
            const angle = Math.PI / 2 + i * 0.22;
            this.spawnBullet(this.boss.x, this.boss.y + 52, Math.cos(angle) * 260, Math.sin(angle) * 260);
        }
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        this.phaseTime += delta;
        if (this.phaseTime >= this.phaseDuration)
        {
            this.setPhase((this.phase + 1) % 3);
        }

        //  Subtle boss hover
        this.boss.x = 400 + Math.sin(time * 0.002) * 55;

        //  Move player manually or auto-weave
        if (this.cursors.left.isDown || this.cursors.right.isDown)
        {
            this.autoDemo = false;
            if (this.cursors.left.isDown) this.player.x -= 280 * dt;
            if (this.cursors.right.isDown) this.player.x += 280 * dt;
            this.player.x = Phaser.Math.Clamp(this.player.x, 70, 730);
        }
        else if (this.autoDemo)
        {
            this.player.x = 400 + Math.sin(time * 0.0028) * 190;
        }

        this.fxGfx.clear();

        //  Draw phase timer bar under boss label
        const pRatio = 1 - (this.phaseTime / this.phaseDuration);
        this.fxGfx.fillStyle(0x1e293b, 0.85);
        this.fxGfx.fillRect(280, 76, 240, 6);
        this.fxGfx.fillStyle(0xfacc15, 1);
        this.fxGfx.fillRect(280, 76, 240 * pRatio, 6);

        //  Run current boss attack pattern
        if (this.phase === 0)
        {
            //  SPREAD FAN
            this.fireAccum += delta;
            if (this.fireAccum >= 460)
            {
                this.fireAccum = 0;
                this.fireSpread();
            }
        }
        else if (this.phase === 1)
        {
            //  TELEGRAPHED LASER SWEEP
            const p = this.phaseTime / this.phaseDuration;
            const beamAngle = Phaser.Math.Linear(Math.PI * 0.25, Math.PI * 0.75, Phaser.Math.Clamp((p - 0.22) / 0.78, 0, 1));
            const ex = this.boss.x + Math.cos(beamAngle) * 520;
            const ey = this.boss.y + 45 + Math.sin(beamAngle) * 520;

            if (p < 0.22)
            {
                //  Telegraph warning line
                this.fxGfx.lineStyle(3, 0xfacc15, 0.4 + Math.sin(time * 0.04) * 0.35);
                this.fxGfx.lineBetween(this.boss.x, this.boss.y + 45, ex, ey);
            }
            else
            {
                this.fxGfx.lineStyle(24, 0xef4444, 0.45);
                this.fxGfx.lineBetween(this.boss.x, this.boss.y + 45, ex, ey);
                this.fxGfx.lineStyle(8, 0xfef08a, 0.95);
                this.fxGfx.lineBetween(this.boss.x, this.boss.y + 45, ex, ey);
            }
        }
        else if (this.phase === 2)
        {
            //  ROTATING BULLET SPIRAL
            this.fireAccum += delta;
            if (this.fireAccum >= 180)
            {
                this.fireAccum = 0;
                this.spiralAngle += 0.38;
                for (let k = 0; k < 6; k++)
                {
                    const a = this.spiralAngle + (k / 6) * Math.PI * 2;
                    this.spawnBullet(this.boss.x, this.boss.y + 35, Math.cos(a) * 210, Math.sin(a) * 210, 0xf97316);
                }
            }
        }

        //  Move active pattern bullets
        for (let i = this.bullets.length - 1; i >= 0; i--)
        {
            const b = this.bullets[i];
            b.sprite.x += b.vx * dt;
            b.sprite.y += b.vy * dt;

            if (Phaser.Math.Distance.Between(b.sprite.x, b.sprite.y, this.player.x, this.player.y) < 22)
            {
                this.player.setTint(0xff4444).setTintMode(Phaser.TintModes.FILL);
                this.time.delayedCall(120, () => this.player.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
                b.sprite.destroy();
                this.bullets.splice(i, 1);
            }
            else if (b.sprite.x < -30 || b.sprite.x > 830 || b.sprite.y < -30 || b.sprite.y > 540)
            {
                b.sprite.destroy();
                this.bullets.splice(i, 1);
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
