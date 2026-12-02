class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('orbRed', 'assets/sprites/orb-red.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('darkui', 'assets/ui/dark-ui.png', 'assets/ui/dark-ui.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.bg = this.add.image(400, 300, 'bg');
        this.bg.enableFilters();
        this.bgMatrix = this.bg.filters.internal.addColorMatrix();

        //  Cool cyan slow-motion vignette tint
        this.slowTint = this.add.rectangle(400, 300, 800, 600, 0x0ea5e9, 0);

        //  Title
        this.add.text(400, 26, 'Bullet Time', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Focus Meter HUD (top-left) using dark-ui tracks
        this.add.rectangle(165, 82, 270, 52, 0x0f172a, 0.88).setStrokeStyle(2, 0x38bdf8);
        this.add.text(44, 64, 'FOCUS METER', { font: 'bold 12px Arial', fill: '#7dd3fc' });
        this.add.image(165, 92, 'darkui', 'track-empty').setDisplaySize(236, 14);
        this.focusBar = this.add.image(47, 92, 'darkui', 'track-aqua').setOrigin(0, 0.5).setDisplaySize(236, 14);

        //  Time scale badge (center-right) + toggle button (far right)
        this.scaleBadge = this.add.text(468, 82, '0.18x  SLOW-MO', {
            font: 'bold 20px Arial',
            fill: '#38bdf8',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.slowBtn = this.add.rectangle(692, 82, 148, 36, 0x0284c7, 0.94)
            .setStrokeStyle(2, 0x7dd3fc)
            .setInteractive({ useHandCursor: true });
        this.slowBtnText = this.add.text(692, 82, 'HOLD SLOW-MO', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);

        this.btnHeld = false;
        this.slowBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.btnHeld = true;
        });
        this.input.on('pointerup', () => { this.btnHeld = false; });

        //  Graphics for luminous bullet trails & hero afterimage rings
        this.trailGfx = this.add.graphics();

        //  Hero dodging on the left + two enemy gunners on the right
        this.hero = this.add.image(180, 315, 'monsters', 'hero-warrior').setScale(0.58);
        this.hero.enableFilters();
        this.hero.filters.external.addGlow(0x38bdf8, 3, 0, 1, false, 8);
        this.afterimages = [];
        for (let i = 0; i < 3; i++)
        {
            const ghost = this.add.image(155 - i * 18, 325 + i * 10, 'monsters', 'hero-warrior')
                .setScale(0.58)
                .setTint(0x38bdf8)
                .setAlpha(0.35 - i * 0.09);
            this.afterimages.push(ghost);
        }

        this.gunners = [
            this.add.image(710, 210, 'monsters', 'scout').setScale(0.56).setFlipX(true),
            this.add.image(710, 415, 'monsters', 'imp').setScale(0.56).setFlipX(true)
        ];

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'blue', 'white' ],
            speed: { min: 60, max: 180 },
            lifespan: 420,
            scale: { start: 0.35, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.9).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'Hold SPACE or SHIFT for Bullet Time (0.18x)  |  ARROWS to Weave Between Slow-Mo Bullets', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.shiftKey = this.input.keyboard.addKey('SHIFT');
        this.input.keyboard.on('keydown', () => { this.autoDemo = false; });

        this.bullets = [];
        this.focus = 72;
        this.fireTimer = 0;
        this.worldScale = 0.18;
        this.autoDemo = true;
        this.demoClock = 0.65;

        //  Pre-populate a dramatic bullet spread mid-air across the arena
        const seeds = [
            { x: 310, y: 245, vx: -360, vy: 28 },
            { x: 375, y: 318, vx: -380, vy: -12 },
            { x: 420, y: 392, vx: -350, vy: -45 },
            { x: 495, y: 225, vx: -390, vy: 50 },
            { x: 540, y: 300, vx: -370, vy: 10 },
            { x: 585, y: 370, vx: -360, vy: -30 },
            { x: 630, y: 265, vx: -385, vy: 20 }
        ];
        for (const s of seeds)
        {
            this.createBullet(s.x, s.y, s.vx, s.vy);
        }
    }

    createBullet (x, y, vx, vy)
    {
        const b = this.add.image(x, y, 'orbRed').setScale(0.9);
        b.vx = vx;
        b.vy = vy;
        b.history = [ { x, y } ];
        this.bullets.push(b);
    }

    fireVolley ()
    {
        for (const gunner of this.gunners)
        {
            const baseAngle = Phaser.Math.Angle.Between(gunner.x, gunner.y, this.hero.x, this.hero.y);
            for (const spread of [ -0.22, 0, 0.22 ])
            {
                const a = baseAngle + spread;
                this.createBullet(gunner.x - 28, gunner.y, Math.cos(a) * 380, Math.sin(a) * 380);
            }
        }
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        this.demoClock += dt;

        //  Determine Bullet Time activation (auto-demo holds slow-mo from 0.15s..2.5s)
        const wantSlow = this.autoDemo
            ? ((this.demoClock % 4.0) > 0.15 && (this.demoClock % 4.0) < 2.6)
            : (this.cursors.space.isDown || this.shiftKey.isDown || this.btnHeld);

        const slowActive = wantSlow && this.focus > 2;
        if (slowActive)
        {
            this.focus = Math.max(0, this.focus - 28 * dt);
        }
        else
        {
            this.focus = Math.min(100, this.focus + 24 * dt);
        }

        //  Smoothly transition time scale (0.18x in Bullet Time vs 1.0x normal)
        const targetScale = slowActive ? 0.18 : 1.0;
        this.worldScale = Phaser.Math.Linear(this.worldScale, targetScale, Math.min(1, dt * 12));
        this.tweens.timeScale = this.worldScale;

        //  Visual slow-mo feedback: desaturated blue tint + glowing focus bar
        const slowBlend = Phaser.Math.Clamp((1 - this.worldScale) / 0.82, 0, 1);
        this.slowTint.setAlpha(slowBlend * 0.24);
        this.bgMatrix.colorMatrix.reset();
        if (slowBlend > 0.05)
        {
            this.bgMatrix.colorMatrix.grayscale(slowBlend * 0.72);
        }

        this.focusBar.setDisplaySize(Math.max(2, 236 * (this.focus / 100)), 14);
        this.scaleBadge.setText(slowActive ? `${this.worldScale.toFixed(2)}x  SLOW-MO` : `${this.worldScale.toFixed(2)}x  NORMAL`)
            .setColor(slowActive ? '#38bdf8' : '#e2e8f0');

        //  Hero retains responsive dodging speed during slow-mo!
        const heroDt = dt * (slowActive ? 0.78 : 1.0);
        if (this.autoDemo)
        {
            this.hero.y = 315 + Math.sin(this.demoClock * 2.6) * 85;
            this.hero.x = 185 + Math.cos(this.demoClock * 1.6) * 35;
        }
        else
        {
            const spd = 280;
            if (this.cursors.left.isDown)
            {
                this.hero.x -= spd * heroDt;
            }
            if (this.cursors.right.isDown)
            {
                this.hero.x += spd * heroDt;
            }
            if (this.cursors.up.isDown)
            {
                this.hero.y -= spd * heroDt;
            }
            if (this.cursors.down.isDown)
            {
                this.hero.y += spd * heroDt;
            }
            this.hero.x = Phaser.Math.Clamp(this.hero.x, 70, 560);
            this.hero.y = Phaser.Math.Clamp(this.hero.y, 150, 510);
        }

        //  Afterimage echoes trail behind hero during Bullet Time
        for (let i = this.afterimages.length - 1; i > 0; i--)
        {
            this.afterimages[i].x = Phaser.Math.Linear(this.afterimages[i].x, this.afterimages[i - 1].x, 0.22);
            this.afterimages[i].y = Phaser.Math.Linear(this.afterimages[i].y, this.afterimages[i - 1].y, 0.22);
            this.afterimages[i].setAlpha(slowBlend * (0.34 - i * 0.09));
        }
        this.afterimages[0].x = Phaser.Math.Linear(this.afterimages[0].x, this.hero.x, 0.28);
        this.afterimages[0].y = Phaser.Math.Linear(this.afterimages[0].y, this.hero.y, 0.28);
        this.afterimages[0].setAlpha(slowBlend * 0.42);

        //  Enemy firing and bullet movement scaled by worldScale
        const worldDt = dt * this.worldScale;
        this.fireTimer += worldDt;
        if (this.fireTimer > 0.85)
        {
            this.fireTimer = 0;
            this.fireVolley();
        }

        this.trailGfx.clear();
        for (let i = this.bullets.length - 1; i >= 0; i--)
        {
            const b = this.bullets[i];
            b.x += b.vx * worldDt;
            b.y += b.vy * worldDt;

            //  Draw luminous trailing wake behind each slow-mo bullet
            const tailLen = slowActive ? 78 : 26;
            const len = Math.hypot(b.vx, b.vy) || 1;
            const tx = b.x - (b.vx / len) * tailLen;
            const ty = b.y - (b.vy / len) * tailLen;
            this.trailGfx.lineStyle(5, slowActive ? 0x38bdf8 : 0xf87171, 0.35);
            this.trailGfx.lineBetween(b.x, b.y, tx, ty);
            this.trailGfx.lineStyle(2, 0xfef08a, 0.85);
            this.trailGfx.lineBetween(b.x, b.y, (b.x + tx) * 0.5, (b.y + ty) * 0.5);

            if (Phaser.Math.Distance.Between(b.x, b.y, this.hero.x, this.hero.y) < 30)
            {
                this.sparks.explode(14, b.x, b.y);
                b.destroy();
                this.bullets.splice(i, 1);
                continue;
            }

            if (b.x < -30 || b.y < 110 || b.y > 540)
            {
                b.destroy();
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
