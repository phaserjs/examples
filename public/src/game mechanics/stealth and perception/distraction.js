class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.image('coin', 'assets/sprites/yellow_ball.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Textured stone corridor & seamless floor deck
        this.add.image(400, 300, 'bg').setTint(0x4c5e80);
        this.add.rectangle(400, 516, 800, 176, 0x101726, 0.9).setDepth(1);
        this.add.rectangle(400, 428, 800, 4, 0x64748b).setDepth(2);
        this.add.image(188, 396, 'crate').setDepth(4);

        this.fxGfx = this.add.graphics().setDepth(3);

        //  Sneaking assassin, blocking guard & thrown decoy coin
        this.playerRing = this.add.ellipse(112, 422, 42, 14, 0x38bdf8, 0.28).setStrokeStyle(2, 0x38bdf8, 0.85).setDepth(4);
        this.player = this.add.image(112, 386, 'monsters', 'assassin').setScale(0.76).setDepth(5);
        this.guard = this.add.image(390, 386, 'monsters', 'guard').setScale(0.8).setFlipX(true).setDepth(5);
        this.guardFacing = -1;
        this.guardHomeX = 390;

        this.guardIcon = this.add.text(390, 316, '?', {
            fontFamily: 'Arial', fontSize: '38px', fontStyle: 'bold',
            color: '#facc15', stroke: '#1c1406', strokeThickness: 6
        }).setOrigin(0.5).setDepth(10).setVisible(false);

        this.coin = this.add.image(635, 422, 'coin').setScale(1.15).setDepth(6).setVisible(false);
        this.emitter = this.add.particles(0, 0, 'flares', {
            frame: 'yellow', speed: { min: 40, max: 120 }, scale: { start: 0.35, end: 0 },
            lifespan: 380, blendMode: 'ADD', emitting: false
        }).setDepth(8);

        //  Header, status pill, quick Throw button & footer
        this.add.text(400, 26, 'Distraction', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#070b14', strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.statusText = this.add.text(24, 26, 'THROW DECOY COIN', {
            fontFamily: 'monospace', fontSize: '13px', fontStyle: 'bold',
            color: '#facc15', backgroundColor: '#0b1220e0', padding: { x: 10, y: 5 }
        }).setOrigin(0, 0.5).setDepth(20);

        const throwBtn = this.add.text(776, 26, 'Throw Coin', {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold',
            color: '#0f172a', backgroundColor: '#facc15', padding: { x: 10, y: 5 }
        }).setOrigin(1, 0.5).setDepth(20).setInteractive({ useHandCursor: true });

        throwBtn.on('pointerdown', (ptr, lx, ly, evt) =>
        {
            evt.stopPropagation();
            this.manual = true;
            this.throwDecoy(Phaser.Math.Clamp(this.guard.x + 220, 120, 710));
        });

        this.add.text(400, 572, 'Click anywhere to throw a decoy coin  |  Arrows / A-D to slip past while the guard investigates', {
            fontFamily: 'Arial', fontSize: '14px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('A,D');

        this.manual = false;
        this.decoy = null;
        this.arcTrail = [];
        this.rings = [];
        this.investigateX = 610;
        this.investigateTimer = 0;
        this.demoTimer = 0;

        this.input.on('pointerdown', (ptr) =>
        {
            if (ptr.y < 60 || ptr.y > 545) return;
            this.manual = true;
            this.throwDecoy(Phaser.Math.Clamp(ptr.x, 90, 730));
        });

        //  Start coin near landing so impact ripples + arc trail + guard '?' all show right away
        this.throwDecoy(635, 0.65);
    }

    throwDecoy (targetX, startProgress)
    {
        const sx = this.player.x + 18;
        const sy = this.player.y - 16;
        this.decoy = { sx, sy, tx: targetX, ty: 422, t: startProgress || 0, duration: 0.65, landed: false };
        this.arcTrail = [];
        for (let i = 0; i <= 18; i++)
        {
            const k = i / 18;
            this.arcTrail.push({
                x: Phaser.Math.Linear(sx, targetX, k),
                y: Phaser.Math.Linear(sy, 422, k) - Math.sin(k * Math.PI) * 185
            });
        }
        this.arcAlpha = 1;
        this.coin.setVisible(true);
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        let dir = 0;
        if (this.cursors.left.isDown || this.keys.A.isDown) dir = -1;
        else if (this.cursors.right.isDown || this.keys.D.isDown) dir = 1;
        if (dir !== 0) this.manual = true;

        if (this.manual)
        {
            this.player.x = Phaser.Math.Clamp(this.player.x + dir * 180 * dt, 70, 730);
            if (dir !== 0) this.player.setFlipX(dir < 0);
        }
        else
        {
            this.demoTimer += dt;
            if (this.investigateTimer > 0 && this.guard.x > 465)
            {
                this.player.x = Math.min(435, this.player.x + 145 * dt);
                this.player.setFlipX(false);
            }
            if (this.demoTimer > 4.4)
            {
                this.demoTimer = 0;
                this.player.setPosition(112, 386).setFlipX(false);
                this.guard.setPosition(this.guardHomeX, 386).setFlipX(true);
                this.guardFacing = -1;
                this.investigateTimer = 0;
                this.throwDecoy(635, 0);
            }
        }
        this.playerRing.setPosition(this.player.x, 422);

        //  Parabolic decoy flight -> landing sound ripples
        if (this.decoy && !this.decoy.landed)
        {
            this.decoy.t = Math.min(1, this.decoy.t + dt / this.decoy.duration);
            const k = this.decoy.t;
            this.coin.setPosition(
                Phaser.Math.Linear(this.decoy.sx, this.decoy.tx, k),
                Phaser.Math.Linear(this.decoy.sy, this.decoy.ty, k) - Math.sin(k * Math.PI) * 185
            );
            if (k >= 1)
            {
                this.decoy.landed = true;
                this.emitter.explode(12, this.decoy.tx, this.decoy.ty);
                this.rings.push({ x: this.decoy.tx, y: this.decoy.ty, r: 10, maxR: 175 });
                this.rings.push({ x: this.decoy.tx, y: this.decoy.ty, r: 46, maxR: 195 });
                this.investigateX = Phaser.Math.Clamp(this.decoy.tx - 24, 100, 700);
                this.investigateTimer = 2.8;
            }
        }

        //  Guard turns to investigate impact spot with '?'
        if (this.investigateTimer > 0)
        {
            this.investigateTimer -= dt;
            const dx = this.investigateX - this.guard.x;
            this.guardFacing = dx >= 0 ? 1 : -1;
            this.guard.setFlipX(this.guardFacing < 0);
            if (Math.abs(dx) > 10) this.guard.x += this.guardFacing * 135 * dt;
            this.guardIcon.setPosition(this.guard.x, this.guard.y - 68).setVisible(true);
            this.statusText.setText('GUARD DISTRACTED — SLIP PAST!').setColor('#4ade80');
        }
        else
        {
            this.guardIcon.setVisible(false);
            const dx = this.guardHomeX - this.guard.x;
            if (Math.abs(dx) > 4)
            {
                this.guardFacing = Math.sign(dx);
                this.guard.setFlipX(this.guardFacing < 0);
                this.guard.x += this.guardFacing * 85 * dt;
            }
            else { this.guardFacing = -1; this.guard.setFlipX(true); }
            this.statusText.setText('CLICK FLOOR TO THROW DECOY').setColor('#facc15');
        }

        //  Draw guard vision cone, dotted throw arc & expanding noise ripples
        this.fxGfx.clear();
        const a = this.guardFacing > 0 ? 0 : Math.PI;
        this.fxGfx.fillStyle(0xfacc15, 0.22).slice(this.guard.x, this.guard.y - 4, 210, a - 0.3, a + 0.3, false)
            .fillPath().lineStyle(2, 0xfacc15, 0.72).strokePath();

        if (this.arcAlpha > 0)
        {
            this.arcAlpha = Math.max(0, this.arcAlpha - dt * 0.24);
            this.fxGfx.fillStyle(0xfef08a, this.arcAlpha * 0.85);
            for (const p of this.arcTrail) this.fxGfx.fillCircle(p.x, p.y, 3.2);
        }

        for (let i = this.rings.length - 1; i >= 0; i--)
        {
            const ring = this.rings[i];
            ring.r += 155 * dt;
            const alpha = Phaser.Math.Clamp(1 - ring.r / ring.maxR, 0, 1);
            if (alpha <= 0) { this.rings.splice(i, 1); continue; }
            this.fxGfx.lineStyle(3, 0xfacc15, alpha).strokeCircle(ring.x, ring.y, ring.r);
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
