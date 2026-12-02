class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('spooky', 'assets/skies/spookysky.jpg');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'spooky').setDisplaySize(800, 600).setTint(0x475569);
        this.add.rectangle(400, 326, 744, 398, 0x0b1120, 0.72).setStrokeStyle(2, 0x334155);

        //  Title
        this.add.text(400, 24, 'Asymmetric Multiplayer', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Asymmetric Side Comparison Header (4 Survivors vs 1 Hunter)
        this.add.rectangle(168, 84, 276, 54, 0x0f172a, 0.92).setStrokeStyle(2, 0x38bdf8);
        this.survHud = this.add.text(168, 74, '4 SURVIVORS  (BEACONS: 1/3)', { font: 'bold 13px Arial', fill: '#38bdf8' }).setOrigin(0.5);
        this.add.text(168, 95, 'Fast & Nimble  •  Cooperate to Escape', { font: '12px Arial', fill: '#cbd5e1' }).setOrigin(0.5);

        this.add.rectangle(632, 84, 276, 54, 0x0f172a, 0.92).setStrokeStyle(2, 0xef4444);
        this.huntHud = this.add.text(632, 74, '1 HUNTER  (CAUGHT: 0)', { font: 'bold 13px Arial', fill: '#f87171' }).setOrigin(0.5);
        this.add.text(632, 95, 'Giant Boss  •  Vision Cone & Lunge', { font: '12px Arial', fill: '#cbd5e1' }).setOrigin(0.5);

        //  Interactive Side Switch Button
        this.controlRole = 'AUTO';
        const switchBtn = this.add.rectangle(400, 84, 162, 46, 0x1e293b)
            .setStrokeStyle(2, 0xfbbf24)
            .setInteractive({ useHandCursor: true });
        this.roleTxt = this.add.text(400, 84, 'SWITCH ROLE\n(DEMO AI)', {
            font: 'bold 12px Arial',
            fill: '#fde047',
            align: 'center'
        }).setOrigin(0.5);
        switchBtn.on('pointerdown', () => this.cycleRole());

        //  Cover Obstacles
        for (const [ cx, cy ] of [ [ 260, 260 ], [ 530, 250 ], [ 390, 405 ] ])
        {
            this.add.image(cx, cy, 'crate').setScale(0.75).setTint(0x64748b);
        }

        //  3 Escape Beacons for Survivors to repair
        this.beacons = [
            { x: 112, y: 205, prog: 1, done: true },
            { x: 132, y: 455, prog: 0.55, done: false },
            { x: 670, y: 455, prog: 0.2, done: false }
        ].map((b, i) =>
        {
            const ring = this.add.circle(b.x, b.y, 28, b.done ? 0x4ade80 : 0x38bdf8, 0.18).setStrokeStyle(2, b.done ? 0x4ade80 : 0x38bdf8);
            const icon = this.add.image(b.x, b.y, 'match3', 'Match3_Icon_09').setDisplaySize(34, 34);
            const barBg = this.add.rectangle(b.x, b.y + 34, 48, 7, 0x1e293b);
            const bar = this.add.rectangle(b.x - 24, b.y + 34, 48 * b.prog, 7, b.done ? 0x4ade80 : 0x38bdf8).setOrigin(0, 0.5);
            const lbl = this.add.text(b.x, b.y - 36, b.done ? 'ACTIVE!' : `BEACON ${i + 1}`, {
                font: 'bold 11px Arial',
                fill: b.done ? '#4ade80' : '#93c5fd'
            }).setOrigin(0.5);
            return { ...b, ring, icon, barBg, bar, lbl };
        });

        //  Vision Cone Graphics behind Hunter
        this.coneGfx = this.add.graphics();

        //  1 Giant Hunter (different scale, rules, vision cone)
        this.hunter = this.add.image(595, 315, 'monsters', 'ogre').setScale(0.62);
        this.hunterAura = this.add.circle(595, 325, 48, 0xef4444, 0.16).setStrokeStyle(2, 0xef4444);
        this.hunterTag = this.add.text(595, 248, 'HUNTER', {
            font: 'bold 12px Arial',
            fill: '#fca5a5',
            backgroundColor: '#450a0a',
            padding: { x: 6, y: 2 }
        }).setOrigin(0.5);
        this.hunterAngle = Math.PI;
        this.caughtCount = 0;

        //  4 Nimble Survivors (different rules: small, fast, repair beacons)
        const sSpecs = [
            { x: 214, y: 458, frame: 'scout' },
            { x: 355, y: 215, frame: 'assassin' },
            { x: 425, y: 318, frame: 'hero-ranger' },
            { x: 245, y: 356, frame: 'hero-mage' }
        ];
        this.survivors = sSpecs.map((sp, i) =>
        {
            const ring = this.add.circle(sp.x, sp.y + 10, 22, 0x38bdf8, 0.18).setStrokeStyle(2, 0x38bdf8);
            const sprite = this.add.image(sp.x, sp.y, 'monsters', sp.frame).setScale(0.38);
            const tag = this.add.text(sp.x, sp.y - 32, `S${i + 1}`, { font: 'bold 11px Arial', fill: '#bae6fd' }).setOrigin(0.5);
            return { sprite, ring, tag, stun: 0, targetIdx: (i % 2) + 1 };
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'blue', 'green' ],
            speed: { min: 40, max: 140 },
            lifespan: 340,
            scale: { start: 0.28, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.wasd = this.input.keyboard.addKeys('W,A,S,D,SPACE');
        this.cursors = this.input.keyboard.createCursorKeys();

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'Click SWITCH ROLE to Play as Hunter or Survivor  |  WASD / Arrows Move  |  Different Rules Per Side', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    cycleRole ()
    {
        const order = [ 'HUNTER', 'SURVIVOR', 'AUTO' ];
        const next = order[(order.indexOf(this.controlRole) + 1) % order.length];
        this.controlRole = next;
        this.roleTxt.setText(next === 'AUTO' ? 'SWITCH ROLE\n(DEMO AI)' : `PLAYING AS\n${next}`);
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        //  Input vector if user took control
        let ix = 0;
        let iy = 0;
        if (this.wasd.A.isDown || this.cursors.left.isDown) ix -= 1;
        if (this.wasd.D.isDown || this.cursors.right.isDown) ix += 1;
        if (this.wasd.W.isDown || this.cursors.up.isDown) iy -= 1;
        if (this.wasd.S.isDown || this.cursors.down.isDown) iy += 1;
        if ((ix !== 0 || iy !== 0) && this.controlRole === 'AUTO')
        {
            this.controlRole = 'HUNTER';
            this.roleTxt.setText('PLAYING AS\nHUNTER');
        }

        //  Hunter AI or Player Control
        if (this.controlRole === 'HUNTER')
        {
            const spd = this.wasd.SPACE.isDown ? 210 : 138;
            this.hunter.x += ix * spd * dt;
            this.hunter.y += iy * spd * dt;
            if (ix !== 0 || iy !== 0) this.hunterAngle = Math.atan2(iy, ix);
        }
        else
        {
            //  Stalk nearest active survivor
            let nearest = this.survivors[0];
            let best = 9999;
            for (const s of this.survivors)
            {
                const d = Phaser.Math.Distance.Between(this.hunter.x, this.hunter.y, s.sprite.x, s.sprite.y);
                if (s.stun <= 0 && d < best)
                {
                    best = d;
                    nearest = s;
                }
            }
            const ang = Phaser.Math.Angle.Between(this.hunter.x, this.hunter.y, nearest.sprite.x, nearest.sprite.y);
            this.hunterAngle = Phaser.Math.Angle.RotateTo(this.hunterAngle, ang, 2.2 * dt);
            this.hunter.x += Math.cos(this.hunterAngle) * 102 * dt;
            this.hunter.y += Math.sin(this.hunterAngle) * 102 * dt;
        }
        this.hunter.x = Phaser.Math.Clamp(this.hunter.x, 72, 728);
        this.hunter.y = Phaser.Math.Clamp(this.hunter.y, 175, 488);
        this.hunter.setFlipX(Math.cos(this.hunterAngle) > 0);
        this.hunterAura.setPosition(this.hunter.x, this.hunter.y + 10);
        this.hunterTag.setPosition(this.hunter.x, this.hunter.y - 68);

        //  Draw Hunter's Asymmetric Red Vision Cone
        this.coneGfx.clear();
        this.coneGfx.fillStyle(0xef4444, 0.22);
        this.coneGfx.slice(this.hunter.x, this.hunter.y, 185, this.hunterAngle - 0.45, this.hunterAngle + 0.45, false);
        this.coneGfx.fillPath();

        //  Update 4 Survivors (flee from Hunter, otherwise repair Beacons)
        this.survivors.forEach((s, idx) =>
        {
            if (s.stun > 0)
            {
                s.stun -= dt;
                s.sprite.setAlpha(0.45);
                return;
            }
            s.sprite.setAlpha(1);

            if (this.controlRole === 'SURVIVOR' && idx === 0)
            {
                s.sprite.x += ix * 175 * dt;
                s.sprite.y += iy * 175 * dt;
            }
            else
            {
                const distH = Phaser.Math.Distance.Between(s.sprite.x, s.sprite.y, this.hunter.x, this.hunter.y);
                if (distH < 175)
                {
                    const away = Phaser.Math.Angle.Between(this.hunter.x, this.hunter.y, s.sprite.x, s.sprite.y);
                    s.sprite.x += Math.cos(away) * 138 * dt;
                    s.sprite.y += Math.sin(away) * 138 * dt;
                }
                else
                {
                    const targetB = this.beacons.find((b) => !b.done) || this.beacons[0];
                    const ang = Phaser.Math.Angle.Between(s.sprite.x, s.sprite.y, targetB.x, targetB.y);
                    if (Phaser.Math.Distance.Between(s.sprite.x, s.sprite.y, targetB.x, targetB.y) > 36)
                    {
                        s.sprite.x += Math.cos(ang) * 108 * dt;
                        s.sprite.y += Math.sin(ang) * 108 * dt;
                    }
                }
            }

            s.sprite.x = Phaser.Math.Clamp(s.sprite.x, 62, 738);
            s.sprite.y = Phaser.Math.Clamp(s.sprite.y, 165, 494);
            s.ring.setPosition(s.sprite.x, s.sprite.y + 10);
            s.tag.setPosition(s.sprite.x, s.sprite.y - 32);

            //  Check Hunter catch
            if (Phaser.Math.Distance.Between(s.sprite.x, s.sprite.y, this.hunter.x, this.hunter.y) < 42)
            {
                s.stun = 2.0;
                this.caughtCount++;
                this.huntHud.setText(`1 HUNTER  (CAUGHT: ${this.caughtCount})`);
                this.sparks.explode(14, s.sprite.x, s.sprite.y);
                s.sprite.setPosition(idx % 2 === 0 ? 110 : 690, 195);
            }

            //  Repair nearby unfinished beacon
            for (const b of this.beacons)
            {
                if (!b.done && Phaser.Math.Distance.Between(s.sprite.x, s.sprite.y, b.x, b.y) < 52)
                {
                    b.prog = Math.min(1, b.prog + 0.14 * dt);
                    b.bar.width = 48 * b.prog;
                    if (b.prog >= 1)
                    {
                        b.done = true;
                        b.ring.setFillStyle(0x4ade80, 0.24).setStrokeStyle(2, 0x4ade80);
                        b.bar.setFillStyle(0x4ade80);
                        b.lbl.setText('ACTIVE!').setColor('#4ade80');
                        this.sparks.explode(16, b.x, b.y);
                    }
                }
            }
        });

        const doneCount = this.beacons.filter((b) => b.done).length;
        this.survHud.setText(`4 SURVIVORS  (BEACONS: ${doneCount}/3)`);
        if (doneCount === 3)
        {
            for (const b of this.beacons)
            {
                b.done = false;
                b.prog = 0;
                b.bar.width = 0;
                b.bar.setFillStyle(0x38bdf8);
                b.ring.setFillStyle(0x38bdf8, 0.18).setStrokeStyle(2, 0x38bdf8);
                b.lbl.setText('BEACON').setColor('#93c5fd');
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b1120',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
