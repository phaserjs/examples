class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('mountains', 'assets/skies/mountains-tile.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Dynamic sky backdrop
        this.sky = this.add.rectangle(400, 260, 800, 520, 0x0f172a);

        //  Twinkling stars (visible at dusk/night)
        this.stars = [];
        for (let i = 0; i < 42; i++)
        {
            const star = this.add.circle(
                Phaser.Math.Between(20, 780),
                Phaser.Math.Between(55, 310),
                Phaser.Math.FloatBetween(1.1, 2.5),
                0xffffff
            );
            star.phase = Math.random() * Math.PI * 2;
            this.stars.push(star);
        }

        //  Celestial orbit arc + Sun and Moon
        const arc = this.add.graphics();
        arc.lineStyle(1, 0xffffff, 0.16);
        arc.strokeCircle(400, 435, 310);

        this.sunGlow = this.add.image(400, 140, 'flares', 'yellow').setScale(1.1).setBlendMode('ADD');
        this.sun = this.add.circle(400, 140, 24, 0xfde047);
        this.moon = this.add.circle(400, 140, 20, 0xe2e8f0);

        //  Distant mountain silhouette + ground
        this.mountains = this.add.tileSprite(400, 355, 800, 210, 'mountains');
        this.ground = this.add.rectangle(400, 515, 800, 170, 0x1e3a2f);
        this.add.rectangle(400, 432, 800, 6, 0x334155);

        //  Village Shop on the left (OPEN by day, CLOSED at night!)
        this.add.rectangle(130, 384, 128, 92, 0x451a03).setStrokeStyle(3, 0x78350f);
        this.add.triangle(130, 314, 0, 48, 78, 0, 156, 48, 0x7c2d12).setStrokeStyle(2, 0x9a3412);
        this.shopWindow = this.add.rectangle(105, 384, 34, 30, 0xfef08a).setStrokeStyle(2, 0x292524);
        this.add.rectangle(156, 396, 30, 66, 0x292524);
        this.shopSignBg = this.add.rectangle(130, 342, 108, 22, 0x052e16).setStrokeStyle(2, 0x4ade80);
        this.shopSign = this.add.text(130, 342, 'SHOP: OPEN', { font: 'bold 12px Arial', fill: '#4ade80' }).setOrigin(0.5);

        //  Knight animations
        this.anims.create({
            key: 'run',
            frames: this.anims.generateFrameNames('knight', { prefix: 'run/frame', start: 0, end: 7, zeroPad: 4 }),
            frameRate: 11,
            repeat: -1
        });

        //  Lantern visibility glow (brightens at night!)
        this.lanternGlow = this.add.image(320, 405, 'flares', 'yellow').setScale(1.7).setBlendMode('ADD').setAlpha(0.6);
        this.knight = this.add.sprite(320, 432, 'knight', 'run/frame0000').setOrigin(0.5, 1).setScale(2.2);
        this.knight.play('run');

        //  Nocturnal enemies (emerge only at night!)
        this.zombie = this.add.image(565, 432, 'monsters', 'zombie').setOrigin(0.5, 1).setScale(0.54);
        this.ghost = this.add.image(675, 335, 'monsters', 'ghost').setScale(0.52);
        this.nightTag = this.add.text(620, 260, 'NIGHT MONSTERS ACTIVE!', {
            font: 'bold 14px Arial',
            fill: '#f87171',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Title & Time-of-Day HUD
        this.add.text(400, 26, 'Day / Night Cycle', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.clockPanel = this.add.rectangle(142, 78, 224, 38, 0x0f172a, 0.86).setStrokeStyle(2, 0x64748b);
        this.clockText = this.add.text(142, 78, '22:00  —  NIGHT', { font: 'bold 16px Arial', fill: '#fde047' }).setOrigin(0.5);

        //  Interactive time buttons
        const presets = [
            { label: 'DAWN', p: 0.04, x: 465 },
            { label: 'NOON', p: 0.25, x: 540 },
            { label: 'DUSK', p: 0.49, x: 615 },
            { label: 'NIGHT', p: 0.72, x: 695 }
        ];
        for (const btn of presets)
        {
            const r = this.add.rectangle(btn.x, 78, 66, 30, 0x1e293b, 0.9)
                .setStrokeStyle(2, 0x475569)
                .setInteractive({ useHandCursor: true });
            this.add.text(btn.x, 78, btn.label, { font: 'bold 12px Arial', fill: '#e2e8f0' }).setOrigin(0.5);
            r.on('pointerdown', () => { this.cycle = btn.p; });
        }

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.9).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'Click DAWN / NOON / DUSK / NIGHT to Jump Time  |  ARROWS to Walk  |  SPACE to Pause Cycle', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.paused = false;
        this.input.keyboard.on('keydown-SPACE', () => { this.paused = !this.paused; });

        //  Start in atmospheric early night so moon, lantern, closed shop, and monsters show right away
        this.cycle = 0.68;
        this.dayColor = new Phaser.Display.Color(56, 156, 232);
        this.duskColor = new Phaser.Display.Color(217, 95, 67);
        this.nightColor = new Phaser.Display.Color(15, 23, 52);
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        if (!this.paused)
        {
            this.cycle = (this.cycle + dt * 0.06) % 1;
        }

        //  Compute night factor (0 = noon, 1 = midnight)
        const sunAngle = Math.PI + this.cycle * Math.PI * 2;
        const sunX = 400 + Math.cos(sunAngle) * 310;
        const sunY = 435 + Math.sin(sunAngle) * 310;
        const moonX = 400 + Math.cos(sunAngle + Math.PI) * 310;
        const moonY = 435 + Math.sin(sunAngle + Math.PI) * 310;

        this.sun.setPosition(sunX, sunY).setVisible(sunY < 430);
        this.sunGlow.setPosition(sunX, sunY).setVisible(sunY < 430);
        this.moon.setPosition(moonX, moonY).setVisible(moonY < 430);

        const isNight = this.cycle >= 0.5;
        let skyColor;
        if (this.cycle < 0.12)
        {
            skyColor = Phaser.Display.Color.Interpolate.ColorWithColor(this.duskColor, this.dayColor, 100, (this.cycle / 0.12) * 100);
        }
        else if (this.cycle < 0.42)
        {
            skyColor = this.dayColor;
        }
        else if (this.cycle < 0.54)
        {
            skyColor = Phaser.Display.Color.Interpolate.ColorWithColor(this.dayColor, this.duskColor, 100, ((this.cycle - 0.42) / 0.12) * 100);
        }
        else if (this.cycle < 0.65)
        {
            skyColor = Phaser.Display.Color.Interpolate.ColorWithColor(this.duskColor, this.nightColor, 100, ((this.cycle - 0.54) / 0.11) * 100);
        }
        else if (this.cycle < 0.92)
        {
            skyColor = this.nightColor;
        }
        else
        {
            skyColor = Phaser.Display.Color.Interpolate.ColorWithColor(this.nightColor, this.duskColor, 100, ((this.cycle - 0.92) / 0.08) * 100);
        }

        this.sky.setFillStyle(Phaser.Display.Color.GetColor(skyColor.r, skyColor.g, skyColor.b));

        //  Stars & visibility fade
        const starAlpha = isNight ? Math.min(1, (this.cycle - 0.5) * 5) * (this.cycle > 0.92 ? (1 - this.cycle) * 12 : 1) : 0;
        for (const s of this.stars)
        {
            s.setAlpha(starAlpha * (0.5 + 0.5 * Math.sin(time * 0.005 + s.phase)));
        }
        this.mountains.setTint(isNight ? 0x334155 : 0xcbd5e1);
        this.ground.setFillStyle(isNight ? 0x132620 : 0x2e6f40);

        //  Shop open vs closed + lantern glow
        this.shopSign.setText(isNight ? 'SHOP: CLOSED' : 'SHOP: OPEN').setColor(isNight ? '#f87171' : '#4ade80');
        this.shopSignBg.setFillStyle(isNight ? 0x450a0a : 0x052e16).setStrokeStyle(2, isNight ? 0xf87171 : 0x4ade80);
        this.shopWindow.setFillStyle(isNight ? 0x1c1917 : 0xfef08a);
        this.lanternGlow.setAlpha(isNight ? 0.55 + Math.sin(time * 0.009) * 0.1 : 0.05);

        //  Nocturnal monsters appear at night
        const monsterAlpha = isNight ? Math.min(1, (this.cycle - 0.52) * 6) : 0;
        this.zombie.setAlpha(monsterAlpha);
        this.ghost.setAlpha(monsterAlpha);
        this.nightTag.setAlpha(monsterAlpha);
        this.zombie.x = 560 + Math.sin(time * 0.0018) * 55;
        this.ghost.x = 675 + Math.cos(time * 0.0022) * 45;
        this.ghost.y = 330 + Math.sin(time * 0.004) * 20;

        //  Knight walk control
        let vx = 0;
        if (this.cursors.left.isDown)
        {
            vx = -180;
        }
        else if (this.cursors.right.isDown)
        {
            vx = 180;
        }
        if (vx !== 0)
        {
            this.knight.x = Phaser.Math.Clamp(this.knight.x + vx * dt, 210, 480);
            this.knight.setFlipX(vx < 0);
        }
        this.lanternGlow.setPosition(this.knight.x + (this.knight.flipX ? -18 : 18), this.knight.y - 34);

        //  24-hour clock readout (cycle 0 = 06:00 sunrise, 0.5 = 18:00 sunset)
        const totalHours = (6 + this.cycle * 24) % 24;
        const hh = String(Math.floor(totalHours)).padStart(2, '0');
        const mm = String(Math.floor((totalHours % 1) * 60)).padStart(2, '0');
        const label = this.cycle < 0.1 ? 'DAWN' : (this.cycle < 0.44 ? 'DAY' : (this.cycle < 0.56 ? 'DUSK' : 'NIGHT'));
        this.clockText.setText(`${hh}:${mm}  —  ${label}`).setColor(isNight ? '#93c5fd' : '#fde047');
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
